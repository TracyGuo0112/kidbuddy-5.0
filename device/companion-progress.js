import { guardDate } from '../shared/guard-activity.js';
import { soundCards } from './sound-cards.js';

// Start this revision at zero instead of inheriting the former prefilled demo progress.
export const companionKey = 'kidbuddy.companion.v2';
export const intimacyStage = (points) => points >= 120 ? 3 : points >= 50 ? 2 : 1;
let fallback;
let storageBlocked = false;
const count = (value, max = Infinity) => Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0;

export function readCompanion() {
  let value;
  try { value = storageBlocked ? fallback : JSON.parse(localStorage.getItem(companionKey)); }
  catch { value = fallback; }
  const date = guardDate();
  const today = value?.daily?.date === date ? value.daily : {};
  return {
    points: count(value?.points),
    lastInteractionAt: count(value?.lastInteractionAt),
    lastWelcomeAt: count(value?.lastWelcomeAt),
    moments: Array.isArray(value?.moments) ? value.moments : [],
    cards: Array.isArray(value?.cards) ? value.cards : [],
    cardUnlockedAt: value?.cardUnlockedAt && typeof value.cardUnlockedAt === 'object' && !Array.isArray(value.cardUnlockedAt) ? value.cardUnlockedAt : {},
    completions: value?.completions && typeof value.completions === 'object' && !Array.isArray(value.completions) ? value.completions : {},
    daily: { date, listenSeconds: count(today.listenSeconds), listen: count(today.listen, 40), chat: count(today.chat, 30), cards: count(today.cards, 5), bedtime: count(today.bedtime, 10) },
  };
}

function save(progress) {
  fallback = progress;
  try {
    localStorage.setItem(companionKey, JSON.stringify(progress));
    storageBlocked = false;
  } catch { storageBlocked = true; }
}

function award(progress, kind, amount, cap) {
  const gain = Math.min(amount, cap - progress.daily[kind]);
  progress.daily[kind] += gain;
  progress.points += gain;
}

function unlock(progress, card) {
  if (!card || progress.cards.includes(card.id) || progress.daily.cards >= 5) return;
  progress.cards.push(card.id);
  progress.cardUnlockedAt[card.id] = Date.now();
  progress.points += 10;
  progress.daily.cards += 1;
  return card;
}

function finishInteraction(progress, before, card) {
  const stage = intimacyStage(progress.points);
  const promoted = stage > intimacyStage(before);
  if (promoted) progress.moments.push({ id: 'stage-' + stage, stage });
  if (card) progress.moments.push({ id: 'card-' + card.id, card: card.id, deferred: promoted });
  progress.lastInteractionAt = Date.now();
  save(progress);
  if (progress.points > before && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('companion-award', { detail: { stage, promoted, card: card?.id } }));
  }
}

export function finishMoment(id) {
  const progress = readCompanion();
  progress.moments = progress.moments.filter(moment => moment.id !== id);
  save(progress);
}

export function releaseCollectionMoments() {
  const progress = readCompanion();
  if (!progress.moments.some(moment => moment.deferred)) return;
  progress.moments.forEach(moment => { moment.deferred = false; });
  save(progress);
}

export function visitCompanion(lastPlayedAt = 0, now = Date.now()) {
  const progress = readCompanion();
  const legacyActivity = Math.max(count(lastPlayedAt), ...Object.values(progress.cardUnlockedAt).map(v => count(v)), ...Object.values(progress.completions).map(v => count(v)));
  const previous = progress.lastInteractionAt || legacyActivity;
  const missed = previous > 0 && now - previous >= 48 * 3600000 && progress.lastWelcomeAt < previous;
  // A lock/unlock alone must not move the timestamp of the last meaningful interaction.
  if (missed) progress.lastWelcomeAt = now;
  const firstVisit = !progress.lastInteractionAt;
  if (firstVisit) progress.lastInteractionAt = previous || now;
  if (missed || firstVisit) save(progress);
  return missed;
}

export function recordBedtimeCompletion() {
  const progress = readCompanion();
  const before = progress.points;
  award(progress, 'bedtime', 10, 10);
  finishInteraction(progress, before);
}

let continuousSeconds = 0;
const heardEpisodes = new Map();

export function recordListeningTick(track, elapsed) {
  if (!track?.id) {
    continuousSeconds = 0;
    return;
  }
  // Count audible seconds once per episode, including playback on either side of a pause or seek.
  const position = Math.floor(elapsed);
  if (!Number.isFinite(position) || position < 0 || position >= track.duration) return;
  let heard = heardEpisodes.get(track.id);
  if (!heard) {
    heard = { seconds: new Uint8Array(Math.ceil(track.duration)), total: 0 };
    heardEpisodes.set(track.id, heard);
  }
  const fresh = !heard.seconds[position];
  if (fresh) {
    heard.seconds[position] = 1;
    heard.total += 1;
  }
  continuousSeconds += 1;
  const finished = fresh && heard.total >= Math.ceil(track.duration * .8);
  if (finished) heardEpisodes.delete(track.id);
  const milestone = continuousSeconds % 300 === 0;
  const progress = readCompanion();
  const before = progress.points;
  let card;
  progress.daily.listenSeconds += 1;
  if (milestone) award(progress, 'listen', 5, 40);
  if (finished) {
    const now = Date.now();
    if (now - count(progress.completions[track.id]) >= 86400000) {
      award(progress, 'listen', 5, 40);
      progress.completions[track.id] = now;
    }
    card = unlock(progress, soundCards.find(card => card.episodeId === track.id));
  }
  finishInteraction(progress, before, card);
}

export function recordConversationPair(firstQuestion) {
  const progress = readCompanion();
  const before = progress.points;
  award(progress, 'chat', 8, 30);
  const card = unlock(progress, soundCards.find(card => firstQuestion.includes(card.title)));
  finishInteraction(progress, before, card);
}
