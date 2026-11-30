import { isDailyLimit, readPendingDailyLimit, pendingDailyLimitKey } from '../shared/guard-activity.js';
import { pendingCommandsKey } from '../shared/demo-reset.js';
import { DEVICE_COMMANDS } from '../shared/protocol.js';
import { normalizeWhitelist } from '../shared/content-whitelist.js';

export const initialParentState = () => ({
  bound: false, online: null, battery: null, lastSync: null, playback: null, location: null,
  babyName: '朵朵', familyRole: '妈妈',
  disabled: false, manualDisabled: false, cameraEnabled: true, proactiveEnabled: true, volume: 70, brightness: 60, commands: {},
  dailyLimit: null, usedTodayMinutes: 0, limitReached: false, listeningHistory: [], chatHistory: [],
  schedule: { time: '', content: '', days: [] },
  whitelist: normalizeWhitelist(null),
});

const fields = { focus: 'manualDisabled', focusPlan: 'focusPlan', ai: 'aiEnabled', proactive: 'proactiveEnabled', ageGroup: 'ageGroup', camera: 'cameraEnabled', volume: 'volume', brightness: 'brightness', schedule: 'schedule', dailyLimit: 'dailyLimit', whitelist: 'whitelist' };
const messageTypes = Object.fromEntries(Object.entries(DEVICE_COMMANDS).map(([type, name]) => [name, type]));

function readPendingCommands() {
  try {
    const commands = JSON.parse(localStorage.getItem(pendingCommandsKey)) || {};
    const oldLimit = readPendingDailyLimit();
    if (oldLimit && !Object.hasOwn(commands, 'dailyLimit')) commands.dailyLimit = oldLimit.value;
    return Object.entries(commands).filter(([name, value]) =>
      Object.hasOwn(fields, name) && (name !== 'dailyLimit' || isDailyLimit(value)));
  } catch { return []; }
}

export function createParentCommands({ getState, update, send, persist = false, schedule = setTimeout, cancel = clearTimeout }) {
  const pending = new Map();
  const timers = new Map();
  let sequence = 0;
  const makeCommand = (name, value) => ({ name, value, commandId: `parent-${Date.now()}-${++sequence}` });
  const canDeliver = () => getState().online === true && getState().bound;
  const savePending = () => {
    if (!persist) return;
    try {
      if (pending.size) localStorage.setItem(pendingCommandsKey, JSON.stringify(Object.fromEntries([...pending.values()].map(({ name, value }) => [name, value]))));
      else localStorage.removeItem(pendingCommandsKey);
      localStorage.removeItem(pendingDailyLimitKey);
    } catch { /* Commands can still run in memory. */ }
  };
  const cancelTimer = (name) => {
    cancel(timers.get(name));
    timers.delete(name);
  };
  const setStatus = (command, phase, text, patch = {}) => update({ ...patch, commands: {
    ...getState().commands, [command.name]: { ...command, phase, text },
  } });
  const waitForOnline = (command) => {
    const s = getState();
    const waitText = s.powered === false
      ? '设备未开机 · 开机后自动下发'
      : s.online === false
        ? '流量年卡已过期 · 续费联网后下发'
        : '等待设备同步 · 连接后下发';
    setStatus(command, 'offline', waitText);
  };
  const deliver = (command) => {
    if (pending.get(command.name)?.commandId !== command.commandId) return;
    if (!canDeliver()) return waitForOnline(command);
    setStatus(command, 'pending', '已下发，等待设备回执');
    timers.set(command.name, schedule(() => {
      if (pending.get(command.name)?.commandId !== command.commandId) return;
      setStatus(command, 'unconfirmed', '尚未收到设备回执');
    }, 8000));
    send(messageTypes[command.name], { value: command.value, commandId: command.commandId });
  };
  const dispatch = (command) => {
    cancelTimer(command.name);
    if (!canDeliver()) return waitForOnline(command);
    setStatus(command, 'pending', '下发中…');
    timers.set(command.name, schedule(() => deliver(command), 800));
  };

  if (persist) {
    for (const [name, value] of readPendingCommands()) {
      const command = makeCommand(name, value);
      pending.set(name, command);
      update({ [fields[name]]: value });
      waitForOnline(command);
    }
    if (pending.size) savePending();
  }

  return {
    has: (name) => pending.has(name),
    submit(name, value) {
      if (!Object.hasOwn(fields, name)) return;
      if (name === 'dailyLimit' && !isDailyLimit(value)) return;
      cancelTimer(name);
      const command = makeCommand(name, value);
      pending.set(name, command);
      savePending();
      update({ [fields[name]]: value });
      dispatch(command);
    },
    receive(message) {
      const command = pending.get(message.name);
      if (!command || command.commandId !== message.commandId) return false;
      cancelTimer(message.name);
      if (message.status === 'applied') {
        pending.delete(message.name);
        savePending();
        const value = Object.hasOwn(message, 'value') ? message.value : command.value;
        setStatus({ ...command, value }, 'applied', '设备已生效', { [fields[command.name]]: value });
      } else if (message.reasonCode === 'offline') {
        waitForOnline(command);
      } else {
        pending.delete(message.name);
        savePending();
        setStatus(command, 'rejected', message.reason || '设备未执行，请重试');
      }
      return message.status === 'applied';
    },
    reconnect() {
      pending.forEach((command) => {
        const phase = getState().commands[command.name]?.phase;
        if (canDeliver() && phase === 'offline') dispatch(command);
        if (!canDeliver() && ['pending', 'unconfirmed'].includes(phase)) {
          cancelTimer(command.name);
          waitForOnline(command);
        }
      });
    },
  };
}
