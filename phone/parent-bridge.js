import { createParentCommands, initialParentState } from './parent-commands.js?v=audit-5';
import { worldCollections } from '../device/world-library.js';
import { createPersonalLibraryStore } from '../shared/personal-library-store.js';
import { familyMemberLimit, familyMembersKey, familyRoster, normalizeFamilyMembers, readFamilyMembers, saveFamilyMembers } from '../shared/family-members.js';
import {
  clearPendingDailyLimit, guardChatKey, guardUsageKey, isDailyLimit, readChatHistory, readGuardUsage,
  readPendingDailyLimit, savePendingDailyLimit,
} from '../shared/guard-activity.js';

const origin = location.origin;
const frames = [...document.querySelectorAll('.screen-panel iframe')];
const manageFrame = document.querySelector('#screen-manage iframe');
const linked = () => window.parent !== window;
const usage = readGuardUsage();
const scheduleKey = 'kidbuddy.parent-schedule.v1';
const readSchedule = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(scheduleKey));
    return saved && typeof saved.time === 'string' ? saved : null;
  } catch { return null; }
};
const saveSchedule = (value) => {
  try { localStorage.setItem(scheduleKey, JSON.stringify(value)); } catch { /* 预览环境可能禁用存储 */ }
};
let pendingLimit = readPendingDailyLimit();
let session = { ...initialParentState(), bound: false, powered: null, babyName: null, familyRole: null, schedule: readSchedule() || initialParentState().schedule, dailyLimit: pendingLimit ? pendingLimit.value : usage.dailyLimit,
  usedTodayMinutes: Math.floor(usage.usedSeconds / 60), limitReached: usage.dailyLimit !== null && usage.usedSeconds >= usage.dailyLimit * 60 };
let profile = null;
let deviceActivated = false;
let familyMembers = readFamilyMembers();
let lastSyncedFamily = null;
let pairingSequence = 0;
const pairingRequests = new Map();
const albums = new Map(worldCollections.flatMap((collection) => collection.albums.map((album) => [album.id, album])));
const toHistory = (entries) => entries.map(({ albumId, episodeId, elapsed, playedAt }) => {
  const album = albums.get(albumId);
  return { albumId, title: album.title, episodeTitle: album.episodes.find((episode) => episode.id === episodeId)?.title,
    cover: album.cover, playedAt: playedAt ?? null, progressSeconds: Math.floor(elapsed) };
});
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
function stateForFrames() {
  if (!session.bound) return { ...session, usedTodayMinutes: 0, limitReached: false, listeningHistory: [], chatHistory: [], familyMembers: [] };
  return { ...session, listeningHistory, chatHistory, familyMembers };
}
const send = (frame, message) => frame.contentWindow.postMessage(message, origin);
const broadcast = (message) => frames.forEach((frame) => send(frame, message));
const publish = () => broadcast({ type: 'parent-device-state', state: stateForFrames() });
const update = (patch) => { session = { ...session, ...patch }; publish(); };

function syncFamily() {
  if (!linked() || session.online !== true) {
    lastSyncedFamily = null;
    return;
  }
  const members = session.bound ? familyRoster(session.familyRole, familyMembers) : [];
  const signature = JSON.stringify(members);
  if (signature === lastSyncedFamily) return;
  lastSyncedFamily = signature;
  window.parent.postMessage({ type: 'device-family', members }, origin);
}

function replaceFamilyMembers(members, persist = false) {
  if (JSON.stringify(members) === JSON.stringify(familyMembers)) return;
  familyMembers = members;
  if (persist) saveFamilyMembers(familyMembers);
  publish();
  syncFamily();
}

export function setParentProfile(nextProfile) {
  profile = nextProfile;
  update({
    bound: deviceActivated && Boolean(profile),
    babyName: profile?.name || null,
    familyRole: profile?.role || null,
  });
  syncFamily();
  restorePendingLimit();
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
export const bindParentDevice = () => sendPairingRequest(
  'device-bind-complete', 'device-bind-result', '未收到设备确认，请检查设备是否开机联网。',
);
const commands = createParentCommands({
  getState: () => session, update, linked,
  send: (type, detail) => window.parent.postMessage({ type, ...detail }, origin),
});
function restorePendingLimit() {
  if (session.bound && pendingLimit && !session.commands.dailyLimit) commands.submit('dailyLimit', pendingLimit.value);
  commands.reconnect();
}

function refreshGuardUsage() {
  const { usedSeconds, dailyLimit: appliedLimit } = readGuardUsage();
  const dailyLimit = pendingLimit ? pendingLimit.value : appliedLimit;
  const usedTodayMinutes = Math.floor(usedSeconds / 60);
  const limitReached = appliedLimit !== null && usedSeconds >= appliedLimit * 60;
  if (dailyLimit !== session.dailyLimit || usedTodayMinutes !== session.usedTodayMinutes || limitReached !== session.limitReached) {
    update({ dailyLimit, usedTodayMinutes, limitReached });
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === familyMembersKey || event.key === null) replaceFamilyMembers(readFamilyMembers());
  if (session.online !== true) return;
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
const commandTypes = new Set(['device-incoming-call', 'device-call-end', 'device-call-answer', 'device-set-disabled', 'device-set-camera-enabled', 'device-set-volume', 'device-set-brightness', 'device-voice-message', 'device-ota-available']);
const replyTypes = new Set(['device-call-state', 'device-camera-result', 'device-sos', 'device-bind-state']);

window.addEventListener('message', (event) => {
  if (event.origin !== origin) return;
  const message = event.data;
  if (linked() && event.source === window.parent) {
    if (replyTypes.has(message?.type)) broadcast(message);
    if (message?.type === 'device-command-result' && commands.receive(message) && message.name === 'dailyLimit') {
      clearPendingDailyLimit(message.value);
      pendingLimit = null;
    }
    if (message?.type === 'device-status') {
      const patch = {};
      if (typeof message.activated === 'boolean') {
        deviceActivated = message.activated;
        patch.bound = deviceActivated && Boolean(profile);
      }
      if (typeof message.online === 'boolean') patch.online = message.online;
      if (typeof message.powered === 'boolean') patch.powered = message.powered;
      // 设备侧也能改设置（快捷设置/演示控制台），没有待下发命令时以设备上报为准。
      [['disabled', 'focus', 'boolean'], ['cameraEnabled', 'camera', 'boolean'], ['volume', 'volume', 'number'], ['brightness', 'brightness', 'number']]
        .forEach(([key, command, type]) => {
          if (typeof message[key] === type && session.commands?.[command]?.phase !== 'pending') patch[key] = message[key];
        });
      if (Number.isFinite(message.battery)) patch.battery = Math.max(0, Math.min(100, message.battery));
      if (Number.isFinite(message.lastSync)) patch.lastSync = message.lastSync;
      if (message.location && typeof message.location.name === 'string' && Number.isFinite(message.location.updatedAt)) {
        patch.location = message.location;
      }
      if (message.playback === null || typeof message.playback?.title === 'string') patch.playback = message.playback;
      if (!pendingLimit && isDailyLimit(message.dailyLimit)) patch.dailyLimit = message.dailyLimit;
      if (message.online === true) {
        if (session.online !== true) {
          listeningHistory = toHistory(library.getState().recent);
          chatHistory = readChatHistory();
        }
        if (Number.isInteger(message.usedTodayMinutes) && message.usedTodayMinutes >= 0) patch.usedTodayMinutes = message.usedTodayMinutes;
        if (typeof message.limitReached === 'boolean') patch.limitReached = message.limitReached;
      }
      update(patch);
      syncFamily();
      restorePendingLimit();
    }
    if (message?.type === 'device-bind-state' && typeof message.activated === 'boolean') {
      deviceActivated = message.activated;
      update(message.activated ? { bound: Boolean(profile) } : { bound: false, location: null, lastSync: null });
      if (!deviceActivated) {
        pairingRequests.forEach((request) => request.complete(false, '设备已回到待绑定状态，请重新扫码。'));
      }
      syncFamily();
      restorePendingLimit();
    }
    const request = pairingRequests.get(message?.type);
    if (request && request.requestId === message.requestId) {
      request.complete(message.ok === true, message.reason || '设备暂时无法连接，请重试。');
    }
    return;
  }
  if (!frames.some((frame) => frame.contentWindow === event.source)) return;
  if (message?.type === 'parent-device-ready') {
    event.source.postMessage({ type: 'parent-device-state', state: stateForFrames() }, origin);
    event.source.postMessage({ type: 'parent-device-linked', value: linked() }, origin);
    if (linked()) window.parent.postMessage({ type: 'device-status-request' }, origin);
  }
  if (message?.type === 'parent-family-change' && event.source === manageFrame?.contentWindow && session.bound) {
    const [member] = normalizeFamilyMembers([message.member]);
    if (!member || member === session.familyRole) return;
    if (message.action === 'add' && familyRoster(session.familyRole, familyMembers).length < familyMemberLimit) {
      replaceFamilyMembers(normalizeFamilyMembers([...familyMembers, member]), true);
    }
    if (message.action === 'remove') replaceFamilyMembers(familyMembers.filter((name) => name !== member), true);
  }
  if (message?.type === 'parent-device-update') {
    const patch = message.patch || {};
    const controls = ['disabled', 'cameraEnabled', 'volume', 'brightness', 'schedule', 'commands'];
    update(Object.fromEntries(controls.filter((key) => key in patch).map((key) => [key, patch[key]])));
    restorePendingLimit();
  }
  if (message?.type === 'parent-send-command' && message.name === 'dailyLimit') {
    if (!session.bound || !isDailyLimit(message.value)) return;
    pendingLimit = { value: message.value };
    savePendingDailyLimit(message.value);
    commands.submit('dailyLimit', message.value);
  } else if (message?.type === 'parent-send-command') {
    if (message.name === 'schedule') saveSchedule(message.value);
    commands.submit(message.name, message.value);
  }
  if (commandTypes.has(message?.type) && linked()) window.parent.postMessage(message, origin);
  if (message?.type === 'device-location-request' && linked() && session.bound && session.online) {
    window.parent.postMessage({ type: 'device-location-request' }, origin);
  }
});
frames.forEach((frame) => frame.addEventListener('load', publish));
restorePendingLimit();
publish();
broadcast({ type: 'parent-device-linked', value: linked() });
