import { summarizeTurn } from './chat-summary.js';

export const guardUsageKey = 'kidbuddy.device-usage.v1';
export const guardChatKey = 'kidbuddy.device-chat-history.v1';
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
  const { summary, tags } = entry.summary
    ? { summary: entry.summary, tags: Array.isArray(entry.tags) && entry.tags.length ? entry.tags : ['闲聊'] }
    : summarizeTurn({ question, answer });
  return { id: entry.id, question, answer, askedAt: entry.askedAt, summary, tags };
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

export function savePendingDailyLimit(value) {
  write(pendingDailyLimitKey, { value });
}

export function clearPendingDailyLimit(value) {
  if (readPendingDailyLimit()?.value !== value) return;
  try { localStorage.removeItem(pendingDailyLimitKey); }
  catch { /* The preview can continue in memory when storage is unavailable. */ }
}
