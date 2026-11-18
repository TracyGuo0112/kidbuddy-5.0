// 通话记录：家长端与设备端共用一份本地记录，保留 30 天。
export const callLogKey = 'kidbuddy.call-log.v1';
export const callLogRetentionMs = 30 * 24 * 60 * 60 * 1000;
const maxEntries = 200;

const timeFormat = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai',
});

const storage = () => {
  try { return globalThis.localStorage; } catch { return null; }
};

const normalize = (value) => {
  const entries = Array.isArray(value?.entries) ? value.entries : [];
  return entries
    .filter((entry) => entry && typeof entry.id === 'string' && Number.isFinite(entry.at))
    .map((entry) => ({
      id: entry.id,
      direction: entry.direction === 'out' ? 'out' : 'in',
      name: typeof entry.name === 'string' ? entry.name : '',
      duration: Number.isFinite(entry.duration) ? Math.max(0, entry.duration) : 0,
      missed: entry.missed === true,
      at: entry.at,
    }))
    .sort((first, second) => second.at - first.at)
    .slice(0, maxEntries);
};

export function readCallLog(now = Date.now(), storageArea = storage()) {
  try {
    const saved = normalize(JSON.parse(storageArea?.getItem(callLogKey) || 'null'));
    return saved.filter((entry) => now - entry.at <= callLogRetentionMs);
  } catch { return []; }
}

export function appendCall(entry, now = Date.now(), storageArea = storage()) {
  const current = readCallLog(now, storageArea);
  const record = {
    id: `call-${globalThis.crypto?.randomUUID?.() || `${now}-${Math.random().toString(36).slice(2)}`}`,
    direction: entry?.direction === 'out' ? 'out' : 'in',
    name: typeof entry?.name === 'string' ? entry.name : '',
    duration: Number.isFinite(entry?.duration) ? Math.max(0, entry.duration) : 0,
    missed: entry?.missed === true,
    at: now,
  };
  try {
    storageArea?.setItem(callLogKey, JSON.stringify({ version: 1, entries: [record, ...current].slice(0, maxEntries) }));
  } catch { /* 预览环境可能禁用存储 */ }
  return record;
}

export const formatCallTime = (at) => (Number.isFinite(at) ? timeFormat.format(at) : '');

export const formatCallDuration = (seconds) => {
  const value = Math.max(0, Math.round(seconds || 0));
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
};
