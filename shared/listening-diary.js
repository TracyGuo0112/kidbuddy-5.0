import { guardDate } from './guard-activity.js';

export const listeningDiaryKey = 'kidbuddy.listening-diary.v1';
let pending;

export function readListeningDiary() {
  try {
    const entries = JSON.parse(localStorage.getItem(listeningDiaryKey));
    return Array.isArray(entries) ? entries.filter(entry =>
      entry && typeof entry.episodeId === 'string' && Number.isFinite(entry.firstPlayedAt) && Array.isArray(entry.ranges)) : [];
  } catch { return []; }
}

function storeCoverage({ albumId, episodeId, date, duration, firstPlayedAt, playedAt, elapsed, coverage }) {
  const entries = readListeningDiary();
  const same = entry => entry.date === date && entry.episodeId === episodeId;
  const previous = entries.find(same);
  const ranges = [];
  // Native range boundaries can differ by a decoder sample at a pause/resume boundary.
  const tolerance = .001;
  for (const [start, end] of [...(previous?.ranges || []), ...coverage].sort((a, b) => a[0] - b[0])) {
    const last = ranges.at(-1);
    if (last && start <= last[1] + tolerance) last[1] = Math.max(last[1], end);
    else ranges.push([start, end]);
  }
  const completedAt = previous?.completedAt || (ranges[0][0] <= tolerance && ranges[0][1] + tolerance >= duration ? playedAt : null);
  const entry = { albumId, episodeId, date, firstPlayedAt: previous?.firstPlayedAt || firstPlayedAt, playedAt, elapsed, ranges, completedAt };
  try { localStorage.setItem(listeningDiaryKey, JSON.stringify([entry, ...entries.filter(item => !same(item))].slice(0, 150))); }
  catch { /* Recent playback stays available when browser storage is full. */ }
}

export function noteHeardRanges(albumId, episodeId, duration, coverage, position) {
  if (!coverage.length || !Number.isFinite(duration) || duration <= 0) return;
  flushListeningDiary();
  const now = Date.now();
  storeCoverage({ albumId, episodeId, duration, coverage, elapsed: Math.floor(position), date: guardDate(now), firstPlayedAt: now, playedAt: now });
}

export function flushListeningDiary() {
  if (!pending) return;
  const { from, to } = pending;
  storeCoverage({ ...pending, coverage: [[from, to]], elapsed: to });
  pending = null;
}

export function noteHeardSecond(albumId, track, elapsed) {
  const from = Math.floor(elapsed);
  if (!track?.id || !Number.isFinite(from) || from < 0 || from >= track.duration) return;
  const now = Date.now();
  const date = guardDate(now);
  if (pending && (pending.episodeId !== track.id || pending.date !== date || pending.to !== from)) flushListeningDiary();
  if (!pending) pending = { albumId, episodeId: track.id, date, duration: Math.ceil(track.duration), firstPlayedAt: now, from };
  pending.to = from + 1;
  pending.playedAt = now;
  if (from === 0 || pending.to >= pending.duration || pending.to - pending.from >= 5) flushListeningDiary();
}
