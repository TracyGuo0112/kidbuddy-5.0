import { isDailyLimit } from '../shared/guard-activity.js';

export const initialParentState = () => ({
  bound: false, online: null, battery: null, lastSync: null, playback: null, location: null,
  babyName: '朵朵', familyRole: '妈妈',
  disabled: false, cameraEnabled: true, volume: 70, brightness: 60, commands: {},
  dailyLimit: null, usedTodayMinutes: 0, limitReached: false, listeningHistory: [], chatHistory: [],
  schedule: { time: '', content: '', days: [] },
});

const fields = { focus: 'disabled', focusPlan: 'focusPlan', ai: 'aiEnabled', ageGroup: 'ageGroup', camera: 'cameraEnabled', volume: 'volume', brightness: 'brightness', schedule: 'schedule', dailyLimit: 'dailyLimit' };
const messageTypes = { focus: 'device-set-disabled', focusPlan: 'device-set-focus', ai: 'device-set-ai', ageGroup: 'device-set-age', camera: 'device-set-camera-enabled', volume: 'device-set-volume', brightness: 'device-set-brightness', schedule: 'device-set-schedule', dailyLimit: 'device-set-daily-limit' };

export function createParentCommands({ getState, update, send, linked, schedule = setTimeout, cancel = clearTimeout }) {
  const pending = new Map();
  const timers = new Map();
  let sequence = 0;
  const canDeliver = (name) => getState().online === true && (name !== 'dailyLimit' || getState().bound);
  const setStatus = (command, phase, text) => update({ commands: {
    ...getState().commands, [command.name]: { ...command, phase, text },
  } });
  const waitForOnline = (command) => setStatus(command, 'offline', getState().online === false ? '离线待生效 · 联网后下发' : '等待设备同步 · 连接后下发');
  const deliver = (command) => {
    if (pending.get(command.name)?.commandId !== command.commandId) return;
    if (!canDeliver(command.name)) return waitForOnline(command);
    setStatus(command, 'pending', '已下发，等待设备回执');
    timers.set(command.name, schedule(() => {
      if (pending.get(command.name)?.commandId !== command.commandId) return;
      setStatus(command, 'unconfirmed', '尚未收到设备回执');
    }, 8000));
    send(messageTypes[command.name], { value: command.value, commandId: command.commandId });
  };
  const dispatch = (command) => {
    cancel(timers.get(command.name));
    if (!canDeliver(command.name)) return waitForOnline(command);
    setStatus(command, 'pending', '下发中…');
    timers.set(command.name, schedule(() => deliver(command), 800));
  };

  return {
    submit(name, value) {
      if (!Object.hasOwn(fields, name)) return;
      if (name === 'dailyLimit' && !isDailyLimit(value)) return;
      cancel(timers.get(name));
      const command = { name, value, commandId: `parent-${Date.now()}-${++sequence}` };
      update({ [fields[name]]: value });
      pending.set(name, command);
      if (!linked()) return setStatus(command, 'saved', '已保存，连接设备后下发');
      dispatch(command);
    },
    receive(message) {
      const command = pending.get(message.name);
      if (!command || command.commandId !== message.commandId) return false;
      cancel(timers.get(message.name));
      if (message.status === 'applied') {
        pending.delete(message.name);
        // 成功不追加小字回执：开关/滑块本身就是结果，避免每行都挂一条状态。
        setStatus(command, 'applied', '');
      } else if (message.name === 'dailyLimit' && message.reasonCode === 'offline') {
        waitForOnline(command);
      } else {
        setStatus(command, 'rejected', message.reason || '设备未执行，请重试');
      }
      return message.status === 'applied';
    },
    reconnect() {
      pending.forEach((command) => {
        const phase = getState().commands[command.name]?.phase;
        if (linked() && canDeliver(command.name) && ['offline', 'saved'].includes(phase)) dispatch(command);
        if (getState().online === false && phase === 'pending') {
          cancel(timers.get(command.name));
          waitForOnline(command);
        }
      });
    },
  };
}
