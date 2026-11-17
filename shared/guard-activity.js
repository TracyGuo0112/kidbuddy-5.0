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

export function readChatHistory() {
  const entries = read(guardChatKey);
  if (!Array.isArray(entries)) return [];
  return entries.filter((entry) => typeof entry?.id === 'string' && typeof entry.question === 'string'
    && typeof entry.answer === 'string' && Number.isFinite(entry.askedAt)).slice(0, 100);
}

export function rememberChat(entry) {
  write(guardChatKey, [entry, ...readChatHistory()].slice(0, 100));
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
