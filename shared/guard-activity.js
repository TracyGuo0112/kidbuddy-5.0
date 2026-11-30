import { beanAlbumEnabled, isBeanPhoto } from './sound-bean.js';
import { summarizeTurn } from './chat-summary.js';

export const guardUsageKey = 'kidbuddy.device-usage.v1';
export const guardCameraKey = 'kidbuddy.device-camera-history.v1';
export const guardChatKey = 'kidbuddy.device-chat-history.v1';
export const guardSosKey = 'kidbuddy.device-sos-history.v1';
export const sosNoticeDismissedKey = 'kidbuddy.sos-notice-dismissed.v1';
export const pendingDailyLimitKey = 'kidbuddy.parent-daily-limit-pending.v1';

const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
});

export const isDailyLimit = (value) => value === null || (Number.isInteger(value) && value >= 1 && value <= 1440);
export const guardDate = (date = new Date()) => calendar.format(date);
export const hasReachedDailyLimit = ({ dailyLimit, usedSeconds }) => dailyLimit !== null && usedSeconds >= dailyLimit * 60;

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The preview can continue in memory when storage is unavailable. */ }
}

export function readGuardUsage(date = guardDate()) {
  const value = read(guardUsageKey);
  return {
    date,
    dailyLimit: isDailyLimit(value?.dailyLimit) ? value.dailyLimit : null,
    usedSeconds: value?.date === date && Number.isFinite(value.usedSeconds) ? Math.max(0, value.usedSeconds) : 0,
  };
}

export function saveGuardUsage(usage) {
  write(guardUsageKey, usage);
}

// 每条对话都带一句话摘要和话题标签；原始问答只用于详情里的消息对话框。
const normalizeChat = (entry) => {
  if (!entry || typeof entry.id !== 'string' || !Number.isFinite(entry.askedAt)) return null;
  const question = typeof entry.question === 'string' ? entry.question : '';
  const answer = typeof entry.answer === 'string' ? entry.answer : '';
  if (!question && !answer) return null;
  const albumTitle = typeof entry.albumTitle === 'string' ? entry.albumTitle.trim() : '';
  const englishMode = Boolean(entry.englishMode);
  const { summary, tags: baseTags } = entry.summary
    ? { summary: entry.summary, tags: Array.isArray(entry.tags) && entry.tags.length ? entry.tags : ['闲聊'] }
    : summarizeTurn({ question, answer, englishMode });
  const prefixTags = [
    ...(albumTitle ? [`听《${albumTitle}》`] : []),
    ...(englishMode ? ['ABC 英语陪练'] : []),
  ];
  const tags = prefixTags.length ? [...prefixTags, ...baseTags.filter(tag => !prefixTags.includes(tag))] : baseTags;
  return {
    id: entry.id, question, answer, askedAt: entry.askedAt, summary, tags,
    ...(albumTitle ? { albumTitle } : {}),
    ...(englishMode ? { englishMode: true } : {}),
  };
};

export function readChatHistory() {
  const entries = read(guardChatKey);
  if (!Array.isArray(entries)) return [];
  return entries.map(normalizeChat).filter(Boolean).slice(0, 100);
}

export function rememberChat(entry) {
  const record = normalizeChat(entry);
  if (!record) return;
  write(guardChatKey, [record, ...readChatHistory()].slice(0, 100));
}

export function readPendingDailyLimit() {
  const pending = read(pendingDailyLimitKey);
  return isDailyLimit(pending?.value) ? pending : null;
}

export function readCameraHistory() {
  const entries = read(guardCameraKey);
  return Array.isArray(entries) ? entries.filter(entry => entry && typeof entry.id === 'string' && Number.isFinite(entry.at)).slice(0, 50) : [];
}

export function rememberCameraDiscovery(entry) {
  const photo = beanAlbumEnabled() && isBeanPhoto(entry.photo) ? entry.photo : null;
  const records = [{ ...entry, photo }, ...readCameraHistory().filter(item => item.id !== entry.id)].slice(0, 50);
  try {
    localStorage.setItem(guardCameraKey, JSON.stringify(records));
  } catch {
    // Keep the learning record when the newest thumbnail exceeds the available space.
    records[0].photo = null;
    write(guardCameraKey, records);
  }
  window.dispatchEvent(new Event('camera-history-change'));
}

export function readSosHistory() {
  const entries = read(guardSosKey);
  return Array.isArray(entries)
    ? entries.filter(entry => entry && typeof entry.id === 'string' && Number.isFinite(entry.at)).slice(0, 50)
    : [];
}

export function rememberSosEvent(entry) {
  if (!entry || !Number.isFinite(entry.at)) return null;
  const record = {
    id: typeof entry.id === 'string' && entry.id ? entry.id : `sos-${entry.at}-${Math.random().toString(36).slice(2, 6)}`,
    at: entry.at,
    call: ['connected', 'unanswered', 'unavailable'].includes(entry.call) ? entry.call : 'unanswered',
    location: entry.location === 'sent' ? 'sent' : 'failed',
    locationName: typeof entry.locationName === 'string' && entry.locationName.trim() ? entry.locationName.trim() : '阳光幼儿园',
    duration: Number.isFinite(entry.duration) ? Math.max(0, Math.floor(entry.duration)) : 0,
  };
  const next = [record, ...readSosHistory().filter(item => item.id !== record.id)].slice(0, 50);
  write(guardSosKey, next);
  window.dispatchEvent(new Event('sos-history-change'));
  return record;
}
