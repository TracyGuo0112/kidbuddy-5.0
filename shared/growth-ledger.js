import { guardDate } from './guard-activity.js';
import { beanRecipes } from './sound-bean.js';
import { ipFriends, boboOutfits } from './ip-friends.js';
import { soundCards } from '../device/sound-cards.js';

export const companionKey = 'kidbuddy.companion.v3';
export const legacyCompanionKey = 'kidbuddy.companion.v2';
export const theatreEndingsKey = 'kidbuddy.play-theatre-endings.v1';

// M05 · 5 档陪伴关系阶梯（Lv.5 超级铁哥们达成后永久保级，永不衰减）
export const intimacyStages = [
  { stage: 1, name: '新朋友', min: 0, max: 30 },
  { stage: 2, name: '小伙伴', min: 30, max: 100 },
  { stage: 3, name: '好搭档', min: 100, max: 220 },
  { stage: 4, name: '知心好友', min: 220, max: 420 },
  { stage: 5, name: '超级铁哥们', min: 420, max: null },
];

export const companionStageNames = intimacyStages.map(item => item.name);

export const ENERGY_RULES = {
  listen: { energy: 10, dailyCap: 2, label: '听故事' },
  chat: { energy: 5, dailyCap: 2, label: '和波波聊天' },
  explore: { energy: 10, dailyCap: 2, label: '花园探索' },
  feed: { cost: 5, bond: 10, dailyCap: 2, label: '喂波波吃能量' },
  passiveBond: { step: 2, dailyCap: 6 },
  decay: { graceDays: 3, perDay: 5 },
};

export const intimacyStage = (points, bestFriendLocked = false) => {
  if (bestFriendLocked || points >= 420) return 5;
  if (points >= 220) return 4;
  if (points >= 100) return 3;
  if (points >= 30) return 2;
  return 1;
};

export function stageProgress(progress) {
  const locked = Boolean(progress.bestFriendLocked || progress.points >= 420);
  const stage = intimacyStage(progress.points, locked);
  const info = intimacyStages[stage - 1];
  const nextInfo = intimacyStages[stage] || null;
  const isMax = stage >= 5;
  const current = isMax ? Math.max(0, progress.points - info.min) : Math.max(0, progress.points - info.min);
  const span = isMax ? 200 : (info.max - info.min);
  const ratio = isMax ? 1 : Math.max(0, Math.min(1, current / span));
  const remaining = isMax ? 0 : Math.max(0, info.max - progress.points);
  const starRank = isMax ? Math.floor(Math.max(0, progress.points - 420) / 200) : 0;
  const recovering = !locked && progress.points < (progress.peakPoints || 0);
  return {
    stage,
    info,
    nextInfo,
    current,
    span,
    ratio,
    remaining,
    isMax,
    starRank,
    bestFriendLocked: locked,
    recovering,
    peakPoints: progress.peakPoints || progress.points,
  };
}

const count = (value, max = Infinity) => Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0;
const ids = value => Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string'))] : [];
const record = value => value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';

function parseDateMs(dateStr) {
  return Date.parse(`${dateStr}T00:00:00+08:00`);
}

function diffCalendarDays(fromDate, toDate) {
  if (!validDate(fromDate) || !validDate(toDate)) return 0;
  return Math.max(0, Math.round((parseDateMs(toDate) - parseDateMs(fromDate)) / 86400000));
}

function shiftDate(dateStr, deltaDays) {
  const ms = parseDateMs(dateStr) + deltaDays * 86400000;
  return guardDate(new Date(ms));
}

let fallback;
let storageBlocked = false;

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function normalizeDaily(raw, date) {
  const today = raw?.date === date ? raw : {};
  return {
    date,
    listenSeconds: count(today.listenSeconds),
    listenCount: count(today.listenCount, ENERGY_RULES.listen.dailyCap),
    chatCount: count(today.chatCount, ENERGY_RULES.chat.dailyCap),
    exploreCount: count(today.exploreCount, ENERGY_RULES.explore.dailyCap),
    feedCount: count(today.feedCount, ENERGY_RULES.feed.dailyCap),
    passiveBond: count(today.passiveBond, ENERGY_RULES.passiveBond.dailyCap),
    energyEarned: count(today.energyEarned),
    cards: count(today.cards, 5),
    bedtimeCount: count(today.bedtimeCount),
    completedEpisodes: ids(today.completedEpisodes),
    cameraItems: ids(today.cameraItems),
  };
}

function applyDecayIfNeeded(progress, todayDate) {
  if (progress.bestFriendLocked || !validDate(progress.lastActiveDate) || progress.points <= 0) return false;
  const gap = diffCalendarDays(progress.lastActiveDate, todayDate);
  if (gap <= ENERGY_RULES.decay.graceDays) return false;
  const prevGap = validDate(progress.decayAppliedDate)
    ? diffCalendarDays(progress.lastActiveDate, progress.decayAppliedDate)
    : 0;
  const totalBillable = Math.max(0, gap - ENERGY_RULES.decay.graceDays);
  const prevBillable = Math.max(0, prevGap - ENERGY_RULES.decay.graceDays);
  const deltaDays = Math.max(0, totalBillable - prevBillable);
  if (deltaDays <= 0) return false;
  const before = progress.points;
  const beforeStage = intimacyStage(before, false);
  const loss = Math.min(before, deltaDays * ENERGY_RULES.decay.perDay);
  progress.points = Math.max(0, before - loss);
  progress.decayAppliedDate = todayDate;
  if (loss > 0) {
    const afterStage = intimacyStage(progress.points, false);
    progress.lastDecayNotice = {
      gapDays: gap,
      pointsLost: loss,
      fromStage: beforeStage,
      toStage: afterStage,
      at: Date.now(),
    };
  }
  return true;
}

export function readCompanion(now = Date.now()) {
  const date = guardDate(new Date(now));
  const stored = storageBlocked ? fallback : read(companionKey);
  const legacy = !stored ? read(legacyCompanionKey) : null;
  const value = stored || legacy || {};
  const validIpIds = new Set(ipFriends.map(friend => friend.id));
  const validOutfitIds = new Set(boboOutfits.map(outfit => outfit.id));
  const unlockedOutfits = [...new Set(['default', ...ids(value.unlockedOutfits).filter(id => validOutfitIds.has(id))])];
  const unlockedGuests = [...new Set(['bobo', ...ids(value.unlockedGuests).filter(id => validIpIds.has(id))])];
  const seedTravels = ids(value.seedTravels).filter(id => validIpIds.has(id));
  const seedTravelSet = new Set(seedTravels);
  const syncedSeedTravels = Array.isArray(value.syncedSeedTravels)
    ? ids(value.syncedSeedTravels).filter(id => seedTravelSet.has(id))
    : [...seedTravels];
  const syncedSeedSet = new Set(syncedSeedTravels);
  const pickSynced = (source) => Object.fromEntries(
    Object.entries(record(source)).filter(([id]) => syncedSeedSet.has(id))
  );
  const seedTravelUnlockedAt = record(value.seedTravelUnlockedAt);
  const seedTravelLastAt = record(value.seedTravelLastAt);
  const seedTravelCount = record(value.seedTravelCount);
  const syncedSeedTravelUnlockedAt = value.syncedSeedTravelUnlockedAt && typeof value.syncedSeedTravelUnlockedAt === 'object'
    ? pickSynced(value.syncedSeedTravelUnlockedAt)
    : pickSynced(seedTravelUnlockedAt);
  const syncedSeedTravelLastAt = value.syncedSeedTravelLastAt && typeof value.syncedSeedTravelLastAt === 'object'
    ? pickSynced(value.syncedSeedTravelLastAt)
    : pickSynced(seedTravelLastAt);
  const syncedSeedTravelCount = value.syncedSeedTravelCount && typeof value.syncedSeedTravelCount === 'object'
    ? pickSynced(value.syncedSeedTravelCount)
    : pickSynced(seedTravelCount);
  // 旧原型余额迁移：按最高档倍率保购买力（仅一次性从 v2 迁入 v3）
  const migratedFromLegacy = Boolean(!stored && legacy && Object.keys(legacy).length);
  const rawPoints = count(value.points);
  const rawEnergy = migratedFromLegacy
    ? count(value.energyBeans) * 25
    : count(value.energy ?? value.energyBeans);
  const peakPoints = Math.max(rawPoints, count(value.peakPoints));
  const bestFriendLocked = Boolean(value.bestFriendLocked || rawPoints >= 420 || peakPoints >= 420);
  const highestStage = Math.max(
    intimacyStage(peakPoints, bestFriendLocked),
    count(value.highestStage, 5),
    1,
  );
  const wishOutfitId = typeof value.wishOutfitId === 'string' && validOutfitIds.has(value.wishOutfitId) && !unlockedOutfits.includes(value.wishOutfitId)
    ? value.wishOutfitId
    : null;
  const progress = {
    points: rawPoints,
    peakPoints,
    highestStage,
    bestFriendLocked,
    energy: rawEnergy,
    energyBeans: rawEnergy,
    energyEarnedTotal: migratedFromLegacy ? rawEnergy : count(value.energyEarnedTotal),
    energySpentTotal: count(value.energySpentTotal),
    unlockedOutfits,
    unlockedGuests,
    activeOutfit: unlockedOutfits.includes(value.activeOutfit) ? value.activeOutfit : 'default',
    outfitEquippedDate: validDate(value.outfitEquippedDate),
    activeGuest: unlockedGuests.includes(value.activeGuest) ? value.activeGuest : 'bobo',
    wishOutfitId,
    lastActiveDate: validDate(value.lastActiveDate),
    decayAppliedDate: validDate(value.decayAppliedDate),
    lastDecayNotice: value.lastDecayNotice && typeof value.lastDecayNotice === 'object' ? value.lastDecayNotice : null,
    lastInteractionAt: count(value.lastInteractionAt),
    lastWelcomeAt: count(value.lastWelcomeAt),
    moments: Array.isArray(value.moments) ? value.moments : [],
    cards: ids(value.cards),
    cardUnlockedAt: record(value.cardUnlockedAt),
    cardSource: record(value.cardSource),
    seedTravels,
    seedTravelUnlockedAt,
    seedTravelLastAt,
    seedTravelCount,
    syncedSeedTravels,
    syncedSeedTravelUnlockedAt,
    syncedSeedTravelLastAt,
    syncedSeedTravelCount,
    episodeHeard: record(value.episodeHeard),
    energyLog: Array.isArray(value.energyLog) ? value.energyLog.slice(0, 30) : [],
    bedtimeCompletions: Array.isArray(value.bedtimeCompletions) ? value.bedtimeCompletions.slice(0, 30) : [],
    redemptions: Array.isArray(value.redemptions) ? value.redemptions.slice(0, 20) : [],
    daily: normalizeDaily(value.daily, date),
  };
  const decayed = applyDecayIfNeeded(progress, date);
  if (migratedFromLegacy || decayed) save(progress);
  return progress;
}

export function save(progress) {
  progress.energyBeans = progress.energy;
  fallback = progress;
  try {
    localStorage.setItem(companionKey, JSON.stringify(progress));
    storageBlocked = false;
  } catch { storageBlocked = true; }
}

function addBondPoints(progress, baseAmount) {
  if (baseAmount <= 0) return 0;
  const before = progress.points;
  let gained = baseAmount;
  if (!progress.bestFriendLocked && before < progress.peakPoints) {
    const deficit = progress.peakPoints - before;
    const doubled = baseAmount * 2;
    if (doubled <= deficit) {
      gained = doubled;
    } else {
      const usedBase = Math.ceil(deficit / 2);
      const leftoverBase = Math.max(0, baseAmount - usedBase);
      gained = deficit + leftoverBase;
    }
  }
  progress.points = before + gained;
  if (progress.points > progress.peakPoints) progress.peakPoints = progress.points;
  const stage = intimacyStage(progress.points, progress.bestFriendLocked);
  if (stage > progress.highestStage) progress.highestStage = stage;
  if (stage >= 5 || progress.points >= 420) {
    progress.bestFriendLocked = true;
    progress.highestStage = 5;
  }
  return gained;
}

function awardPassiveBond(progress) {
  const remaining = ENERGY_RULES.passiveBond.dailyCap - progress.daily.passiveBond;
  if (remaining <= 0) return 0;
  const base = Math.min(ENERGY_RULES.passiveBond.step, remaining);
  progress.daily.passiveBond += base;
  return addBondPoints(progress, base);
}

function pushEnergyLog(progress, { delta, kind, label }) {
  if (!delta) return;
  progress.energyLog.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: Date.now(),
    delta,
    kind,
    label,
    balance: progress.energy,
  });
  progress.energyLog = progress.energyLog.slice(0, 30);
}

function markActiveToday(progress) {
  const today = guardDate();
  progress.lastActiveDate = today;
  progress.decayAppliedDate = '';
  progress.lastInteractionAt = Date.now();
}

function unlockCard(progress, card, source) {
  if (!card || progress.cards.includes(card.id) || progress.daily.cards >= 5) return null;
  progress.cards.push(card.id);
  progress.cardUnlockedAt[card.id] = Date.now();
  progress.cardSource[card.id] = source;
  progress.daily.cards += 1;
  return card;
}

function result(progress, extra = {}) {
  const sp = stageProgress(progress);
  return {
    ok: true,
    pointsDelta: 0,
    energyDelta: 0,
    stage: sp.stage,
    promoted: false,
    reunited: false,
    newlyUnlocked: false,
    recovering: sp.recovering,
    wishReady: isWishAffordable(progress),
    ...extra,
  };
}

export function isWishAffordable(progress) {
  if (!progress?.wishOutfitId || progress.unlockedOutfits.includes(progress.wishOutfitId)) return false;
  const outfit = boboOutfits.find(item => item.id === progress.wishOutfitId);
  return Boolean(outfit && progress.energy >= outfit.cost);
}

export function hasAffordableNewOutfit(progress) {
  return boboOutfits.some(item => item.cost > 0 && !progress.unlockedOutfits.includes(item.id) && progress.energy >= item.cost);
}

function finishInteraction(progress, beforePoints, beforeHighest, {
  card = null,
  energy = 0,
  logKind = '',
  logLabel = '',
  newlyUnlocked = Boolean(card),
  changed = false,
  active = true,
} = {}) {
  const beforeStage = intimacyStage(beforePoints, false);
  const stage = intimacyStage(progress.points, progress.bestFriendLocked);
  const firstTimePromoted = stage > beforeHighest;
  const reunited = !firstTimePromoted && stage > beforeStage;
  if (firstTimePromoted) progress.moments.push({ id: `stage-${stage}`, stage });
  if (card) progress.moments.push({ id: `card-${card.id}`, card: card.id, deferred: firstTimePromoted });
  if (energy !== 0) {
    progress.energy = Math.max(0, progress.energy + energy);
    if (energy > 0) {
      progress.energyEarnedTotal += energy;
      progress.daily.energyEarned += energy;
    } else {
      progress.energySpentTotal += Math.abs(energy);
    }
    pushEnergyLog(progress, { delta: energy, kind: logKind || (energy > 0 ? 'earn' : 'spend'), label: logLabel || (energy > 0 ? '获得能量' : '消耗能量') });
  }
  if (active) {
    markActiveToday(progress);
    if (progress.points >= progress.peakPoints) progress.lastDecayNotice = null;
  }
  save(progress);
  const outcome = result(progress, {
    pointsDelta: progress.points - beforePoints,
    energyDelta: energy,
    promoted: firstTimePromoted,
    reunited,
    newlyUnlocked,
    card: card?.id,
  });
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
  const progress = readCompanion(now);
  const legacyActivity = Math.max(count(lastPlayedAt), ...Object.values(progress.cardUnlockedAt).map(v => count(v)));
  const previous = progress.lastInteractionAt || legacyActivity;
  const missed = previous > 0 && now - previous >= 48 * 3600000 && progress.lastWelcomeAt < previous;
  if (missed) progress.lastWelcomeAt = now;
  const firstVisit = !progress.lastInteractionAt;
  if (firstVisit) progress.lastInteractionAt = previous || now;
  if (missed || firstVisit) save(progress);
  return missed;
}

export function setWishOutfit(id) {
  const progress = readCompanion();
  const valid = id && boboOutfits.some(item => item.id === id) && !progress.unlockedOutfits.includes(id);
  progress.wishOutfitId = valid ? id : null;
  save(progress);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('companion-award', { detail: result(progress) }));
  return progress.wishOutfitId;
}

let continuousSeconds = 0;

export function clearCompanionSession() {
  fallback = undefined;
  storageBlocked = false;
  continuousSeconds = 0;
}

export function recordListeningTick(track, elapsed) {
  if (!track?.id) {
    continuousSeconds = 0;
    return;
  }
  const position = Math.floor(elapsed);
  if (!Number.isFinite(position) || position < 0 || position >= track.duration) return;
  const progress = readCompanion();
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  // 持久化单集已听秒集合（按自然日隔离，避免设备重启丢进度）
  const epKey = `${progress.daily.date}:${track.id}`;
  const heardSet = new Set(Array.isArray(progress.episodeHeard[epKey]) ? progress.episodeHeard[epKey] : []);
  const fresh = !heardSet.has(position);
  if (fresh) {
    heardSet.add(position);
    progress.episodeHeard[epKey] = [...heardSet];
    // 只保留最近 12 条单集进度缓存，避免存储膨胀
    const keys = Object.keys(progress.episodeHeard);
    if (keys.length > 12) delete progress.episodeHeard[keys[0]];
  }
  continuousSeconds += 1;
  progress.daily.listenSeconds += 1;
  const finished = fresh && heardSet.size >= Math.ceil(track.duration * 0.8);
  const milestone = continuousSeconds > 0 && continuousSeconds % 300 === 0;
  let energy = 0;
  let card = null;
  if (finished && !progress.daily.completedEpisodes.includes(track.id)) {
    progress.daily.completedEpisodes.push(track.id);
    if (progress.daily.listenCount < ENERGY_RULES.listen.dailyCap) {
      progress.daily.listenCount += 1;
      energy += ENERGY_RULES.listen.energy;
      awardPassiveBond(progress);
    }
    card = unlockCard(progress, soundCards.find(c => c.episodeId === track.id), 'listen');
  } else if (milestone && progress.daily.listenCount < ENERGY_RULES.listen.dailyCap) {
    progress.daily.listenCount += 1;
    energy += ENERGY_RULES.listen.energy;
    awardPassiveBond(progress);
  }
  if (!energy && !card) {
    // 即使未触发奖励也持久化秒数和单集听完进度
    if (progress.daily.listenSeconds % 5 === 0 || finished) save(progress);
    return result(progress);
  }
  return finishInteraction(progress, beforePoints, beforeHighest, {
    card,
    energy,
    logKind: 'listen',
    logLabel: '听完故事',
  });
}

export function recordBedtimeCompletion() {
  const progress = readCompanion();
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  let energy = 0;
  if (progress.daily.listenCount < ENERGY_RULES.listen.dailyCap) {
    progress.daily.listenCount += 1;
    energy = ENERGY_RULES.listen.energy;
  }
  progress.daily.bedtimeCount = count(progress.daily.bedtimeCount) + 1;
  progress.bedtimeCompletions.unshift({
    id: `bedtime-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    date: progress.daily.date,
    energy,
  });
  progress.bedtimeCompletions = progress.bedtimeCompletions.slice(0, 30);
  awardPassiveBond(progress);
  return finishInteraction(progress, beforePoints, beforeHighest, {
    energy,
    logKind: 'listen',
    logLabel: '晚安听故事',
    changed: true,
  });
}

export function recordConversationPair(firstQuestion = '') {
  const progress = readCompanion();
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  let energy = 0;
  if (progress.daily.chatCount < ENERGY_RULES.chat.dailyCap) {
    progress.daily.chatCount += 1;
    energy = ENERGY_RULES.chat.energy;
  }
  awardPassiveBond(progress);
  const card = unlockCard(progress, soundCards.find(c => firstQuestion.includes(c.title)), 'chat');
  return finishInteraction(progress, beforePoints, beforeHighest, {
    card,
    energy,
    logKind: 'chat',
    logLabel: '和波波聊天',
  });
}

function awardExplore(progress, label, extra = {}) {
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  let energy = 0;
  if (progress.daily.exploreCount < ENERGY_RULES.explore.dailyCap) {
    progress.daily.exploreCount += 1;
    energy = ENERGY_RULES.explore.energy;
  }
  awardPassiveBond(progress);
  return finishInteraction(progress, beforePoints, beforeHighest, {
    energy,
    logKind: 'explore',
    logLabel: label,
    ...extra,
  });
}

export function recordBeanSynthesis({ fresh, recipeId }) {
  const progress = readCompanion();
  if (!beanRecipes.some(recipe => recipe.id === recipeId)) return result(progress, { ok: false, reason: 'unknown' });
  return awardExplore(progress, '调音瓶探索', { newlyUnlocked: Boolean(fresh) });
}

export function recordBlowCompletion() {
  return awardExplore(readCompanion(), '花园吹气魔法');
}

export function recordSeedTravel(ipId, { online = true } = {}) {
  const progress = readCompanion();
  if (!ipFriends.some(friend => friend.id === ipId)) return result(progress, { ok: false, reason: 'unknown' });
  const now = Date.now();
  const fresh = !progress.seedTravels.includes(ipId);
  if (fresh) {
    progress.seedTravels.push(ipId);
    progress.seedTravelUnlockedAt[ipId] = now;
  }
  if (!progress.unlockedGuests.includes(ipId)) progress.unlockedGuests.push(ipId);
  progress.seedTravelCount[ipId] = count(progress.seedTravelCount[ipId]) + 1;
  progress.seedTravelLastAt[ipId] = now;
  if (online) {
    if (!progress.syncedSeedTravels.includes(ipId)) progress.syncedSeedTravels.push(ipId);
    progress.syncedSeedTravelUnlockedAt[ipId] = progress.seedTravelUnlockedAt[ipId];
    progress.syncedSeedTravelLastAt[ipId] = progress.seedTravelLastAt[ipId];
    progress.syncedSeedTravelCount[ipId] = progress.seedTravelCount[ipId];
  }
  return awardExplore(progress, '种子旅行探索', { newlyUnlocked: fresh });
}

export function syncCompanionAtlas() {
  const progress = readCompanion();
  const nextTravels = [...new Set(progress.seedTravels)];
  const nextUnlockedAt = { ...progress.seedTravelUnlockedAt };
  const nextLastAt = { ...progress.seedTravelLastAt };
  const nextCount = { ...progress.seedTravelCount };
  const unchanged =
    JSON.stringify(progress.syncedSeedTravels) === JSON.stringify(nextTravels) &&
    JSON.stringify(progress.syncedSeedTravelUnlockedAt) === JSON.stringify(nextUnlockedAt) &&
    JSON.stringify(progress.syncedSeedTravelLastAt) === JSON.stringify(nextLastAt) &&
    JSON.stringify(progress.syncedSeedTravelCount) === JSON.stringify(nextCount);
  if (unchanged) return false;
  progress.syncedSeedTravels = nextTravels;
  progress.syncedSeedTravelUnlockedAt = nextUnlockedAt;
  progress.syncedSeedTravelLastAt = nextLastAt;
  progress.syncedSeedTravelCount = nextCount;
  save(progress);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('companion-award', { detail: result(progress, { changed: true }) }));
  }
  return true;
}

export function recordCameraDiscovery({ item, cardId, mode = 'object' }) {
  const progress = readCompanion();
  if (!item || item === 'unclear') return result(progress);
  const firstToday = !progress.daily.cameraItems.includes(item);
  if (firstToday) progress.daily.cameraItems.push(item);
  const card = unlockCard(progress, soundCards.find(entry => entry.id === cardId), 'camera');
  if (!firstToday && !card) return result(progress);
  return awardExplore(progress, mode === 'word' ? '拍照识单词' : '拍照识物', { card });
}

export function feedCompanion() {
  const progress = readCompanion();
  if (progress.daily.feedCount >= ENERGY_RULES.feed.dailyCap) {
    return result(progress, { ok: false, reason: 'daily-limit' });
  }
  if (progress.energy < ENERGY_RULES.feed.cost) {
    return result(progress, { ok: false, reason: 'balance' });
  }
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  const wasRecovering = !progress.bestFriendLocked && beforePoints < progress.peakPoints;
  progress.daily.feedCount += 1;
  addBondPoints(progress, ENERGY_RULES.feed.bond);
  const outcome = finishInteraction(progress, beforePoints, beforeHighest, {
    energy: -ENERGY_RULES.feed.cost,
    logKind: 'feed',
    logLabel: '喂波波吃能量',
    changed: true,
    active: true,
  });
  return { ...outcome, wasRecovering };
}

export function equipOutfit(id) {
  const progress = readCompanion();
  if (!progress.unlockedOutfits.includes(id)) return result(progress, { ok: false, reason: 'locked' });
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  progress.activeOutfit = id;
  progress.outfitEquippedDate = id === 'default' ? '' : guardDate();
  return finishInteraction(progress, beforePoints, beforeHighest, { changed: true, active: false });
}

export function unlockOutfit(id, orderId = '') {
  const progress = readCompanion();
  const outfit = boboOutfits.find(entry => entry.id === id);
  if (!outfit) return result(progress, { ok: false, reason: 'unknown' });
  // 幂等保护：同一装扮只扣款发放一次
  if (progress.unlockedOutfits.includes(id)) {
    const equipped = equipOutfit(id);
    return { ...equipped, alreadyOwned: true };
  }
  if (orderId && progress.redemptions.some(item => item.orderId === orderId)) {
    return result(progress, { alreadyOwned: true });
  }
  if (progress.energy < outfit.cost) return result(progress, { ok: false, reason: 'balance' });
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  progress.unlockedOutfits.push(id);
  progress.activeOutfit = id;
  progress.outfitEquippedDate = guardDate();
  if (progress.wishOutfitId === id) progress.wishOutfitId = null;
  progress.redemptions.unshift({
    id: `redeem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: orderId || `ord-${Date.now()}`,
    at: Date.now(),
    outfitId: outfit.id,
    outfitName: outfit.name,
    cost: outfit.cost,
  });
  progress.redemptions = progress.redemptions.slice(0, 20);
  if (outfit.bondBonus > 0) addBondPoints(progress, outfit.bondBonus);
  return finishInteraction(progress, beforePoints, beforeHighest, {
    energy: -outfit.cost,
    logKind: 'redeem',
    logLabel: `兑换${outfit.name}`,
    newlyUnlocked: true,
    changed: true,
    active: true,
  });
}

export function setActiveGuest(id) {
  const progress = readCompanion();
  if (!progress.unlockedGuests.includes(id)) return result(progress, { ok: false, reason: 'locked' });
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  progress.activeGuest = id;
  return finishInteraction(progress, beforePoints, beforeHighest, { changed: true, active: false });
}

// 演示工具：快速增加测试能量 / 模拟连续闲置 N 天测试衰减与 Lv.5 永久保级
export function demoGrantEnergy(amount = 30) {
  const progress = readCompanion();
  const beforePoints = progress.points;
  const beforeHighest = progress.highestStage;
  return finishInteraction(progress, beforePoints, beforeHighest, {
    energy: amount,
    logKind: 'demo',
    logLabel: '演示体验能量',
    changed: true,
    active: true,
  });
}

export function demoSimulateIdleDays(days = 6) {
  const progress = readCompanion();
  const today = guardDate();
  const beforePoints = progress.points;
  const beforeStage = intimacyStage(beforePoints, progress.bestFriendLocked);
  progress.lastActiveDate = shiftDate(today, -Math.max(1, Math.floor(days)));
  progress.decayAppliedDate = '';
  progress.lastInteractionAt = Date.now() - days * 86400000;
  progress.lastWelcomeAt = 0;
  applyDecayIfNeeded(progress, today);
  save(progress);
  const afterStage = intimacyStage(progress.points, progress.bestFriendLocked);
  const outcome = {
    ok: true,
    days,
    locked: progress.bestFriendLocked,
    pointsLost: Math.max(0, beforePoints - progress.points),
    beforeStage,
    afterStage,
    points: progress.points,
    peakPoints: progress.peakPoints,
  };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('companion-award', { detail: outcome }));
  }
  return outcome;
}
