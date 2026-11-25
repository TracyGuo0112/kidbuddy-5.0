import { guardDate } from './guard-activity.js';
import { beanRecipes, readBeanEvents } from './sound-bean.js';
import { ipFriends, boboOutfits } from './ip-friends.js';
import { soundCards } from '../device/sound-cards.js';
import { endings } from '../device/play-theatre-story.js';

export const companionKey = 'kidbuddy.companion.v2';
export const theatreEndingsKey = 'kidbuddy.play-theatre-endings.v1';
export const intimacyStage = (points) => points >= 120 ? 3 : points >= 50 ? 2 : 1;
const caps = { listen: 40, chat: 30, cards: 5, bedtime: 10, bean: 24, habit: 16, camera: 15, blow: 24, theatre: 20, quiz: 15, feed: 25 };
const count = (value, max = Infinity) => Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0;
const ids = value => Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string'))] : [];
const record = value => value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};
const day = 86400000;
let fallback;
let storageBlocked = false;

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

export function readCompanion() {
  const value = (storageBlocked ? fallback : read(companionKey)) || {};
  const date = guardDate();
  const today = value.daily?.date === date ? value.daily : {};
  const theatreEndings = ids(value.theatreEndings);
  const legacy = ids(read(theatreEndingsKey)).filter(id => Object.hasOwn(endings, id) && !theatreEndings.includes(id));
  const needsBeanMigration = !value.beanHistoryMigrated && !count(value.energyEarnedTotal);
  const events = needsBeanMigration ? readBeanEvents() : [];
  const duplicates = events.length - new Set(events.map(event => event.recipe)).size;
  const unlockedOutfits = [...new Set(['default', ...ids(value.unlockedOutfits)])];
  const unlockedGuests = [...new Set(['bobo', ...ids(value.unlockedGuests)])];
  const progress = {
    points: count(value.points),
    energyBeans: duplicates ? Math.max(count(value.energyBeans), duplicates - count(value.energySpentTotal)) : count(value.energyBeans),
    energyEarnedTotal: Math.max(count(value.energyEarnedTotal), duplicates),
    beanHistoryMigrated: true,
    energySpentTotal: count(value.energySpentTotal),
    unlockedOutfits, unlockedGuests,
    activeOutfit: unlockedOutfits.includes(value.activeOutfit) ? value.activeOutfit : 'default',
    activeGuest: unlockedGuests.includes(value.activeGuest) ? value.activeGuest : 'bobo',
    lastInteractionAt: count(value.lastInteractionAt),
    lastWelcomeAt: count(value.lastWelcomeAt),
    moments: Array.isArray(value.moments) ? value.moments : [],
    cards: ids(value.cards),
    cardUnlockedAt: record(value.cardUnlockedAt),
    cardSource: record(value.cardSource),
    theatreEndings: [...theatreEndings, ...legacy],
    theatreUnlockedAt: record(value.theatreUnlockedAt),
    theatreLastAt: record(value.theatreLastAt),
    seedTravels: ids(value.seedTravels),
    seedTravelUnlockedAt: record(value.seedTravelUnlockedAt),
    seedTravelLastAt: record(value.seedTravelLastAt),
    seedTravelCount: record(value.seedTravelCount),
    completions: record(value.completions),
    quizCompletions: record(value.quizCompletions),
    cameraDailyItems: today.date ? ids(value.cameraDailyItems) : [],
    daily: { date, listenSeconds: count(today.listenSeconds),
      ...Object.fromEntries(Object.entries(caps).map(([kind, cap]) => [kind, count(today[kind], cap)])) },
  };
  // An empty, unbound account must stay empty after a demo reset.
  if (legacy.length || (needsBeanMigration && (Object.keys(value).length || events.length))) save(progress);
  return progress;
}

export function save(progress) {
  fallback = progress;
  try {
    localStorage.setItem(companionKey, JSON.stringify(progress));
    storageBlocked = false;
  } catch { storageBlocked = true; }
}

function award(progress, kind, amount) {
  const gain = Math.min(amount, caps[kind] - progress.daily[kind]);
  progress.daily[kind] += gain;
  progress.points += gain;
}

function unlock(progress, card, source) {
  if (!card || progress.cards.includes(card.id) || progress.daily.cards >= 5) return;
  progress.cards.push(card.id);
  progress.cardUnlockedAt[card.id] = Date.now();
  progress.cardSource[card.id] = source;
  progress.points += 10;
  progress.daily.cards += 1;
  return card;
}

function result(progress, extra = {}) {
  return { ok: true, pointsDelta: 0, energyDelta: 0, stage: intimacyStage(progress.points), promoted: false, newlyUnlocked: false, ...extra };
}

function finishInteraction(progress, before, { card, energy = 0, newlyUnlocked = Boolean(card), changed = false } = {}) {
  const stage = intimacyStage(progress.points);
  const promoted = stage > intimacyStage(before);
  if (promoted) progress.moments.push({ id: 'stage-' + stage, stage });
  if (card) progress.moments.push({ id: 'card-' + card.id, card: card.id, deferred: promoted });
  progress.energyBeans += energy;
  progress.energyEarnedTotal += Math.max(0, energy);
  progress.energySpentTotal += Math.max(0, -energy);
  progress.lastInteractionAt = Date.now();
  save(progress);
  const outcome = result(progress, { pointsDelta: progress.points - before, energyDelta: energy, promoted, newlyUnlocked, card: card?.id });
  if ((outcome.pointsDelta || energy || changed || newlyUnlocked) && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('companion-award', { detail: outcome }));
  }
  return outcome;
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
  award(progress, 'bedtime', 10);
  return finishInteraction(progress, before);
}

let continuousSeconds = 0;
const heardEpisodes = new Map();

export function clearCompanionSession() {
  fallback = undefined;
  storageBlocked = false;
  continuousSeconds = 0;
  heardEpisodes.clear();
}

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
  if (milestone) award(progress, 'listen', 5);
  if (finished) {
    const now = Date.now();
    if (now - count(progress.completions[track.id]) >= 86400000) {
      award(progress, 'listen', 5);
      progress.completions[track.id] = now;
    }
    card = unlock(progress, soundCards.find(card => card.episodeId === track.id), 'listen');
  }
  return finishInteraction(progress, before, { card });
}

export function recordConversationPair(firstQuestion = '') {
  const progress = readCompanion();
  const before = progress.points;
  award(progress, 'chat', 8);
  const card = unlock(progress, soundCards.find(card => firstQuestion.includes(card.title)), 'chat');
  return finishInteraction(progress, before, { card });
}

function earn(kind, points, energy, fresh = false) {
  const progress = readCompanion();
  const before = progress.points;
  award(progress, kind, points);
  return finishInteraction(progress, before, { energy, newlyUnlocked: fresh });
}

export function recordBeanSynthesis({ fresh, recipeId }) {
  if (!beanRecipes.some(recipe => recipe.id === recipeId)) return result(readCompanion(), { ok: false, reason: 'unknown' });
  return earn('bean', fresh ? 8 : 3, fresh ? 0 : 1, fresh);
}

export const recordHabitCompletion = () => earn('habit', 8, 2);
export const recordBlowCompletion = () => earn('blow', 5, 1);

export function recordSeedTravel(ipId) {
  const progress = readCompanion();
  if (!ipFriends.some(friend => friend.id === ipId)) return result(progress, { ok: false, reason: 'unknown' });
  const fresh = !progress.seedTravels.includes(ipId);
  if (fresh) {
    progress.seedTravels.push(ipId);
    progress.seedTravelUnlockedAt[ipId] = Date.now();
  }
  if (!progress.unlockedGuests.includes(ipId)) progress.unlockedGuests.push(ipId);
  progress.seedTravelCount[ipId] = count(progress.seedTravelCount[ipId]) + 1;
  progress.seedTravelLastAt[ipId] = Date.now();
  const before = progress.points;
  award(progress, 'blow', fresh ? 8 : 4);
  return finishInteraction(progress, before, { energy: fresh ? 2 : 1, newlyUnlocked: fresh });
}

export function recordTheatreEnding(endingId) {
  const progress = readCompanion();
  if (!Object.hasOwn(endings, endingId)) return result(progress, { ok: false, reason: 'unknown' });
  const fresh = !progress.theatreEndings.includes(endingId);
  if (fresh) {
    progress.theatreEndings.push(endingId);
    progress.theatreUnlockedAt[endingId] = Date.now();
  }
  const before = progress.points;
  award(progress, 'theatre', fresh ? 10 : 4);
  progress.theatreLastAt[endingId] = Date.now();
  const outcome = finishInteraction(progress, before, { energy: fresh ? 2 : 1, newlyUnlocked: fresh });
  try { localStorage.setItem(theatreEndingsKey, JSON.stringify(progress.theatreEndings)); }
  catch { /* The ledger can still keep the ending for this session. */ }
  return outcome;
}

export function recordCameraDiscovery({ item, cardId }) {
  const progress = readCompanion();
  if (!item || item === 'unclear' || progress.cameraDailyItems.includes(item)) return result(progress);
  const before = progress.points;
  progress.cameraDailyItems.push(item);
  award(progress, 'camera', 5);
  const card = unlock(progress, soundCards.find(entry => entry.id === cardId), 'camera');
  return finishInteraction(progress, before, { card, energy: 1 });
}

export function recordQuizCompletion(episodeId) {
  const progress = readCompanion();
  const now = Date.now();
  if (!episodeId || now - count(progress.quizCompletions[episodeId]) < day) return result(progress);
  const before = progress.points;
  progress.quizCompletions[episodeId] = now;
  award(progress, 'quiz', 5);
  return finishInteraction(progress, before, { energy: 1 });
}

export function feedCompanion() {
  const progress = readCompanion();
  if (progress.daily.feed >= caps.feed) return result(progress, { ok: false, reason: 'daily-limit' });
  if (progress.energyBeans < 2) return result(progress, { ok: false, reason: 'balance' });
  const before = progress.points;
  award(progress, 'feed', 5);
  return finishInteraction(progress, before, { energy: -2 });
}

export function equipOutfit(id) {
  const progress = readCompanion();
  if (!progress.unlockedOutfits.includes(id)) return result(progress, { ok: false, reason: 'locked' });
  progress.activeOutfit = id;
  return finishInteraction(progress, progress.points, { changed: true });
}

export function unlockOutfit(id) {
  const progress = readCompanion();
  const outfit = boboOutfits.find(entry => entry.id === id);
  if (!outfit) return result(progress, { ok: false, reason: 'unknown' });
  if (progress.unlockedOutfits.includes(id)) return equipOutfit(id);
  if (progress.energyBeans < outfit.cost) return result(progress, { ok: false, reason: 'balance' });
  progress.unlockedOutfits.push(id);
  progress.activeOutfit = id;
  return finishInteraction(progress, progress.points, { energy: -outfit.cost, newlyUnlocked: true });
}

export function setActiveGuest(id) {
  const progress = readCompanion();
  if (!progress.unlockedGuests.includes(id)) return result(progress, { ok: false, reason: 'locked' });
  progress.activeGuest = id;
  return finishInteraction(progress, progress.points, { changed: true });
}
