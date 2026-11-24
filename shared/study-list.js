export const studyListKey = 'kidbuddy.study-list.v1';
export const studyItemLimit = 30;

const cleanAlbum = (value) => (typeof value === 'string' && /^[a-z0-9-]{1,80}$/.test(value) ? value : null);

export function normalizeStudyList(value) {
  if (!value || typeof value !== 'object') return null;
  const seen = new Set();
  const items = [];
  for (const item of Array.isArray(value.items) ? value.items : []) {
    const albumId = cleanAlbum(item?.albumId);
    if (!albumId || seen.has(albumId)) continue;
    seen.add(albumId);
    items.push({ albumId, doneAt: Number.isFinite(item?.doneAt) ? item.doneAt : null });
    if (items.length >= studyItemLimit) break;
  }
  if (!items.length) return null;
  const title = typeof value.title === 'string' && value.title.trim() ? value.title.trim().slice(0, 20) : '今日学习';
  return { title, items, updatedAt: Number.isFinite(value.updatedAt) ? value.updatedAt : null };
}

export function readStudyList() {
  try {
    return normalizeStudyList(JSON.parse(localStorage.getItem(studyListKey) || 'null'));
  } catch { return null; }
}

export function writeStudyList(value) {
  const list = normalizeStudyList(value && { ...value, updatedAt: Date.now() });
  try {
    if (list) localStorage.setItem(studyListKey, JSON.stringify(list));
    else localStorage.removeItem(studyListKey);
  } catch { /* 预览环境可能禁用存储 */ }
  return list;
}

export function markStudyDone(albumId, now = Date.now()) {
  // Playback can finish after the stored list has changed.
  const list = readStudyList();
  const item = list?.items.find((entry) => entry.albumId === albumId);
  if (!item || item.doneAt) return list;
  return writeStudyList({ ...list, items: list.items.map((entry) => entry === item ? { ...entry, doneAt: now } : entry) });
}

export const nextStudyItem = (list) => (list?.items || []).find((item) => !item.doneAt) || list?.items?.[0] || null;
