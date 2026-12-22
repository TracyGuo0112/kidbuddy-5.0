import { createParentCommands, initialParentState } from './parent-commands.js';
import { PHONE_RELAY, DEVICE_REPLY_RELAY } from '../shared/protocol.js';
import { worldCollections } from '../device/world-library.js';
import { createPersonalLibraryStore } from '../shared/personal-library-store.js';
import { listeningDiaryKey, readListeningDiary } from '../shared/listening-diary.js';
import { familyMembersKey, familyRoster, readFamilyMembers } from '../shared/family-members.js';
import { parentScheduleKey, readSchedule, writeSchedule } from '../shared/listening-schedule.js';
import { parentFocusKey, readFocusPlan, writeFocusPlan } from '../shared/focus-plan.js';
import { appendCall } from '../shared/call-log.js';
import { ageGroupFromBirthday, normalizeAgeGroup } from '../shared/age-groups.js';
import { parentControlsKey, readControls, saveControl } from '../shared/device-controls.js';
import { readFamilySetup } from '../shared/demo-reset.js';
import { parentWhitelistKey, normalizeWhitelist, readWhitelist, writeWhitelist } from '../shared/content-whitelist.js';
import {
  guardChatKey, guardUsageKey, guardDate, isDailyLimit, readChatHistory, readGuardUsage,
} from '../shared/guard-activity.js';

const origin = location.origin;
const frames = [...document.querySelectorAll('.screen-panel iframe')];
const usage = readGuardUsage();
const saveSchedule = (value) => writeSchedule(parentScheduleKey, value);
const parentSetup = readFamilySetup();
const savedControls = readControls(parentControlsKey);
// 默认按宝贝生日推断分档，推断不出来就落在 3–6。
const inferredAgeGroup = ageGroupFromBirthday(parentSetup?.profile?.birthday) || '3-6';
let session = { ...initialParentState(), bound: false, powered: null, babyName: null, familyRole: null, schedule: readSchedule(parentScheduleKey) || initialParentState().schedule,
  manualDisabled: savedControls.focus === true,
  aiEnabled: savedControls.ai !== false,
  proactiveEnabled: savedControls.proactive !== false,
  whitelist: readWhitelist(parentWhitelistKey),
  cameraEnabled: savedControls.camera !== false,
  ageGroup: normalizeAgeGroup(savedControls.ageGroup ?? inferredAgeGroup),
  focusPlan: readFocusPlan(parentFocusKey), dailyLimit: usage.dailyLimit,
  usedTodayMinutes: Math.floor(usage.usedSeconds / 60), limitReached: usage.dailyLimit !== null && usage.usedSeconds >= usage.dailyLimit * 60 };
let profile = null;
let deviceActivated = false;
let familyMembers = readFamilyMembers();
let requestedFamily = null;
let reportedFamily = null;
let activeSosEvent = null;
let pairingSequence = 0;
const pairingRequests = new Map();
const albums = new Map(worldCollections.flatMap((collection) => collection.albums.map((album) => [album.id, album])));
function toHistory(recent) {
  const diary = readListeningDiary();
  const covered = new Set(diary.map(entry => entry.date + '/' + entry.episodeId));
  const legacy = recent.filter(entry => !Number.isFinite(entry.playedAt) || !covered.has(guardDate(entry.playedAt) + '/' + entry.episodeId));
  return [...diary, ...legacy].filter(entry => albums.has(entry.albumId))
    .sort((a, b) => (b.playedAt || 0) - (a.playedAt || 0))
    .map(({ albumId, episodeId, elapsed, playedAt, firstPlayedAt, completedAt }) => {
      const album = albums.get(albumId);
      return { albumId, title: album.title, episodeTitle: album.episodes.find(episode => episode.id === episodeId)?.title,
        cover: album.cover, playedAt: playedAt ?? null, firstPlayedAt: firstPlayedAt ?? playedAt, completedAt, progressSeconds: Math.floor(elapsed) };
    });
}
const library = createPersonalLibraryStore({
  collections: worldCollections,
  onChange(next) {
    if (session.online !== true) return;
    listeningHistory = toHistory(next.recent);
    publish();
  },
});
let listeningHistory = toHistory(library.getState().recent);
let chatHistory = readChatHistory();
export function getParentDeviceState() {
  if (!session.bound) return { ...session, usedTodayMinutes: 0, limitReached: false, listeningHistory: [], chatHistory: [], familyMembers: [] };
  return { ...session, listeningHistory, chatHistory, familyMembers };
}
const send = (frame, message) => frame.contentWindow.postMessage(message, origin);
const broadcast = (message) => {
  for (const frame of frames) {
    if (frame.hasAttribute('src')) send(frame, message);
  }
};
const publish = () => broadcast({ type: 'parent-device-state', state: getParentDeviceState() });
const update = (patch) => { session = { ...session, ...patch }; publish(); };

function syncFamily() {
  if (!session.bound) {
    requestedFamily = reportedFamily = null;
    return;
  }
  const members = familyRoster(session.familyRole, familyMembers);
  const signature = JSON.stringify(members);
  const receipt = (phase, text) => {
    const previous = session.commands.family;
    if (previous?.phase === phase && JSON.stringify(previous.value) === signature) return;
    update({ commands: { ...session.commands, family: { name: 'family', value: members, phase, text } } });
  };
  if (session.online !== true) {
    requestedFamily = null;
    if (signature !== reportedFamily) {
      receipt('offline', session.powered === false ? '设备未开机 · 开机后同步' : '流量年卡已过期 · 续费联网后同步');
    }
    return;
  }
  if (requestedFamily !== signature) {
    requestedFamily = signature;
    reportedFamily = null;
    receipt('pending', '正在同步通讯录');
    window.parent.postMessage({ type: 'device-family', members }, origin);
    // An unchanged roster also needs a fresh device report to confirm this request.
    window.parent.postMessage({ type: 'device-status-request' }, origin);
  } else if (reportedFamily === signature) receipt('applied', '通讯录已同步至设备');
}

function replaceFamilyMembers(members) {
  if (JSON.stringify(members) === JSON.stringify(familyMembers)) return;
  familyMembers = members;
  publish();
  syncFamily();
}

export function setParentProfile(nextProfile, { paired = false } = {}) {
  profile = nextProfile;
  update({
    bound: deviceActivated && Boolean(profile),
    babyName: profile?.name || null,
    gender: profile?.gender || null,
    birthday: profile?.birthday || null,
    familyRole: profile?.role || null,
  });
  syncFamily();
  if (paired) {
    const controls = readControls(parentControlsKey);
    const desired = {
      ...controls,
      ageGroup: controls.ageGroup ?? profile?.ageGroup ?? ageGroupFromBirthday(profile?.birthday) ?? '3-6',
      focusPlan: readFocusPlan(parentFocusKey),
      schedule: readSchedule(parentScheduleKey),
      whitelist: readWhitelist(parentWhitelistKey),
    };
    for (const [name, value] of Object.entries(desired)) {
      if ((value !== null || name === 'dailyLimit') && !commands.has(name)) commands.submit(name, value);
    }
  }
  commands.reconnect();
}

function sendPairingRequest(type, resultType, timeoutMessage, payload = {}) {
  pairingRequests.get(resultType)?.complete(false, '请重新发起连接。');
  const requestId = `pairing-${Date.now()}-${++pairingSequence}`;
  return new Promise((resolve, reject) => {
    const complete = (ok, reason) => {
      clearTimeout(timer);
      pairingRequests.delete(resultType);
      if (ok) resolve();
      else reject(new Error(reason));
    };
    const timer = setTimeout(() => complete(false, timeoutMessage), 5000);
    pairingRequests.set(resultType, { requestId, complete });
    window.parent.postMessage({ type, requestId, ...payload }, origin);
  });
}

export const scanParentDevice = (code) => sendPairingRequest(
  'device-binding-scan', 'device-binding-scan-result', '未能读取设备码，请检查右侧设备再重试。', { code },
);
export const bindParentDevice = (payload = {}) => sendPairingRequest(
  'device-bind-complete', 'device-bind-result', '未收到设备确认，请检查设备是否开机联网。', payload,
);
const commands = createParentCommands({
  getState: () => session, update, persist: true,
  send: (type, detail) => window.parent.postMessage({ type, ...detail }, origin),
});

function refreshGuardUsage() {
  const { usedSeconds, dailyLimit: appliedLimit } = readGuardUsage();
  const dailyLimit = commands.has('dailyLimit') ? session.dailyLimit : appliedLimit;
  const usedTodayMinutes = Math.floor(usedSeconds / 60);
  const limitReached = appliedLimit !== null && usedSeconds >= appliedLimit * 60;
  if (dailyLimit !== session.dailyLimit || usedTodayMinutes !== session.usedTodayMinutes || limitReached !== session.limitReached) {
    update({ dailyLimit, usedTodayMinutes, limitReached });
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === familyMembersKey || event.key === null) replaceFamilyMembers(readFamilyMembers());
  if (session.online !== true) return;
  if (event.key === listeningDiaryKey || event.key === null) {
    listeningHistory = toHistory(library.getState().recent);
    if (session.bound) publish();
  }
  if (event.key === guardChatKey || event.key === null) {
    chatHistory = readChatHistory();
    if (session.bound) publish();
  }
  if (event.key === guardUsageKey || event.key === null) refreshGuardUsage();
});
window.addEventListener('focus', () => {
  if (session.online !== true) return;
  library.refresh();
  refreshGuardUsage();
});
// 白名单统一在 shared/protocol.js 维护，这里只做引用。
const commandTypes = PHONE_RELAY;
const replyTypes = DEVICE_REPLY_RELAY;

window.addEventListener('message', (event) => {
  if (event.origin !== origin) return;
  const message = event.data;
  if (event.source === window.parent) {
    if (replyTypes.has(message?.type)) broadcast(message);
    // 通话结束就记一条流水，不管家长当时在看哪一页。
    if (message?.type === 'device-call-state' && message.state === 'ended') {
      appendCall({ direction: message.direction === 'out' ? 'out' : 'in', name: message.caller || '', duration: message.duration || 0, missed: Boolean(message.missed) });
    }
    if (message?.type === 'device-sos') {
      activeSosEvent = ['countdown', 'calling', 'connected'].includes(message.phase) ? message : null;
      if (message.phase === 'result' && message.call !== 'unavailable') {
        appendCall({ direction: 'out', name: '紧急 SOS', duration: message.duration || 0, missed: message.call !== 'connected' });
      }
    }
    if (message?.type === 'device-command-result') commands.receive(message);
    if (message?.type === 'device-status') {
      const patch = {};
      if (typeof message.activated === 'boolean') {
        deviceActivated = message.activated;
        patch.bound = deviceActivated && Boolean(profile);
      }
      if (typeof message.online === 'boolean') patch.online = message.online;
      if (typeof message.powered === 'boolean') patch.powered = message.powered;
      // 设备侧也能改设置（快捷设置/演示控制台），没有待下发命令时以设备上报为准。
      if (typeof message.disabled === 'boolean') patch.disabled = message.disabled;
      [['manualDisabled', 'focus', 'boolean'], ['cameraEnabled', 'camera', 'boolean'], ['aiEnabled', 'ai', 'boolean'], ['proactiveEnabled', 'proactive', 'boolean'],
        ['ageGroup', 'ageGroup', 'string'], ['volume', 'volume', 'number'], ['brightness', 'brightness', 'number']]
        .forEach(([key, command, type]) => {
          if (typeof message[key] !== type || commands.has(command)) return;
          patch[key] = message[key];
        });
      if (Number.isFinite(message.battery)) patch.battery = Math.max(0, Math.min(100, message.battery));
      if (Number.isFinite(message.lastSync)) patch.lastSync = message.lastSync;
      if (message.location && typeof message.location.name === 'string' && Number.isFinite(message.location.updatedAt)) {
        patch.location = message.location;
      }
      if (message.playback === null || typeof message.playback?.title === 'string') patch.playback = message.playback;
      if (!commands.has('dailyLimit') && isDailyLimit(message.dailyLimit)) patch.dailyLimit = message.dailyLimit;
      if (message.online === true) {
        if (!commands.has('whitelist') && message.whitelist) patch.whitelist = normalizeWhitelist(message.whitelist);
        if (Array.isArray(message.family)) reportedFamily = JSON.stringify(message.family);
        for (const name of ['focusPlan', 'schedule']) {
          if (!commands.has(name) && Object.hasOwn(message, name)) patch[name] = message[name];
        }
        if (session.online !== true) {
          listeningHistory = toHistory(library.getState().recent);
          chatHistory = readChatHistory();
        }
        if (Number.isInteger(message.usedTodayMinutes) && message.usedTodayMinutes >= 0) patch.usedTodayMinutes = message.usedTodayMinutes;
        if (typeof message.limitReached === 'boolean') patch.limitReached = message.limitReached;
      }
      update(patch);
      syncFamily();
      commands.reconnect();
    }
    if (message?.type === 'device-bind-state' && typeof message.activated === 'boolean') {
      deviceActivated = message.activated;
      if (!deviceActivated) activeSosEvent = null;
      update(message.activated ? { bound: Boolean(profile) } : { bound: false, location: null, lastSync: null });
      if (!deviceActivated) {
        pairingRequests.forEach((request) => request.complete(false, '设备已回到待绑定状态，请重新扫码。'));
      }
      syncFamily();
      commands.reconnect();
    }
    const request = pairingRequests.get(message?.type);
    if (request && request.requestId === message.requestId) {
      request.complete(message.ok === true, message.reason || '设备暂时无法连接，请重试。');
    }
    return;
  }
  if (!frames.some((frame) => frame.contentWindow === event.source)) return;
  if (message?.type === 'parent-device-ready') {
    event.source.postMessage({ type: 'parent-device-state', state: getParentDeviceState() }, origin);
    if (activeSosEvent && session.bound) event.source.postMessage(activeSosEvent, origin);
    window.parent.postMessage({ type: 'device-status-request' }, origin);
  }
  if (message?.type === 'parent-send-command' && session.bound) {
    if (message.name === 'whitelist') {
      const value = normalizeWhitelist(message.value);
      writeWhitelist(parentWhitelistKey, value);
      return commands.submit('whitelist', value);
    }
    if (message.name === 'schedule') saveSchedule(message.value);
    if (message.name === 'focusPlan') writeFocusPlan(parentFocusKey, message.value);
    if (['ai', 'proactive', 'ageGroup', 'camera', 'focus', 'dailyLimit'].includes(message.name)) saveControl(parentControlsKey, message.name, message.value);
    commands.submit(message.name, message.value);
  }
  if (commandTypes.has(message?.type)) window.parent.postMessage(message, origin);
  if (message?.type === 'device-location-request' && session.bound && session.online) {
    window.parent.postMessage({ type: 'device-location-request' }, origin);
  }
});
frames.forEach((frame) => frame.addEventListener('load', publish));
commands.reconnect();
publish();
