// 静态模块不再挂 ?v= 缓存参数：统一用 dev-server.py 发 no-store，改完刷新即生效。
import { deviceConfig, normalizeAgeGroup } from './config.js';
import { flowerShell, icon } from './illustrations.js';
import { createVoiceInput } from './voice-input.js';
import { createVoiceOutput } from './voice-output.js';
import { resolveVoiceWords, storyContext } from './voice-intents.js';
import { voiceStories } from './voice-stories.js';
import { createStoryAudio } from './voice-story-player.js';
import { createVoiceSession } from './voice-session.js';
import { createMediaSession } from './media-session.js';
import { createHardwarePress } from './hardware-press.js';
import { backDestination, childPages, childPageDestination, canNavigateWhileRestricted, resolveDeviceMode } from './navigation.js';
import { boboModes } from './bobo-carousel.js';
import { englishWords, renderEnglish } from './activity-pages.js';
import { createPlayRoom, playLabels, renderPlayRoom } from './play-room.js';
import { renderStudy } from './study-view.js';
import { renderDeviceSettings, renderFamilyContacts } from './utility-view.js';
import { formatHomeClock, formatHomeDate, renderHomeInfo } from './home-clock.js';
import { companionFace, companionHearts, companionStages, renderCompanionStory, renderChannelEntry, renderExploreHub, renderGrowth, renderSoundCollection, renderSoundCard } from './companion-view.js';
import { createCompanionMoments } from './companion-moments.js';
import { intimacyStage, readCompanion, recordListeningTick, recordConversationPair, recordBedtimeCompletion } from './companion-progress.js';
import { soundCards } from './sound-cards.js';
import { createNarrator } from './narration.js';
import { categoryArtwork } from './catalog-art.js';
import { renderCategoryIcon, renderWorldHome } from './world-home.js';
import { advancePlayback, selectTrack, stepTrack, seekPlayback } from './player-state.js';
import { createPersonalLibraryStore } from '../shared/personal-library-store.js';
import { flushListeningDiary, noteHeardRanges, noteHeardSecond } from '../shared/listening-diary.js';

import { captureChatReturn, restoreChatReturn } from './chat-return.js';
import { renderVoiceView } from './voice-view.js';
import { createCommerceStore, contentAccess, membershipStatus } from '../shared/commerce.js';
import { FREE_EPISODE_COUNT, isPreviewEpisode, isMembershipCacheFresh, MEMBERSHIP_CACHE_MS, membershipCacheKey } from '../shared/membership-rules.js';
import { readVoiceThread, markVoicePlayed, appendVoiceMessage } from '../shared/voice-thread.js';
import { readDevicePreferences } from '../shared/device-preferences.js';
import { purchaseLink, purchaseQR } from '../shared/purchase-link.js';

import { demoBindingCode, renderBoot, renderPowerOff, renderBedtime, renderBind, renderCamera, renderOverlay, renderSystemNotices, renderQuickSettingsHandle } from './system-view.js';
import { createBedtime } from './bedtime.js';
import { createSystemController } from './system-controller.js';
import { guardDate, hasReachedDailyLimit, readGuardUsage, rememberChat } from '../shared/guard-activity.js';
import { deviceScheduleKey, nextScheduleLabel, readSchedule, readScheduleRun, rememberScheduleRun, scheduleStartToday } from '../shared/listening-schedule.js';
import { markStudyDone, nextStudyItem, readStudyList, studyListKey } from '../shared/study-list.js';
import { deviceFocusKey, readFocusPlan } from '../shared/focus-plan.js';
import { clearFactoryData, readFamilySetup, setupKey } from '../shared/demo-reset.js';
import { aiIntroductionKey, deviceAgeGroupKey, deviceControlsKey, readControls } from '../shared/device-controls.js';
import { firmwareBaseVersion, firmwareLatestVersion, firmwareVersionKey } from '../shared/demo-version.js';
import { ageGroupFromBirthday } from '../shared/age-groups.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const settings = structuredClone(deviceConfig);
const readDeviceValue = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const hasSeenAIIntroduction = () => {
  try { return localStorage.getItem(aiIntroductionKey) === 'seen'; }
  catch { return false; }
};
const entry = new URLSearchParams(location.search);
const embedded = entry.get('embedded') === '1';
const initialBinding = entry.get('binding');
const targetOrigin = location.protocol === 'file:' ? '*' : location.origin;
const postReview = (message) => { if (embedded && window.parent !== window) window.parent.postMessage(message, targetOrigin); };
if (embedded && typeof ResizeObserver !== 'undefined') {
  const previewSize = new ResizeObserver(() => postReview({ type: 'device-size', height: Math.ceil($('.prototype').getBoundingClientRect().height) }));
  previewSize.observe($('.prototype'));
}
const commerce = createCommerceStore({ onChange: (next) => {
  if (canVerifyMembership()) handleCommerceChange(next);
} });
let membershipCache = readMembershipCache();
let commerceState = cachedMembershipState(membershipCache);
let wasOnlineForMembership = false;
let writingLibrary = false;
const libraryStore = createPersonalLibraryStore({
  collections: settings.worldCollections,
  onChange(next) {
    personalLibrary = next;
    // Local progress writes must not replace a slider while it is being dragged.
    if (!writingLibrary) renderScreens();
  },
});
let personalLibrary = libraryStore.getState();
const guardUsage = readGuardUsage();
const savedControls = readControls(deviceControlsKey);
const initialAgeGroup = readDeviceValue(deviceAgeGroupKey) ??
  (initialBinding === 'bound' ? ageGroupFromBirthday(readFamilySetup().profile?.birthday) : null);
const state = {
  mode: 'boot',
  device: { powered: false, booting: true, shuttingDown: false, locked: false, activated: !embedded || initialBinding === 'bound',
    signal: 4, battery: 68, charging: false, volume: 70, brightness: 100, disabled: false, disabledUntil: null,
    aiEnabled: savedControls.ai !== false, manualDisabled: savedControls.focus === true, network: true,
    autoLock: false, lastActivity: Date.now(), fading: false, usage: guardUsage, limitReached: hasReachedDailyLimit(guardUsage) },
  bind: { linked: embedded, step: embedded ? initialBinding === 'scanned' ? 'scanned' : 'qr' : 'sim', code: demoBindingCode },
  ageGroup: normalizeAgeGroup(initialAgeGroup),
  english: { index: 0, heard: false, scored: false },
  study: readStudyList(),
  activeSoundCard: null,
  soundOrigin: 'explore-tools',
  recentOrigin: 'mine',
  aiIntroSeen: hasSeenAIIntroduction(),
  chatSession: { id: null, turns: [], startedAt: 0, lastTurnAt: 0 },
  overlay: null,
  toast: null,
  voiceMessage: null,
  voiceThread: readVoiceThread().messages,
  voicePlaying: null,
  camera: { item: 'dino', phase: 'idle', enabled: savedControls.camera !== false, origin: null },
  ota: { available: false, version: readDeviceValue(firmwareVersionKey) === firmwareLatestVersion ? firmwareLatestVersion : firmwareBaseVersion, progress: 0 },
  call: { state: 'idle', caller: '', startedAt: 0 },
  family: [],
  sos: { countdown: 5, phase: 'countdown' },
  interrupted: null,
  chat: 'idle',
  chatOrigin: 'home',
  chatReturn: null,
  storyReturnPending: null,
  voiceReply: {},
  voiceAlbum: null,
  voiceTracks: [],
  paywall: null,
  pendingLock: null,
  schedule: readSchedule(deviceScheduleKey),
  focusPlan: readFocusPlan(deviceFocusKey),
  scheduleFiredOn: readScheduleRun(),
  listeningSession: null,
  fadeReason: null,
  feedback: null,
  worldIndex: 0,
  collectionOrigin: 'world',
  catalogOrigin: 'bobo-stories',
  libraryView: 'world',
  playingCollectionId: null,
  playingAlbum: null,
  playerOrigin: 'world',
  albumTracks: [],
  players: { ...Object.fromEntries(Object.entries(settings.playlists).map(([mode, tracks]) => [mode, {
    index: 0,
    elapsed: tracks[0].start,
    playing: false,
    repeatMode: 'list',
    queueOpen: false,
  }])), album: { index: 0, elapsed: 0, playing: false, repeatMode: 'list', queueOpen: false } },
};
const screenModes = { 'device-screen': () => state.mode, 'world-screen': () => state.libraryView, 'chat-screen': () => state.chat === 'playing' && state.voiceAlbum ? 'story' : 'chat' };
const cardNarrator = createNarrator(() => state.device.volume);
const companion = createCompanionMoments({ state, render: renderScreens,
  childName: () => {
    const setup = readFamilySetup();
    return setup.bound ? setup.profile?.name : '';
  },
  hasHomeGreeting: () => play.homeGreetingPending(),
  previousStory: () => findAlbum(personalLibrary.recent[0]?.albumId)?.title,
  lastPlayedAt: () => personalLibrary.recent[0]?.playedAt,
});
window.addEventListener('companion-award', () => {
  queueMicrotask(renderScreens);
});
const modeLabels = { ...playLabels, 'family-contacts': '家庭与好友', 'settings-list': '设置', 'explore-tools': '爱探索', 'bobo-growth': '和啵啵的关系', 'companion-story': '小星星的回信', 'sound-collection': '声音收集', 'sound-card': '声音卡', english: '学英语', games: '陪你玩', study: '陪你学', boot: '正在开机', bind: '设备绑定', lock: '锁屏', camera: '看一看', home: '首页', world: '听故事', albums: '分类听单', catalog: '找故事', settings: '设置', family: '家庭通讯录', mine: '我的', recent: '最近收听', subscriptions: '我的收藏', album: '专辑播放', story: '音频播放', chat: 'AI问问', ...Object.fromEntries(boboModes.map(({ mode, title }) => [mode, title])) };
const play = createPlayRoom({ state, render: renderScreens, navigate: selectMode, companionBusy: () => companion.active || companion.welcome });
const screenPositions = new Map();
let activeHold;
let suppressCatalogClick = false;
let queueDrag;
let edgeSwipe;
let childSwipe;
let feedbackTimer;
let mediaScenario = 'normal';
let paywallTimer;
let voiceInboxTimer;
let storyReturnTimer;
let system;

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const formatClock = formatHomeClock;
const voiceClockFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
const latestParentVoiceClock = () => {
  const latest = state.voiceThread.filter((message) => message.from === 'parent').slice(-1)[0];
  return latest ? voiceClockFormat.format(latest.at) : '';
};
const membershipDateFormatter = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai' });
const formatMembershipDate = (value) => Number.isFinite(value) ? membershipDateFormatter.format(value).replaceAll('/', '-') : '—';
const tracksFor = (mode) => mode === 'album' ? state.albumTracks : mode === 'story' && state.voiceTracks.length ? state.voiceTracks : settings.playlists[mode];
const currentTrack = (mode) => tracksFor(mode)[state.players[mode].index];
const currentCollection = () => settings.worldCollections[state.worldIndex];
const announce = (message) => { $('#interaction-status').textContent = message; };
const storyAudio = createStoryAudio(id => {
  const player = state.players[state.mode];
  if (!player || currentTrack(state.mode)?.id !== id) return;
  player.playing = false;
  player.mediaStatus = 'error';
  if (state.listeningSession) bedtime.cancel();
  renderScreens();
}, id => {
  if (state.listeningSession?.episodeId === id) bedtime.end(true);
}, (id, duration, ranges, position) => {
  const album = settings.worldCollections.flatMap(group => group.albums).find(item => item.episodes.some(track => track.id === id));
  if (album) noteHeardRanges(album.id, id, duration, ranges, position);
});
const fallbackStoryId = 'science-why-episode-01';
storyAudio.prepare(fallbackStoryId).catch(() => {});
const preparedTracks = album => album.episodes.map(episode => ({
  ...episode, cover: album.cover, duration: voiceStories[episode.id]?.duration ?? episode.duration ?? settings.albumPlaybackDemoSeconds,
}));
function syncStoryAudio() {
  const mode = ['album', 'story'].find(key => state.players[key].playing);
  const player = mode && state.players[mode];
  storyAudio.sync(mode && currentTrack(mode), player, state.device.volume, !state.listeningSession);
}
const pausePlayers = ({ keepBedtime = false } = {}) => {
  if (state.listeningSession) {
    if (keepBedtime) bedtime.suspendGreeting();
    else bedtime.cancel();
  }
  if (state.players.album.playing) recordPlayback();
  if (state.players.story.playing && state.voiceAlbum) recordPlayback('story');
  Object.values(state.players).forEach((player) => {
    player.playing = false;
    // Canceled loads need an explicit recovery action when their screen is revisited.
    if (player.mediaStatus === 'loading') player.mediaStatus = 'interrupted';
  });
  syncStoryAudio();
  Object.values(mediaSessions).forEach((session) => session.cancel());
};
const closeQueues = () => Object.values(state.players).forEach((player) => { player.queueOpen = false; });
const findAlbum = (id) => settings.worldCollections.flatMap((collection) => collection.albums).find((album) => album.id === id);
const playerAlbum = (mode) => mode === 'album' ? state.playingAlbum : mode === 'story' ? state.voiceAlbum : null;
const accessFor = (album) => contentAccess(album, commerceState);
const hasDeviceNetwork = () => state.device.network && navigator.onLine;
const canVerifyMembership = () => state.device.activated && state.device.powered && hasDeviceNetwork();

function readMembershipCache() {
  try {
    const value = JSON.parse(localStorage.getItem(membershipCacheKey));
    return Number.isFinite(value?.verifiedAt) ? value : null;
  } catch { return null; }
}
function cachedMembershipState(cache) {
  // Earlier snapshots only had a verification time and a flag. Their grant lasts at most the cache window.
  const expiresAt = Number.isFinite(cache?.expiresAt) ? cache.expiresAt
    : cache?.active === true ? cache.verifiedAt + MEMBERSHIP_CACHE_MS : null;
  const active = cache?.active === true && expiresAt > Date.now();
  return { vipActive: active, vipStatus: active ? 'active' : Number.isFinite(expiresAt) ? 'expired' : 'none', vipExpiresAt: expiresAt };
}
function rememberMembershipCheck(snapshot) {
  if (!canVerifyMembership()) return;
  const { active, expiresAt } = membershipStatus(snapshot);
  membershipCache = { verifiedAt: Date.now(), active, expiresAt };
  try {
    localStorage.setItem(membershipCacheKey, JSON.stringify(membershipCache));
  } catch { /* 预览环境可能禁用存储 */ }
}
function refreshDeviceMembership(force = false) {
  if (!canVerifyMembership()) {
    if (commerceState.vipActive && !membershipStatus(commerceState).active) {
      handleCommerceChange({ ...commerceState, vipActive: false, vipStatus: 'expired' });
    }
    return;
  }
  const latest = commerce.getState();
  if (JSON.stringify(latest) !== JSON.stringify(commerceState)) handleCommerceChange(latest);
  if (force || !membershipCache || Date.now() - membershipCache.verifiedAt > 5 * 60 * 1000) rememberMembershipCheck(commerceState);
  if (force) scheduleUnlockedContinuation();
}
// 已缓存内容 = 听过的 + 收藏过的专辑；离线时只放行这些。
const cachedAlbumIds = () => new Set([...personalLibrary.recent.map((item) => item.albumId), ...personalLibrary.subscriptions]);

// 起播前的拦截原因；null 表示可以播。付费专辑的前 2 集算免费试听。
function playbackBlock(album, episodeIndex = 0) {
  const access = accessFor(album);
  const preview = !access.allowed && access.kind === 'vip' && isPreviewEpisode(episodeIndex);
  if (!access.allowed && !preview) return 'vip';
  if (!hasDeviceNetwork() && access.kind === 'vip' && !preview) {
    if (!cachedAlbumIds().has(album.id)) return 'offline-uncached';
    if (membershipCache?.active !== true || !isMembershipCacheFresh(membershipCache)) return 'offline-stale';
  }
  return null;
}
const canPlayEpisode = (album, episodeIndex = 0) => playbackBlock(album, episodeIndex) === null;
const canPlay = (album) => canPlayEpisode(album, 0);
const episodeAccessTag = (album, index) => {
  const access = accessFor(album);
  if (access.allowed || access.kind !== 'vip') return '';
  return isPreviewEpisode(index) ? '<span class="episode-access is-preview">试听</span>' : '<span class="episode-access">VIP</span>';
};
const previewLabel = (album, episodeIndex = 0) => {
  const access = accessFor(album);
  return !access.allowed && access.kind === 'vip' && isPreviewEpisode(episodeIndex);
};

const offlineCopy = {
  'offline-uncached': '没有网络，这段内容还没缓存，连上网再听吧',
  'offline-stale': '离线时间有点久，联网校验会员后再听吧',
};
const reminderCopy = {
  created: '已经告诉爸爸妈妈啦',
  duplicate: '刚才已经告诉过爸爸妈妈啦',
  quiet: '太晚啦，明天再告诉爸爸妈妈吧',
  disabled: '爸爸妈妈现在不收这种提醒',
  'not-needed': '',
  invalid: '',
};
let autoResumeTimer;
let seekHold = null;

function startSeekHold() {
  const hold = seekHold;
  if (!hold) return;
  if (hold.mode === 'album') bedtime.cancel();
  hold.started = true;
  const screen = document.querySelector(`.round-screen[data-mode="${hold.mode}"]`);
  hold.el = document.createElement('span');
  hold.el.className = 'seek-hud';
  screen?.querySelector('.player-surface')?.append(hold.el);
  const step = () => {
    if (!seekHold?.started || seekHold !== hold) return;
    const player = state.players[hold.mode];
    const track = currentTrack(hold.mode);
    player.elapsed = Math.max(0, Math.min(track.duration, player.elapsed + hold.direction * 3));
    updatePlayerProgress();
    if (hold.el) hold.el.textContent = `${hold.direction > 0 ? '快进' : '快退'} ${formatTime(player.elapsed)}`;
    hold.interval = setTimeout(step, 200);
  };
  step();
}

function endSeekHold(pointerId) {
  const hold = seekHold;
  if (!hold || (pointerId !== undefined && hold.id !== pointerId)) return;
  clearTimeout(hold.timer);
  clearTimeout(hold.interval);
  hold.el?.remove();
  seekHold = null;
  if (!hold.started) return;
  recordPlayback(hold.mode);
  announce(`已${hold.direction > 0 ? '快进' : '快退'}到 ${formatTime(state.players[hold.mode].elapsed)}`);
}

// 返回 true 表示这次起播已被拦下，调用方不要再走播放流程。
function blockedPlayback(album, { intent = null, source = '设备点播', screenId = 'device-screen', episodeIndex = 0 } = {}) {
  const block = playbackBlock(album, episodeIndex);
  if (!block) return false;
  if (block !== 'vip') {
    pausePlayers();
    system.toast(offlineCopy[block] || '这段内容暂时听不了');
    announce(offlineCopy[block] || '这段内容暂时听不了');
    return true;
  }
  // 孩子点到了收费集：既弹二维码，也把「想听」推给家长。
  openPaywall(album, { intent, source, screenId, notifyParent: true, episodeLimited: Number(episodeIndex) >= FREE_EPISODE_COUNT });
  return true;
}
const accessBadge = (item) => accessFor(findAlbum(item.id) || item).kind === 'vip' ? '<span class="content-access content-access-vip">VIP</span>' : '';

let lastDeviceStatus = '';
let reportedLocation = null;
function publishDeviceStatus(force = false, refreshLocation = false) {
  if (!embedded) return;
  const { mode, device } = state;
  const online = device.powered && device.network;
  if (!online || !device.activated) reportedLocation = null;
  else if (!reportedLocation || refreshLocation) {
    // A fixed demo place lets the phone show the last report without requesting GPS access.
    reportedLocation = { name: '阳光幼儿园', updatedAt: Date.now() };
  }
  const player = state.players[mode];
  const album = playerAlbum(mode);
  const playback = player && album && player.mediaStatus === 'ready'
    ? { title: album.title, chapter: currentTrack(mode)?.title, playing: player.playing, elapsed: Math.floor(player.elapsed) } : null;
  const status = {
    online, network: device.network, powered: device.powered, battery: device.battery, playback, activated: device.activated,
    disabled: device.disabled, aiEnabled: device.aiEnabled, cameraEnabled: state.camera.enabled, ageGroup: normalizeAgeGroup(state.ageGroup), volume: device.volume, brightness: device.brightness,
    bindingStep: device.activated ? 'bound' : mode === 'bind' ? state.bind.step : 'waiting',
    dailyLimit: device.usage.dailyLimit, usedTodayMinutes: Math.floor(device.usage.usedSeconds / 60), limitReached: device.limitReached,
    ...(reportedLocation && { location: reportedLocation }),
  };
  const signature = JSON.stringify(status);
  if (!force && signature === lastDeviceStatus) return;
  lastDeviceStatus = signature;
  postReview({ type: 'device-status', ...status, ...(online ? { lastSync: Date.now() } : {}) });
}

function handleCommerceChange(next) {
  const wasActive = commerceState.vipActive;
  const previousExpiry = commerceState.vipExpiresAt;
  commerceState = next;
  if (wasActive !== next.vipActive || next.vipExpiresAt !== previousExpiry) {
    rememberMembershipCheck(next);
  }
  if (membershipStatus(next).active) {
    state.pendingLock = null;
  }
  const wall = state.paywall;
  if (wall && next.vipActive && (!wasActive || (!wall.albumId && next.vipExpiresAt > previousExpiry))) {
    wall.phase = wall.albumId ? 'unlocked' : 'benefits';
    wall.episodeLimited = false;
    state.pendingLock = null;
    const continuation = wall.intent ? (startsPaused(wall.intent) ? 'paused' : 'playing') : null;
    speakPaywall(continuation === 'playing' ? '爸爸妈妈已经开通啦！马上接着播。' : `会员权益已更新，有效期至 ${formatMembershipDate(next.vipExpiresAt)}。`);
    postReview({ type: 'device-membership', phase: wall.phase, continuation, expiresAt: next.vipExpiresAt });
    scheduleUnlockedContinuation();
  } else if (wasActive && !next.vipActive) {
    if (wall) {
      if (!['benefits', 'renewing'].includes(wall.phase)) wall.phase = 'asking';
      wall.reminderStatus = null;
      speakPaywall(wall.albumId ? '这个故事需要会员。请爸爸妈妈来扫码，一起了解一下吧。' : '会员已到期，请爸爸妈妈来续费吧。');
    }
    // 到期不打断正在播的这一集：只记账，等这集播完再锁。
    const mode = state.mode;
    const player = state.players[mode];
    const album = playerAlbum(mode);
    if (album && playbackBlock(album, player.index) === 'vip' && (player.playing || player.mediaStatus === 'loading')) {
      state.pendingLock = { mode, albumId: album.id, episodeId: currentTrack(mode)?.id || null };
      if (player.playing) announce('会员已到期，这一集听完后需要家长续费');
    }
  }
  renderScreens();
}

function speakPaywall(text) {
  if (!state.paywall) return;
  clearTimeout(paywallTimer);
  const wall = state.paywall;
  Object.assign(wall, { ttsText: text, speaking: true });
  announce(text);
  paywallTimer = setTimeout(() => {
    if (state.paywall !== wall) return;
    wall.speaking = false;
    renderScreens();
  }, settings.voice.ttsMs);
}

function dismissPaywall({ render = true } = {}) {
  clearTimeout(paywallTimer);
  clearTimeout(autoResumeTimer);
  state.paywall = null;
  if (render) renderScreens();
}

function scheduleUnlockedContinuation() {
  const wall = state.paywall;
  if (wall?.phase !== 'unlocked' || !wall.intent) return;
  // Preserve the selected episode through a disconnect during the unlock animation.
  clearTimeout(autoResumeTimer);
  autoResumeTimer = setTimeout(() => {
    if (state.paywall === wall) continueUnlocked();
  }, 900);
}

function backFromPaywall() {
  if (state.paywall?.phase !== 'renewing') return dismissPaywall();
  clearTimeout(paywallTimer);
  Object.assign(state.paywall, { phase: 'benefits', ttsText: '', speaking: false });
  renderScreens();
  postReview({ type: 'device-membership', phase: 'benefits', expiresAt: commerceState.vipExpiresAt });
}

function renewMembership() {
  if (state.paywall?.phase !== 'benefits') return;
  state.paywall.phase = 'renewing';
  speakPaywall('请爸爸妈妈来扫码续费，完成后会员有效期会自动更新。');
  renderScreens();
  postReview({ type: 'device-membership', phase: 'renewing', expiresAt: commerceState.vipExpiresAt });
}

const isPaywallRenewal = (wall, membership = membershipStatus(commerceState)) =>
  wall?.phase === 'renewing' || (wall?.phase === 'asking' && membership.status === 'expired');

function openPaywall(album = null, { intent = null, source = '设备点播', screenId = 'device-screen', notifyParent = false, episodeLimited = false } = {}) {
  voice.cancelSelection();
  pausePlayers();
  clearHold();
  const url = purchaseLink(location.href, album?.id);
  const membership = membershipStatus(commerceState);
  const phase = membership.active ? (album ? 'unlocked' : 'benefits') : 'asking';
  const requested = album && notifyParent ? commerce.request(album, { origin: 'device', source }) : null;
  const reminderStatus = requested?.status || null;
  state.paywall = { albumId: album?.id || null, intent, screenId, phase, url, qr: purchaseQR(url), ttsText: '', reminderStatus, episodeLimited };
  const renewal = isPaywallRenewal(state.paywall, membership);
  if (phase === 'benefits') announce(`VIP在期，有效期至 ${formatMembershipDate(membership.expiresAt)}`);
  else speakPaywall(phase === 'unlocked' ? '会员已经开通啦，快去发现更多好故事吧！' : album
    ? `这个故事需要会员。请爸爸妈妈来扫码，${renewal ? '续费' : '开通'}后就能听啦。${reminderCopy[reminderStatus] ? `${reminderCopy[reminderStatus]}。` : ''}`
    : renewal ? '会员已经到期，请爸爸妈妈来扫码续费。' : '想听更多好故事吗？请爸爸妈妈来扫码，一起了解会员吧。');
  renderScreens();
  const type = phase !== 'asking' || (renewal && !album) ? 'device-membership' : 'device-paywall';
  postReview({ type, phase: renewal ? 'renewing' : phase, expiresAt: membership.expiresAt, albumId: album?.id || 'membership', title: album?.title || '儿童会员', source });
}

const startsPaused = (intent) => intent?.options?.autoplay === false || intent?.autoplay === false;

function renderPaywall() {
  const wall = state.paywall;
  const membership = membershipStatus(commerceState);
  const expiry = formatMembershipDate(membership.expiresAt);
  if (wall.phase === 'benefits') return `<section class="device-paywall member-benefits" role="dialog" aria-modal="true" aria-label="会员权益">
    <h3 class="device-title page-title">会员权益</h3>
    <div class="device-member-card"><span>${membership.active ? '会员有效期至' : '会员已于以下日期到期'}</span><time datetime="${expiry}">${expiry}</time><small>喜马拉雅儿童 VIP</small></div>
    <button class="paywall-primary" data-action="renew-membership" type="button">续费VIP</button>
  </section>`;
  const unlocked = wall.phase === 'unlocked';
  const renewing = isPaywallRenewal(wall, membership);
  const title = unlocked ? '这个故事可以听' : wall.episodeLimited ? '免费试听结束' : '请爸爸妈妈来扫码';
  const note = unlocked ? '' : wall.episodeLimited
    ? '<p class="paywall-note">前 2 集可以免费听，后面需要会员</p>'
    : reminderCopy[wall.reminderStatus] ? `<p class="paywall-note">${reminderCopy[wall.reminderStatus]}</p>` : renewing ? '<p class="paywall-note">扫码续费 VIP</p>' : '';
  return `<section class="device-paywall${unlocked ? ' is-unlocked' : renewing ? ' is-renewing' : ' is-asking'}" role="dialog" aria-modal="true" aria-label="${unlocked ? '内容已解锁' : renewing ? '请家长扫码续费会员' : '请家长扫码开通会员'}">
    <h3 class="device-title page-title">${title}</h3>
    ${unlocked ? '<span class="paywall-check" aria-hidden="true">✓</span>' : `<div class="paywall-qr">${wall.qr}</div>`}
    ${note}
    ${unlocked ? `<button class="paywall-primary" data-action="continue-unlocked" type="button">${startsPaused(wall.intent) ? '打开播放器' : '若未自动播放，点这里继续'}</button>` : ''}
  </section>`;
}

function continueUnlocked() {
  const intent = state.paywall?.intent;
  const album = findAlbum(state.paywall?.albumId);
  if (!canVerifyMembership() || !membershipStatus(commerceState).active || (album && !canPlay(album))) return;
  dismissPaywall({ render: false });
  if (intent?.kind === 'album') startAlbum(intent.options);
  else if (intent?.kind === 'voice' && album) chooseVoiceAlbum(album);
  else if (intent?.kind === 'player') loadAudio(intent.mode, { autoplay: intent.autoplay !== false });
  else selectMode('world');
}
function updateLibrary(operation) {
  writingLibrary = true;
  try { personalLibrary = operation(libraryStore); }
  finally { writingLibrary = false; }
}
function recordPlayback(mode = 'album') {
  const album = mode === 'album' ? state.playingAlbum : state.voiceAlbum;
  const track = currentTrack(mode);
  if (!album || !track) return;
  const player = state.players[mode];
  const previous = personalLibrary.recent.find((entry) => entry.albumId === album.id && entry.episodeId === track.id);
  if (!player.playing && !previous && !player.resumeAfterLoad && !player.elapsed) return;
  updateLibrary((store) => store.rememberPlayback({
    albumId: album.id, episodeId: track.id, elapsed: player.elapsed, playedAt: player.playing ? Date.now() : previous?.playedAt,
  }));
}

const mediaSessions = Object.fromEntries(Object.keys(state.players).map((mode) => [mode, createMediaSession({
  ...settings.media,
  onChange(status) {
    const player = state.players[mode];
    player.mediaStatus = status;
    if (mode === 'album' && state.listeningSession && ['error', 'offline'].includes(status)) bedtime.cancel();
    const album = playerAlbum(mode);
    if (status === 'ready' && album && blockedPlayback(album, { episodeIndex: player.index, intent: { kind: 'player', mode, autoplay: player.resumeAfterLoad }, source: '继续收听' })) {
      player.playing = false;
      return;
    }
    player.playing = status === 'ready' && player.resumeAfterLoad;
    if (status === 'ready') {
      if (mode === 'album' && state.playerOrigin === 'study' && album && player.playing) {
        state.study = markStudyDone(album.id);
      }
      recordPlayback(mode);
    }
    renderScreens();
    announce({ loading: '音频加载中', ready: '音频已就绪', error: '加载失败，请重试', offline: '没有网络，请检查网络后重试' }[status]);
  },
})]));

function loadAudio(mode, { retry = false, autoplay = true } = {}) {
  const album = playerAlbum(mode);
  if (album && blockedPlayback(album, { episodeIndex: state.players[mode].index, intent: { kind: 'player', mode, autoplay }, source: '继续收听' })) return;
  const player = state.players[mode];
  player.resumeAfterLoad = autoplay;
  player.playing = false;
  const scenario = retry && mediaScenario === 'failure' ? 'normal' : mediaScenario;
  const sourceAvailable = hasDeviceNetwork() || storyAudio.isCached(currentTrack(mode)?.id) || Boolean(album && cachedAlbumIds().has(album.id));
  mediaSessions[mode].load({ scenario, online: sourceAvailable });
}

function renderPlayerSurface(mode) {
  return `<div class="player-surface">${renderPlayer(mode)}</div>`;
}

function showFeedback(mode, message, { favorite = false } = {}) {
  clearTimeout(feedbackTimer);
  state.feedback = { mode, message, favorite };
  feedbackTimer = setTimeout(() => { state.feedback = null; renderScreens(); }, 1400);
  announce(message);
}

function clearFeedback() {
  clearTimeout(feedbackTimer);
  state.feedback = null;
}

function goBack(mode = state.mode) {
  if (companion.dismiss() || system?.back()) return;
  cancelStoryReturn();
  if (state.paywall) return backFromPaywall();
  if (mode === 'chat' && state.chat === 'announcing') return voice.cancelSelection();
  const destination = backDestination({ mode, queueOpen: state.players[mode]?.queueOpen, playerOrigin: state.playerOrigin, collectionOrigin: state.collectionOrigin, catalogOrigin: state.catalogOrigin, recentOrigin: state.recentOrigin, chatOrigin: state.chatOrigin, soundOrigin: state.soundOrigin });
  if (destination === 'close-queue') {
    state.players[mode].queueOpen = false;
    renderScreens();
    return announce('已返回播放页');
  }
  if (mode === 'story' && state.chat === 'playing' && state.voiceReply.results?.length) {
    pausePlayers();
    state.mode = 'chat';
    syncModeControls();
    return voice.browseResults();
  }
  if (mode === 'chat' || mode === 'story') return returnFromChat();
  if (mode === 'album') return backToLibrary();
  selectMode(destination);
}

const voiceOutput = createVoiceOutput(() => state.device.volume, () => {
  for (const wave of $$('.voice-speaking .voice-wave')) wave.animate?.([{ scale: '1 1.3' }, { scale: '1 1' }], 220);
});
let voiceDemoTimer;
let voiceLive = false;
const micInput = createVoiceInput({
  onSpeech() { if (state.storyReturnPending) cancelStoryReturn(); },
  onWords(words) { voiceLive = true; submitVoiceWords(words); },
  onFailure(outcome) { releaseVoice({ outcome, typingAvailable: outcome === 'offline' && hasDeviceNetwork() }); },
  onLevel(level) { for (const wave of $$('.voice-recording .voice-wave')) wave.style.setProperty('--level', level.toFixed(2)); },
  onUnavailable() {
    if (state.chat !== 'recording') return;
    state.voiceReply.unavailable = true;
    renderScreens();
    announce('当前无法使用语音识别，可以输入一句话体验');
  },
});
function clearVoiceInput() {
  clearTimeout(voiceDemoTimer);
  micInput.cancel();
}
function cachedStory() {
  const context = storyContext(state.chatReturn);
  if (context && storyAudio.isCached(context.track.id)) return { albumId: context.album.id, episodeId: context.track.id, resume: true };
  const recent = personalLibrary.recent.find(item => storyAudio.isCached(item.episodeId));
  if (recent) return { albumId: recent.albumId, episodeId: recent.episodeId };
  if (storyAudio.isCached(fallbackStoryId)) return { albumId: 'science-why', episodeId: fallbackStoryId };
}
const voice = createVoiceSession({
  speak: (text, done) => voiceOutput.speak(text, done),
  stopSpeech: () => voiceOutput.stop(),
  ...settings.voice,
  onChange(status, payload) {
    state.chat = status;
    state.voiceReply = payload;
    if (status === 'recording' && state.storyReturnPending) payload.awaitingResume = true;
    if (status === 'recording' && state.chatSession.recommendation) payload.recommendedAlbum = findAlbum(state.chatSession.recommendation);
    if (status !== 'recording') clearVoiceInput();
    if (status === 'thinking') voiceOutput.cue();
    if (status === 'results' && payload.results?.length === 1 && !payload.autoSelected) {
      payload.autoSelected = true;
      const match = findAlbum(payload.results[0].id);
      if (match) { chooseVoiceAlbum(match); return; }
    }
    if (['offline', 'timeout', 'no-speech'].includes(status)) {
      const weak = status !== 'no-speech';
      if (!weak) state.chatSession.misses = (state.chatSession.misses || 0) + 1;
      const twice = state.chatSession.misses >= 2;
      payload.retryStory = !weak && twice;
      payload.cached = cachedStory();
      const words = weak ? '信号有点弱，啵啵还在这里。我们可以先听下载好的故事。' : twice ? '还是有点听不清，咱们先听故事好吗？' : '我没听清楚，可以再说一遍吗？';
      voiceOutput.speak(words, undefined, weak ? 'offline' : twice ? 'miss-again' : 'miss');
    }
    if (status === 'speaking') {
      state.chatSession.misses = 0;
      if (payload.recommendation) state.chatSession.recommendation = payload.recommendation.id;
    }
    if (status === 'speaking' && state.device.activated && payload.query && payload.answer) {
      rememberChat({
        id: globalThis.crypto?.randomUUID?.() || `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        question: payload.query, answer: payload.answer, askedAt: payload.askedAt ?? Date.now(),
      });
    }
    if (status === 'answered') {
      if (state.device.activated && !payload.stopped && payload.query && payload.answer && !payload.command) {
        if (state.chatSession.pendingQuestion) {
          recordConversationPair(state.chatSession.pendingQuestion);
          state.chatSession.pendingQuestion = null;
        } else state.chatSession.pendingQuestion = payload.query;
      }
      state.chatSession.turns.push({ q: payload.query, a: payload.answer });
      state.chatSession.turns = state.chatSession.turns.slice(-5);
      state.chatSession.lastTurnAt = Date.now();
      if (!payload.stopped && payload.command?.kind === 'bedtime') return system.startBedtime();
      if (!payload.stopped && ['replay', 'resume'].includes(payload.command?.kind) && state.chatReturn?.player) {
        if (payload.command.kind === 'replay') {
          state.chatReturn.currentMs = Math.round(payload.command.start * 1000);
          state.chatReturn.player.elapsed = Math.floor(payload.command.start);
        }
        return restoreStory();
      }
      if (!payload.stopped && payload.demoId === 'story-qa' && state.chatReturn?.player) {
        const snapshot = state.chatReturn;
        state.storyReturnPending = snapshot;
        if (voiceLive) queueMicrotask(() => {
          if (state.mode === 'chat' && state.chat === 'answered' && state.chatReturn === snapshot && !system.unavailable()) startTalking(undefined, { input: 'live', awaitingResume: true });
        });
        storyReturnTimer = setTimeout(() => {
          if (state.mode === 'chat' && state.chatReturn === snapshot && !system.unavailable()) restoreStory();
        }, 5000);
      } else if (!payload.stopped && !payload.command && voiceLive && state.mode === 'chat') {
        queueMicrotask(() => { if (state.mode === 'chat' && state.chat === 'answered' && !state.overlay && !system.unavailable()) startTalking(undefined, { input: 'live' }); });
      }
    }
    if (status === 'speaking' && payload.command?.kind === 'play') {
      const { mode, action, role } = payload.command;
      selectMode(mode);
      if (action && state.mode === mode) play.action(action, { role });
      return;
    }
    if (status === 'speaking' && payload.command?.kind === 'camera') return system.openCamera();
    if (status === 'speaking' && payload.command?.kind === 'call') return system.startCall(payload.command.caller, true);
    if (status === 'answered' && !payload.stopped && payload.command?.kind === 'seek' && state.chatReturn?.player) {
      const snapshot = state.chatReturn;
      const tracks = snapshot.mode === 'album' ? snapshot.albumTracks : snapshot.voiceTracks;
      snapshot.player = seekPlayback(snapshot.player, payload.command.delta, tracks[snapshot.player.index].duration);
      snapshot.currentMs = snapshot.player.elapsed * 1000;
      returnFromChat();
      recordPlayback(state.mode);
      return announce(`已${payload.command.delta > 0 ? '快进' : '快退'}15秒，当前${formatTime(state.players[state.mode].elapsed)}`);
    }
    if (!state.device.booting) renderScreens();
    announce(payload.stopped ? '已停止播报' : settings.chatLabels[status]?.join('，') || ({ results: '请选择要听的专辑', announcing: payload.ttsText, answered: '回答完啦', playing: '开始播放' })[status] || 'AI问问已就绪');
  },
  onAudio(payload) {
    const album = findAlbum(payload.albumId);
    if (!album) return;
    if (blockedPlayback(album, { intent: { kind: 'voice', albumId: album.id }, source: '语音找内容' })) {
      voice.browseResults();
      return;
    }
    pausePlayers();
    state.mode = 'story';
    state.voiceAlbum = album;
    state.voiceTracks = preparedTracks(album);
    Object.assign(state.players.story, { index: 0, elapsed: 0, playing: false, queueOpen: false });
    syncModeControls();
    loadAudio('story');
    postReview({ type: 'device-playing', albumId: album.id, title: album.title });
  },
});

function renderHome(locked = false) {
  const progress = readCompanion();
  const stage = intimacyStage(progress.points);
  const greeting = companion.welcome ? '<span class="bond-welcome" role="status">♫ 好想你呀</span>' : '';
  if (locked) return `<section class="home-carousel-page home-lock" aria-label="锁屏">
    <img class="home-wallpaper" src="./assets/bobo-home-wallpaper.png" alt="" draggable="false" aria-hidden="true">
    ${renderHomeInfo(state.device)}${greeting}
    <p class="home-unlock-hint${state.device.lockView === 'wake-hint' ? ' wake-hint' : ''}">${state.device.lockView === 'wake-hint' ? '再按一下跟我聊' : '短按侧面电源键解锁'}</p>
  </section>`;
  const freshCard = progress.moments.some(moment => moment.card);
  return `<section class="home-carousel-page home-ip weather-${play.homeTag()}" aria-label="啵啵主页">
    <button class="home-ip-art" type="button" data-mode="chat" aria-label="和啵啵聊聊">${play.homeFace() || companionFace(stage)}</button>
    <button class="bond-entry${freshCard ? ' has-new' : ''}" data-mode="bobo-growth" aria-label="查看亲密度，${companionStages[stage - 1]}">${companionHearts(progress.points)}<span aria-hidden="true">›</span></button>
    ${greeting}${play.homeHint()}
  </section>`;
}

function worldListeningEntry() {
  const saved = personalLibrary.recent.find((entry) => {
    const album = findAlbum(entry.albumId);
    return album && canPlay(album);
  });
  const album = saved ? findAlbum(saved.albumId) : findAlbum('science-why');
  return { album, resume: Boolean(saved) };
}

function renderWorld(id) {
  return renderWorldHome({ id, listening: worldListeningEntry(), icon, escapeHTML });
}

function renderChildPagination(mode) {
  return `<nav class="home-pagination child-page-pagination" aria-label="设备页面分页">${childPages.map((page) => `<button type="button" data-child-page="${page}" aria-label="${modeLabels[page]}" aria-current="${page === mode ? 'page' : 'false'}"></button>`).join('')}</nav>`;
}

function renderMine() {
  const membership = membershipStatus(commerceState);
  const expiry = membership.active ? formatMembershipDate(membership.expiresAt) : null;
  const entries = [
    { label: membership.status === 'expired' ? '续费VIP' : '立即开通VIP', symbol: 'star', action: 'world-membership', expiry },
    { label: '最近收听', symbol: 'history', mode: 'recent' },
    { label: '我的收藏', symbol: 'star', mode: 'subscriptions' },
  ];
  return `<section class="mine-view" aria-label="我的">
    <header class="utility-header">
      <button class="utility-back" type="button" data-action="device-back" aria-label="返回设置">${icon('back')}</button>
      <h3 class="device-title">我的</h3>
    </header>
    <div class="mine-scroll queue-scroll" role="region" aria-label="我的功能列表"><ul class="mine-items">${entries.map((entry) => `<li><button class="mine-row" type="button" ${entry.action ? `data-action="${entry.action}"` : `data-mode="${entry.mode}"`} aria-label="${entry.expiry ? `会员到期日 ${entry.expiry}` : entry.label}"><span class="mine-icon" aria-hidden="true">${icon(entry.symbol)}</span><span>${entry.expiry ? `<time datetime="${entry.expiry}">${entry.expiry}</time> 到期` : entry.label}</span></button></li>`).join('')}</ul></div>
  </section>`;
}

function renderCatalog(screenId, origin = 'catalog') {
  return `<section class="mine-view catalog-view" aria-label="找故事">
    <header class="utility-header"><button class="utility-back" type="button" data-action="device-back" aria-label="返回找故事">${icon('back')}</button><h3 class="device-title">找故事</h3></header>
    <div class="catalog-list mine-scroll queue-scroll" role="region" aria-label="故事分类列表">
    <ul class="mine-items">${personalLibrary.recent.length ? `<li><button class="mine-row catalog-row" type="button" data-mode="recent"><span class="catalog-row-art" aria-hidden="true">${icon('history')}</span><span class="catalog-row-label">最近收听</span></button></li>` : ''}${settings.worldCollections.map((collection) => `<li><button class="mine-row catalog-row" type="button" data-collection-id="${collection.id}" data-collection-origin="${origin}" aria-label="${escapeHTML(collection.title)}"><span class="catalog-row-art" aria-hidden="true">${renderCategoryIcon(collection, `${screenId}-more`, categoryArtwork)}</span><span class="catalog-row-label">${escapeHTML(collection.title)}</span></button></li>`).join('')}</ul></div>
  </section>`;
}

function renderChildrenLibrary(mode) {
  const isRecent = mode === 'recent';
  const isPersonal = ['recent', 'subscriptions'].includes(mode);
  const entries = mode === 'albums' ? currentCollection().albums.map((album) => ({ albumId: album.id }))
    : isRecent ? personalLibrary.recent : personalLibrary.subscriptions.map((albumId) => ({ albumId }));
  const albums = entries.map((entry) => findAlbum(entry.albumId)).filter(Boolean);
  const title = isPersonal ? modeLabels[mode] : currentCollection().title;
  return `<h3 class="queue-title device-title page-title">${escapeHTML(title)}</h3>
    ${albums.length ? `<div class="personal-scroll queue-scroll" role="region" aria-label="${isPersonal ? modeLabels[mode] : currentCollection().title}专辑列表"><ul class="personal-items">${albums.map((album) => {
      const progress = isPersonal ? personalLibrary.recent.find((item) => item.albumId === album.id) : null;
      const episode = album.episodes.find((item) => item.id === progress?.episodeId);
      return `<li><button class="personal-album" type="button" data-action="${isPersonal ? 'play-personal' : 'play-library'}" data-album-id="${album.id}" aria-label="${episode ? '继续收听' : '播放'}${escapeHTML(album.title)}"><span class="personal-album-art"><img src="${escapeHTML(album.cover)}" alt="" draggable="false">${accessBadge(album)}</span><span class="personal-album-copy"><strong class="album-name">${escapeHTML(album.title)}</strong></span><span class="personal-play" aria-hidden="true">${icon('play')}</span></button></li>`;
    }).join('')}</ul></div>` : `<div class="personal-empty"><span aria-hidden="true">${icon(isRecent ? 'history' : 'star')}</span><h3 class="device-subtitle">${isRecent ? '还没有听过的专辑' : '还没有收藏的专辑'}</h3><button type="button" data-mode="catalog" aria-label="找故事">找故事 ${icon('arrow')}</button></div>`}
    `;
}

function selectCollection(id, origin = 'world') {
  const index = settings.worldCollections.findIndex((collection) => collection.id === id);
  if (index < 0) return;
  state.worldIndex = index;
  state.collectionOrigin = origin;
  selectMode('albums');
  announce(`${currentCollection().title}，共 ${currentCollection().albums.length} 个专辑`);
}

function startAlbum({ albumId, episodeId, resume = false, autoplay = true, origin = 'world', screenId = 'device-screen', source = '设备点播' } = {}) {
  if (system?.blocked()) return;
  const collection = settings.worldCollections.find((item) => item.albums.some((album) => album.id === albumId));
  const album = findAlbum(albumId);
  if (!album?.episodes.length) return;
  const saved = resume && episodeId == null ? personalLibrary.recent.find((item) => item.albumId === album.id) : null;
  const selected = album.episodes.findIndex(episode => episode.id === (episodeId ?? saved?.episodeId));
  if (episodeId != null && selected < 0) return;
  const index = Math.max(0, selected);
  if (blockedPlayback(album, { episodeIndex: index, intent: { kind: 'album', options: { albumId, episodeId, resume, autoplay, origin, screenId, source } }, screenId, source })) return;
  pausePlayers();
  updateLibrary((store) => store.refresh());
  const duration = voiceStories[album.episodes[index].id]?.duration ?? album.episodes[index].duration ?? settings.albumPlaybackDemoSeconds;
  state.playerOrigin = origin;
  state.playingCollectionId = collection.id;
  state.playingAlbum = album;
  // Covers do not supply audio or durations; keep the sample clock separate from real metadata.
  state.albumTracks = preparedTracks(album);
  Object.assign(state.players.album, { index, elapsed: saved && saved.elapsed < duration ? saved.elapsed : 0, playing: false });
  selectMode('album', { autoplay });
  announce(`${autoplay ? '正在播放' : '已打开'}：${currentTrack('album').title}`);
  postReview({ type: 'device-playing', albumId: album.id, title: album.title, autoplay });
  return true;
}

function backToLibrary() {
  selectMode(state.playerOrigin);
}

function renderPlayer(mode) {
  const player = state.players[mode];
  const track = currentTrack(mode);
  const album = mode === 'album' ? state.playingAlbum : state.voiceAlbum;
  const subscribed = album && personalLibrary.subscriptions.includes(album.id);
  const aiEntry = `<button class="player-ai-entry" type="button" data-mode="chat" aria-label="AI问问，打断播放并提问">${icon('mic')}<span>AI问问</span></button>`;
  const favoriteEntry = album ? `<button class="favorite-button" data-action="toggle-subscription" data-album-id="${album.id}" type="button" aria-pressed="${subscribed}" aria-label="${subscribed ? '取消收藏专辑' : '收藏专辑'}${escapeHTML(album.title)}" title="${subscribed ? '已收藏，点击取消收藏' : '收藏当前专辑'}">${icon('star')}<span>${subscribed ? '已收藏' : '收藏'}</span></button>` : '';
  const secondaryActions = `<div class="player-secondary-actions${album ? '' : ' is-solo'}">${favoriteEntry}${aiEntry}</div>`;
  const header = `<h3 class="screen-title device-title" title="${escapeHTML(track.title)}">${escapeHTML(track.title)}</h3>`;
  if (player.mediaStatus && player.mediaStatus !== 'ready') {
    const loading = player.mediaStatus === 'loading';
    const interrupted = player.mediaStatus === 'interrupted';
    return `${header}
      <div class="media-state" role="status">${loading ? '<span class="loading-spinner" aria-hidden="true"></span>' : `<span class="error-symbol" aria-hidden="true">${player.mediaStatus === 'offline' ? '⌁' : '!'}</span>`}
      <p class="device-subtitle">${loading ? '音频加载中……' : interrupted ? '已暂停加载' : player.mediaStatus === 'offline' ? '没有网络' : '加载失败'}</p>
      ${loading ? '' : `<button data-action="retry-audio" type="button">${interrupted ? '继续加载' : '重试'}</button>`}</div>`;
  }
  const previewing = album && previewLabel(album, player.index);
  return `${header}
    ${previewing ? `<p class="preview-note" role="status">免费试听第 ${player.index + 1}/${FREE_EPISODE_COUNT} 集</p>` : ''}
    <div class="progress-control">
      <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true"><path class="progress-track" d="M 5 12 H 295"/><path class="progress-track progress-current" d="M 5 12 H 295" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - player.elapsed / track.duration * 100}"/></svg>
      <input class="progress-input" type="range" min="0" max="${track.duration}" value="${player.elapsed}" step="1" aria-label="${escapeHTML(track.title)}播放进度" aria-valuetext="${formatTime(player.elapsed)} / ${formatTime(track.duration)}">
    </div>
    <div class="player-time"><span class="elapsed">${formatTime(player.elapsed)}</span> / <span class="duration">${formatTime(track.duration)}</span></div>
    <div class="player-controls">
      <button class="transport playlist-button" data-action="open-queue" type="button" aria-label="打开播放列表" aria-expanded="false">${icon('playlist')}</button>
      <button class="transport primary" data-action="toggle-play" type="button" aria-label="${player.playing ? '暂停' : '播放'}" aria-pressed="${player.playing}">${icon(player.playing ? 'pause' : 'play')}</button>
      <button class="transport next-track" data-action="next" type="button" aria-label="下一曲">${icon('next')}</button>
    </div>
    ${secondaryActions}`;
}

function renderQueue(mode) {
  const player = state.players[mode];
  const tracks = tracksFor(mode);
  const album = mode === 'album' ? state.playingAlbum : state.voiceAlbum;
  return `<div class="queue-content">
    <h3 class="queue-title device-title page-title${album ? ' queue-album-title' : ''}" title="${album ? escapeHTML(album.title) : '播放列表'}">${album ? escapeHTML(album.title) : '播放列表'}</h3>
    <div class="queue-scroll" role="region" aria-label="上下滑动浏览音频">
      <ol class="queue-items">${tracks.map((track, index) => `<li><button class="queue-track${album ? ' episode-track' : ''}" data-action="select-track" data-track-index="${index}" type="button" ${index === player.index ? 'aria-current="true"' : ''} aria-label="${escapeHTML(track.title)}${index === player.index ? '，当前音频' : ''}">${album ? `<span class="track-title">${String(track.number).padStart(2, '0')}集</span>${episodeAccessTag(album, index)}` : `<span class="track-number">${String(index + 1).padStart(3, '0')}</span><span class="track-title">${escapeHTML(track.title)}</span>`}</button></li>`).join('')}</ol>
    </div>
  </div>`;
}

function addressChild(message) {
  const setup = readFamilySetup();
  const name = state.device.activated && setup.bound && setup.profile?.name;
  return name ? `${name}，${message}` : message;
}

function renderChat() {
  return renderVoiceView({ status: state.chat, payload: state.voiceReply, artwork: settings.chatArtwork,
    labels: settings.chatLabels, examples: settings.voiceExamples, icon, escapeHTML, accessBadge, chatReturn: state.chatReturn, session: state.chatSession, aiEnabled: state.device.aiEnabled,
    ageGroup: normalizeAgeGroup(state.ageGroup), cameraEnabled: state.camera.enabled,
    examplesTitle: addressChild('按一下 A 键说话'),
    introduction: state.aiIntroSeen ? '' : addressChild(settings.aiIntroduction[normalizeAgeGroup(state.ageGroup)]) });
}

function saveScreenPositions() {
  $$('.round-screen').forEach((screen) => {
    if (!screen.dataset.positionKey) return;
    screenPositions.set(`${screen.id}:${screen.dataset.positionKey}`, {
      top: $('.queue-scroll', screen)?.scrollTop || 0,
    });
  });
}

function positionKey(mode, queueOpen) {
  if (queueOpen) return `queue-${mode}-${(mode === 'album' ? state.playingAlbum : state.voiceAlbum)?.id || ''}`;
  if (mode === 'albums') return `albums-${currentCollection().id}`;
  if (mode === 'chat') return `chat-${state.chat}`;
  return mode;
}

function renderScreens({ restartBoot = false } = {}) {
  play.sync();
  syncStoryAudio();
  companion.sync();
  if (state.mode !== 'sound-card' || system?.unavailable() || state.overlay || state.paywall || document.hidden) cardNarrator.stopSpeech();
  const membershipOnline = canVerifyMembership();
  if (membershipOnline && !wasOnlineForMembership) queueMicrotask(() => refreshDeviceMembership(true));
  wasOnlineForMembership = membershipOnline;
  saveScreenPositions();
  const activeElement = document.activeElement;
  const focusedScreen = activeElement?.closest('.round-screen')?.id;
  const focusSelector = activeElement?.matches('.progress-input') ? '.progress-input'
    : activeElement?.dataset.childPage ? `[data-child-page="${activeElement.dataset.childPage}"]`
    : activeElement?.dataset.collectionId ? `[data-collection-id="${CSS.escape(activeElement.dataset.collectionId)}"]`
    : activeElement?.dataset.contact ? `[data-contact="${CSS.escape(activeElement.dataset.contact)}"]`
    : activeElement?.dataset.action ? `[data-action="${activeElement.dataset.action}"]${activeElement.dataset.trackIndex !== undefined ? `[data-track-index="${activeElement.dataset.trackIndex}"]` : ''}${activeElement.dataset.albumId ? `[data-album-id="${activeElement.dataset.albumId}"]` : ''}`
    : activeElement?.dataset.mode ? `[data-mode="${activeElement.dataset.mode}"]` : null;
  Object.entries(screenModes).forEach(([id, getMode]) => {
    const screen = document.getElementById(id);
    const mode = state.device.booting ? 'boot' : !state.device.powered ? 'off'
      : state.mode === 'bind' ? 'bind' : state.device.locked && !state.overlay ? (state.device.lockView === 'off' ? 'sleep' : 'lock')
      : state.listeningSession?.introVisible && !state.overlay ? 'bedtime' : getMode();
    const queueOpen = state.players[mode]?.queueOpen || false;
    const key = positionKey(mode, queueOpen);
    const saved = screenPositions.get(`${id}:${key}`);
    const brightness = state.device.brightness;
    // The panel uses the reference's middle brightness as its color baseline.
    const brightnessFactor = state.overlay?.type === 'quick-settings' ? .7 + brightness * .005 : .35 + brightness * .0065;
    screen.style.filter = `brightness(${mode === 'bedtime' ? brightnessFactor * bedtime.dimFactor() : brightnessFactor})`;
    // Incoming updates must not reset playback while the device is booting.
    if (mode === 'boot' && screen.dataset.mode === 'boot' && !restartBoot) return;
    screen.dataset.mode = mode;
    screen.dataset.positionKey = key;
    screen.dataset.view = queueOpen ? 'queue' : 'screen';
    screen.dataset.mediaStatus = state.players[mode]?.mediaStatus || '';
    screen.className = `round-screen${mode === 'chat' ? ` chat-${state.chat} ${['recording', 'speaking'].includes(state.chat) ? 'chat-active' : ''}` : ''}`;
    screen.tabIndex = childPages.includes(mode) || ['world', 'chat'].includes(mode) ? 0 : -1;
    screen.innerHTML = mode === 'boot' ? renderBoot(!embedded || id === 'device-screen') : mode === 'off' ? renderPowerOff(state)
      : mode === 'sleep' ? '<div role="img" aria-label="息屏"></div>' : mode === 'bedtime' ? renderBedtime()
      : mode === 'bind' ? renderBind(state) : mode === 'lock' ? renderHome(true)
      : mode === 'camera' ? renderCamera(state) : queueOpen ? renderQueue(mode) : ['albums', 'recent', 'subscriptions'].includes(mode) ? renderChildrenLibrary(mode)
      : mode === 'catalog' ? renderCatalog(id)
      : mode === 'world' ? renderWorld(id)
      : mode === 'english' ? renderEnglish(state, { escapeHTML })
      : mode === 'bobo-stories' ? renderChannelEntry('找故事', 'stories', 'catalog')
      : mode === 'bobo-explore' ? renderChannelEntry('爱探索', 'explore', 'explore-tools')
      : mode === 'explore-tools' ? renderExploreHub()
      : mode === 'bobo-growth' ? renderGrowth(readCompanion())
      : mode === 'companion-story' ? renderCompanionStory(companion.listening)
      : mode === 'sound-collection' ? renderSoundCollection(readCompanion())
      : mode === 'sound-card' && state.activeSoundCard ? renderSoundCard(state.activeSoundCard)
      : mode === 'games' ? renderPlayRoom()
      : Object.hasOwn(playLabels, mode) ? play.view(mode)
      : mode === 'study' ? renderStudy({ schedule: state.schedule, scheduleLabel: nextScheduleLabel(state.schedule), list: state.study, albumTitle: (albumId) => findAlbum(albumId)?.title || '内容已下架' })
      : mode === 'home' ? renderHome()
      : mode === 'bobo-settings' ? renderChannelEntry('设置', 'settings', 'settings-list')
      : mode === 'bobo-family' ? renderChannelEntry('家庭与好友', 'family', 'family-contacts')
      : mode === 'settings-list' ? renderDeviceSettings()
      : mode === 'family-contacts' ? renderFamilyContacts(system.familyContacts(), { messages: state.voiceThread, clock: latestParentVoiceClock() })
      : mode === 'mine' ? renderMine()
      : mode === 'chat' ? renderChat() : renderPlayerSurface(mode);
    // 圆点表示第几屏，但从第 2 屏才开始显示：首页（含锁屏）不挂灰色圆点。
    if (isChildPage(screen) && mode !== 'home') screen.insertAdjacentHTML('beforeend', renderChildPagination(mode));
    if (state.device.powered && !state.device.locked && state.paywall?.screenId === id) screen.innerHTML = `<div class="paywall-underlay" inert aria-hidden="true">${screen.innerHTML}</div>${renderPaywall()}`;
    if (state.feedback?.mode === mode && !queueOpen) {
      screen.insertAdjacentHTML('beforeend', `<span class="screen-feedback" role="status">${escapeHTML(state.feedback.message)}</span>`);
      if (state.feedback.favorite) $('.favorite-button', screen)?.classList.add('favorite-pop');
    }
    const overlay = state.device.powered ? renderOverlay(state, { clock: formatClock() }) : '';
    if (overlay) screen.innerHTML = `<div class="overlay-underlay" inert aria-hidden="true">${screen.innerHTML}</div>${overlay}`;
    if (state.device.powered && !['sleep', 'bedtime'].includes(mode)) screen.insertAdjacentHTML('beforeend', `${!state.overlay && mode !== 'bind' && !state.device.locked ? renderQuickSettingsHandle() : ''}${renderSystemNotices(state)}`);
    if (id === 'device-screen' && companion.active) {
      screen.innerHTML = `<div class="overlay-underlay" inert aria-hidden="true">${screen.innerHTML}</div>${companion.markup()}`;
    }
    screen.classList.toggle('is-fading', state.device.fading);
    screen.dataset.fade = state.fadeReason || '';
    const scroller = $('.queue-scroll', screen);
    if (scroller) {
      const current = $('.queue-track[aria-current="true"]', scroller);
      scroller.scrollTop = saved?.top ?? (current ? Math.max(0, current.offsetTop - (scroller.clientHeight - current.offsetHeight) / 2) : 0);
    }
  });
  if (focusedScreen && focusSelector) {
    const screen = document.getElementById(focusedScreen);
    const target = state.paywall?.screenId === focusedScreen ? $('.paywall-primary', screen) : $(focusSelector, screen) || $('.queue-track[aria-current="true"], .primary, .personal-album', screen);
    (target || $('.hardware-key')).focus({ preventScroll: true });
  }
  $$('[data-action="push-to-talk"]').forEach((button) => {
    button.setAttribute('aria-pressed', String(state.chat === 'recording'));
  });
  const inGame = Object.hasOwn(playLabels, state.mode) && !state.overlay && !state.device.locked && state.device.powered;
  $('#play-key-hint').hidden = !inGame;
  for (const [selector, title] of [['.hardware-key:not(.power-key)', 'A 键 · 当前玩法'], ['.power-key', state.mode === 'play-habit' ? 'B 键 · 短按暂停或继续，收玩具时长按提前完成' : 'B 键 · 当前玩法，长按开关机']]) {
    const key = $(selector);
    key.dataset.defaultTitle ||= key.title;
    key.dataset.defaultLabel ||= key.getAttribute('aria-label');
    key.title = inGame ? title : key.dataset.defaultTitle;
    key.setAttribute('aria-label', inGame ? title : key.dataset.defaultLabel);
  }
  $('#voice-demo').disabled = ['recording', 'thinking', 'announcing'].includes(state.chat);
  const membership = membershipStatus(commerceState);
  $('#membership-demo-status').textContent = membership.expiresAt
    ? `当前：${membership.label} · ${new Date(membership.expiresAt).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })} 到期（演示）`
    : '当前：VIP未开通（演示）';
  const paywallPhase = state.paywall?.phase;
  $('#parent-purchase-preview').hidden = !['asking', 'renewing'].includes(paywallPhase);
  $('#parent-purchase-preview').href = state.paywall?.url || './index.html#messages';
  $('#parent-purchase-preview').textContent = isPaywallRenewal(state.paywall, membership) ? '模拟扫码续费 ↗' : '模拟扫码开通 ↗';
  $('#membership-tts').hidden = !state.paywall?.ttsText;
  $('#membership-tts').textContent = state.paywall ? `设备 TTS：${state.paywall.ttsText}` : '';
  const isAlbums = state.libraryView === 'albums';
  $('#library-heading').textContent = isAlbums ? `听故事 · ${currentCollection().title}` : modeLabels[state.libraryView];
  $('#world-screen').setAttribute('aria-label', `${modeLabels[state.libraryView]}预览`);
  $('#load-library').dataset.mode = state.libraryView;
  $('#collection-preview').value = currentCollection().id;
  updateDeviceShortcuts();
  publishDeviceStatus();
}

function updateDeviceShortcuts() {
  const { device, mode, overlay, paywall } = state;
  const unavailable = system.unavailable({ allowRestricted: true });
  const restricted = device.disabled || device.limitReached;
  const status = device.booting ? '正在开机…'
    : !device.powered ? '长按侧键开机后可切换'
    : device.locked ? '短按侧键解锁后可切换'
    : mode === 'bind' ? '完成设备绑定后可切换'
    : overlay ? '请先处理圆屏上的提示'
    : device.disabled ? '上课时间，仅可打开首页和通讯录'
    : device.limitReached ? '时长已用完，仅可打开首页和通讯录'
    : `当前 · ${paywall ? '会员提示' : modeLabels[mode]}`;
  const statusLabel = $('#device-state-label');
  if (statusLabel.textContent !== status) statusLabel.textContent = status;

  const activeMode = ['album', 'albums', 'catalog', 'world'].includes(mode) ? 'bobo-stories'
    : mode === 'recent' && state.recentOrigin === 'catalog' ? 'bobo-stories'
    : ['settings-list', 'mine', 'recent', 'subscriptions'].includes(mode) ? 'bobo-settings'
    : mode === 'family-contacts' ? 'bobo-family'
    : ['bobo-growth', 'companion-story'].includes(mode) ? 'home'
    : ['explore-tools', 'camera', 'sound-collection', 'sound-card', 'sound-bean', 'sound-bean-book'].includes(mode) ? 'bobo-explore' : mode;
  $$('.mode-switcher-grid button').forEach((button) => {
    button.disabled = unavailable || (restricted && !canNavigateWhileRestricted(button.dataset.mode));
    const current = !unavailable && !paywall && button.dataset.mode === activeMode;
    button.setAttribute('aria-current', current ? 'location' : 'false');
  });
  $('.mode-switcher-back').disabled = unavailable || (!paywall && (
    mode === 'home' || (restricted && !canNavigateWhileRestricted(mode))
  ));
}

function syncModeControls() {
  const activationControl = $('#demo-activated');
  activationControl.value = String(state.device.activated);
  activationControl.querySelector('[value="true"]').disabled = state.bind.linked && !state.device.activated;
  $('#demo-camera-enabled').checked = state.camera.enabled;
  $('#demo-disabled').checked = state.device.manualDisabled;
}

function releaseHold() {
  const hold = activeHold;
  activeHold = undefined;
  if (hold?.type === 'pointer' && hold.button.hasPointerCapture(hold.id)) hold.button.releasePointerCapture(hold.id);
}

function clearHold() {
  if (activeHold?.play) play.key('A', 'cancel');
  releaseHold();
  hardwarePress.cancel();
}

function rememberChatOrigin(origin = state.mode, originScreen) {
  saveScreenPositions();
  const screen = originScreen || $$('.round-screen').find((item) => item.dataset.mode === origin);
  const snapshot = captureChatReturn(state, { mode: origin, scrollTop: $('.queue-scroll', screen || document)?.scrollTop || 0 });
  if (!snapshot) return;
  const position = snapshot.player && storyAudio.position(currentTrack(origin)?.id);
  if (Number.isFinite(position)) {
    snapshot.currentMs = Math.round(position * 1000);
    snapshot.player.elapsed = Math.floor(position);
  }
  snapshot.screenPositions = Object.fromEntries(screenPositions);
  snapshot.voiceReply = structuredClone(state.voiceReply);
  state.chatOrigin = origin;
  state.chatReturn = snapshot;
}

function returnFromChat() {
  cancelStoryReturn();
  const snapshot = state.chatReturn;
  clearHold();
  clearFeedback();
  pausePlayers();
  state.chatReturn = null;
  if (snapshot) {
    Object.assign(state, restoreChatReturn(state, snapshot));
    if (snapshot.player && Number.isFinite(snapshot.currentMs)) storyAudio.resumeAt(currentTrack(snapshot.mode)?.id, snapshot.currentMs / 1000);
    Object.entries(snapshot.screenPositions || {}).forEach(([key, value]) => screenPositions.set(key, value));
  } else state.mode = state.chatOrigin;
  if (state.mode === 'story' && state.voiceAlbum) voice.restorePlayback(snapshot?.voiceReply || {});
  else voice.reset();
  if (state.mode === 'home') resetChatSession();
  syncModeControls();
  const album = playerAlbum(state.mode);
  if (state.pendingLock?.mode === state.mode) {
    // 到期已记账：让这一集自然播完，这里不打断。
  } else if (album && (state.players[state.mode].playing || state.players[state.mode].mediaStatus === 'loading') && blockedPlayback(album, { episodeIndex: state.players[state.mode].index, intent: { kind: 'player', mode: state.mode, autoplay: true }, source: '继续收听' })) {
    return;
  }
  if (snapshot?.player?.mediaStatus === 'loading') loadAudio(snapshot.mode, { autoplay: snapshot.player.resumeAfterLoad === true });
  renderScreens();
  announce(`对话已结束，返回${modeLabels[state.mode]}`);
  $('.hardware-key').focus({ preventScroll: true });
}

function selectMode(requestedMode, { origin = state.mode, originScreen, autoplay = true } = {}) {
  const mode = resolveDeviceMode(requestedMode);
  if (companion.active) return companion.dismiss();
  if (mode === 'companion-story' && intimacyStage(readCompanion().points) < 3) return;
  if (mode === 'sound-collection' && !['sound-card', 'sound-bean-book'].includes(origin)) state.soundOrigin = origin === 'bobo-growth' ? origin : 'explore-tools';
  if (system?.blocked({ allowRestricted: canNavigateWhileRestricted(mode) })) return;
  if (mode === 'camera') return system.openCamera();
  if (mode === 'chat' && !state.device.aiEnabled) return system.showAiDisabled();
  cancelStoryReturn();
  if (mode === 'home') resetChatSession();
  if (!Object.hasOwn(modeLabels, mode)) return;
  if (mode === 'album' && !state.albumTracks.length) return;
  if (mode === 'catalog' && origin !== 'albums' && origin !== 'catalog') {
    state.catalogOrigin = origin === 'subscriptions' || origin === 'recent' && state.recentOrigin === 'mine' ? origin : 'bobo-stories';
  }
  if (mode === 'recent' && !['album', 'catalog'].includes(origin)) state.recentOrigin = 'mine';
  if (mode === 'recent' && origin === 'catalog') state.recentOrigin = 'catalog';
  dismissPaywall({ render: false });
  if (mode === 'chat') rememberChatOrigin(origin, originScreen);
  else if (mode !== 'story') state.chatReturn = null;
  clearHold();
  closeQueues();
  clearFeedback();
  state.mode = mode;
  if (['world', 'albums', 'catalog', 'recent', 'subscriptions'].includes(mode)) state.libraryView = mode;
  pausePlayers();
  syncModeControls();
  voice.reset();
  if (Object.hasOwn(state.players, mode)) {
    loadAudio(mode, { autoplay });
  }
  announce(`设备已切换到${modeLabels[mode]}`);
}

function startTalking(originScreen, { input = $('#voice-demo').value, manual = false, awaitingResume = false } = {}) {
  if (state.paywall || system?.blocked()) return;
  if (!state.device.aiEnabled) return system.showAiDisabled();
  if (!state.aiIntroSeen) {
    selectMode('chat', { origin: originScreen?.dataset.mode === 'chat' ? state.mode : originScreen?.dataset.mode || state.mode, originScreen });
    announce(addressChild(settings.aiIntroduction[normalizeAgeGroup(state.ageGroup)]));
    return;
  }
  if (!awaitingResume) cancelStoryReturn();
  if (state.chat === 'recording') return;
  if (!state.chatSession.id || Date.now() - state.chatSession.lastTurnAt > 600000) resetChatSession();
  state.chatSession.id ||= `chat-${Date.now()}`;
  state.chatSession.startedAt ||= Date.now();
  state.chatSession.lastTurnAt = Date.now();
  if (['speaking', 'answered', 'announcing'].includes(state.chat)) voice.reset();
  rememberChatOrigin(originScreen?.dataset.mode === 'chat' ? state.mode : originScreen?.dataset.mode || state.mode, originScreen);
  closeQueues();
  clearFeedback();
  state.mode = 'chat';
  pausePlayers();
  syncModeControls();
  voiceLive = false;
  voiceOutput.unlockCue();
  voiceOutput.stop();
  voice.start();
  if (!hasDeviceNetwork() && input === 'live') return releaseVoice({ outcome: 'offline' });
  if (input === 'live') micInput.start();
  else if (!manual) voiceDemoTimer = setTimeout(() => submitVoiceDemo(input), 900);
}

function releaseVoice(result) {
  if (state.chat !== 'recording') return;
  clearVoiceInput();
  if (state.storyReturnPending && result.outcome === 'no-speech') return;
  cancelStoryReturn();
  const outcome = hasDeviceNetwork() ? result.outcome : 'offline';
  voice.release(outcome, { ...result, askedAt: Date.now() });
}

function submitVoiceWords(query) {
  if (state.chat !== 'recording') return;
  const pending = state.chatSession.recommendation;
  const result = resolveVoiceWords(query, { albums: settings.worldCollections.flatMap(item => item.albums),
    demos: settings.voiceDemos, age: normalizeAgeGroup(state.ageGroup), context: storyContext(state.chatReturn), pending, turns: state.chatSession.turns });
  if (result.outcome !== 'no-speech') state.chatSession.recommendation = null;
  if (result.answer && !result.command) {
    const stage = intimacyStage(readCompanion().points);
    const familiar = stage === 3 ? '铁哥们，' : stage === 2 ? '好搭档，' : '';
    result.answer = addressChild(familiar + result.answer);
  }
  releaseVoice(result);
}

function submitVoiceDemo(id = $('#voice-demo').value) {
  if (state.chat !== 'recording') return;
  if (id === 'live') return micInput.finish();
  const demo = settings.voiceDemos[id];
  if (!demo) return;
  if (['offline', 'timeout', 'no-speech', 'not-found'].includes(demo.outcome)) return releaseVoice(demo);
  submitVoiceWords(demo.query);
}

function runVoiceExample(id, originScreen) {
  if (!Object.hasOwn(settings.voiceDemos, id)) return;
  startTalking(originScreen, { input: id, manual: true });
  submitVoiceDemo(id);
}

function chooseVoiceAlbum(album, screenId = 'device-screen') {
  if (blockedPlayback(album, { intent: { kind: 'voice', albumId: album.id }, source: '语音找内容', screenId })) return;
  voice.choose({ albumId: album.id, title: album.title, cover: album.cover, ttsText: `为你找到《${album.title}》，现在播放。` });
}

function cancelRecording() {
  if (!activeHold) return;
  const recording = state.chat === 'recording';
  clearHold();
  if (!recording) return;
  showFeedback('chat', '已取消发送');
  voice.reset();
  announce('已取消发送');
}

const hardwarePress = createHardwarePress({
  onShortPress: () => {
    if (activeHold?.immediate || system.aiShort()) return;
    if (state.chat === 'recording') return submitVoiceDemo();
    startTalking(activeHold?.button.closest('.round-screen'));
  },
  onLongPressStart: () => startTalking(activeHold?.button.closest('.round-screen'), { manual: true }),
  onLongPressEnd: () => { if (!state.paywall && state.chat === 'recording') submitVoiceDemo(); },
});

function finishPress() {
  if (activeHold?.play) {
    releaseHold();
    play.key('A', 'release');
    return;
  }
  hardwarePress.release();
  releaseHold();
}

function cancelStoryReturn() {
  clearTimeout(storyReturnTimer);
  state.storyReturnPending = null;
}

function resetChatSession() {
  state.chatSession = { id: null, turns: [], startedAt: 0, lastTurnAt: 0 };
}

function restoreStory() {
  if (!state.chatReturn?.player) return;
  state.chatReturn.player.playing = true;
  state.chatReturn.player.resumeAfterLoad = true;
  returnFromChat();
}

function beginAIPress(hold) {
  if (companion.dismiss()) return;
  if (!system.unavailable() && !state.paywall && play.key('A', 'press')) {
    activeHold = { ...hold, play: true };
    return;
  }
  if (system.beforeAI()) return;
  activeHold = hold;
  if (!state.overlay && ['speaking', 'announcing'].includes(state.chat)) {
    activeHold.immediate = true;
    startTalking(hold.button.closest('.round-screen'));
  }
  hardwarePress.start();
}

window.addEventListener('storage', (event) => {
  if (event.key === setupKey && state.mode === 'chat') renderScreens();
  if (event.key !== studyListKey) return;
  state.study = readStudyList();
  if (state.mode === 'study') renderScreens();
});

function playStudyItem(albumId) {
  if (!albumId) return;
  const album = findAlbum(albumId);
  if (!album) return system.toast('这个内容已经不在了');
  return startAlbum({ albumId: album.id, origin: 'study', source: '学习计划' });
}

const scheduleGracePeriod = 10 * 60000;
let scheduleWaitingForMembership;
function checkSchedule(now = new Date()) {
  const { schedule, device } = state;
  if (!device.activated || !schedule?.enabled) return;
  const plannedAt = scheduleStartToday(schedule, now);
  const delay = now.getTime() - plannedAt;
  const occurrence = `${guardDate(now)}T${schedule.time}`;
  const album = findAlbum(schedule.albumId);
  if (plannedAt === null || delay < 0 || state.scheduleFiredOn === occurrence) return;
  const finish = () => {
    state.scheduleFiredOn = occurrence;
    rememberScheduleRun(occurrence);
  };
  if (!album?.episodes.some(episode => voiceStories[episode.id]?.src)) {
    finish();
    postReview({ type: 'device-schedule-result', phase: 'skipped', reason: 'no-recording' });
    return;
  }
  if (delay > scheduleGracePeriod || device.disabled || device.limitReached) {
    finish();
    const reason = delay > scheduleGracePeriod ? 'late' : device.disabled ? 'focus' : 'limit';
    postReview({ type: 'device-schedule-result', phase: 'skipped', reason });
    return;
  }
  if (system.unavailable({ allowLocked: device.lockView === 'off' }) || state.paywall || (!device.network && !cachedAlbumIds().has(album.id))) return;
  const access = accessFor(album);
  if (access.kind === 'vip' && !access.allowed) {
    if (scheduleWaitingForMembership !== plannedAt) {
      scheduleWaitingForMembership = plannedAt;
      postReview({ type: 'device-schedule-result', phase: 'waiting', reason: 'vip' });
    }
    return;
  }
  if (!startBedtime({ album, minutes: schedule.duration })) return;
  finish();
  postReview({ type: 'device-schedule-result', phase: 'started', albumId: album.id, minutes: schedule.duration });
}

const bedtime = createBedtime({
  state, sleepDisplay: () => system.sleepDisplay(), render: renderScreens, completed: recordBedtimeCompletion, announce,
  startPlayback: () => loadAudio('album'), syncAudio: syncStoryAudio,
  finishPlayback(albumId) {
    pausePlayers({ keepBedtime: true });
    announce('睡前故事结束，晚安');
    postReview({ type: 'device-schedule-result', phase: 'ended', albumId });
  },
});

function startBedtime({ album = findAlbum(state.schedule?.albumId ?? 'stories-sleeping-beauty'), minutes = state.schedule?.duration || 10 } = {}) {
  if (system.unavailable({ allowLocked: true }) || state.paywall) return false;
  const episode = album?.episodes.find(item => voiceStories[item.id]?.src);
  if (!episode) {
    system.toast('这本还没有录音，请家长换一本睡前专辑');
    return false;
  }
  if (state.device.locked) system.wakeDisplay();
  if (!startAlbum({ albumId: album.id, episodeId: episode.id, origin: 'bobo-stories', source: '睡前晚安', autoplay: false })) return false;
  if (['offline', 'error'].includes(state.players.album.mediaStatus)) return false;
  bedtime.begin(album.id, episode.id, minutes, voiceStories[episode.id].duration);
  return true;
}

system = createSystemController({ state, render: renderScreens, syncModeControls, announce, postReview,
  pausePlayers, voice, clearHold, resetChatSession, goBack, cancelStoryReturn,
  onPlayLongB: () => state.mode === 'play-habit' && play.key('B', 'long'),
  onPlayB: () => {
    if (companion.dismiss()) return true;
    if (system.unavailable() || state.paywall) return false;
    const mode = state.mode;
    const pressed = play.key('B', 'press');
    const released = state.mode === mode && play.key('B', 'release');
    return pressed || released;
  },
  onSettingsClose: () => { if (state.storyReturnPending === state.chatReturn && state.chatReturn?.player && state.mode === 'chat' && state.chat === 'answered') restoreStory(); },
  loadAudio, startBedtime, endListening: () => bedtime.end(), leaveBedtimeIntro: bedtime.leaveIntro, openStories: () => selectMode('catalog') });

// Pointer capture preserves release outside the key without starting capture on a short press.
document.addEventListener('pointerdown', (event) => {
  const button = event.target.closest?.('[data-action="push-to-talk"]');
  if (!button || event.button !== 0 || !event.isPrimary || activeHold) return;
  event.preventDefault();
  button.focus({ preventScroll: true });
  button.setPointerCapture(event.pointerId);
  beginAIPress({ type: 'pointer', id: event.pointerId, button });
});
document.addEventListener('pointerup', (event) => {
  if (activeHold?.type === 'pointer' && activeHold.id === event.pointerId) finishPress();
});
['pointercancel', 'lostpointercapture'].forEach((name) => document.addEventListener(name, (event) => {
  if (activeHold?.type === 'pointer' && activeHold.id === event.pointerId) cancelRecording();
}));
document.addEventListener('contextmenu', (event) => {
  if (event.target.closest?.('[data-action="push-to-talk"]')) event.preventDefault();
});
window.addEventListener('blur', cancelRecording);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelRecording();
    if (state.mode === 'chat' && ['recording','thinking','speaking','announcing'].includes(state.chat)) voice.reset();
    cardNarrator.stopSpeech();
    recordListeningTick(null);
    storyAudio.reportPlayed();
  }
  play.sync();
  if (document.hidden) companion.sync();
  else renderScreens();
});

function factoryReset() {
  clearFactoryData();
  bedtime.cancel();
  Object.assign(state.device, { aiEnabled: true, disabled: false, disabledUntil: null, manualDisabled: false, autoLock: false, volume: 70 });
  Object.assign(state.camera, { enabled: true, phase: 'idle', origin: null });
  state.ageGroup = normalizeAgeGroup(null);
  state.schedule = null;
  state.scheduleFiredOn = null;
  scheduleWaitingForMembership = undefined;
  state.focusPlan = null;
  state.aiIntroSeen = false;
  state.voiceMessage = null;
  state.voicePlaying = null;
  state.english = { index: 0, heard: false, scored: false };
  announce('已恢复出厂设置');
  system.handleMessage({ type: 'device-start-binding' });
  renderScreens();
}

function isChildPage(screen) {
  return childPages.includes(screen.dataset.mode);
}

function canSwipeChildPage(screen) {
  if (companion.active) return false;
  if (system.unavailable({ allowRestricted: canNavigateWhileRestricted(screen.dataset.mode) })) return false;
  return isChildPage(screen) && !state.paywall && !activeHold
    && !(screen.dataset.mode === 'chat' && ['recording', 'thinking', 'announcing'].includes(state.chat));
}

function selectChildPage(screen, destination) {
  if (!isChildPage(screen) || state.paywall || activeHold || !childPages.includes(destination) || destination === screen.dataset.mode) return;
  selectMode(destination, { origin: screen.dataset.mode, originScreen: screen });
}

function moveChildPage(screen, direction) {
  selectChildPage(screen, childPageDestination(screen.dataset.mode, direction));
}

// Root pages own horizontal gestures so the screen edge cannot also trigger Back.
document.addEventListener('pointerdown', (event) => {
  const screen = event.target.closest?.('.round-screen');
  if (!screen || !canSwipeChildPage(screen) || !event.isPrimary || event.button !== 0
    || event.target.closest?.('input, [data-action="push-to-talk"], .child-page-pagination')) return;
  const target = event.target.closest?.('button') || screen;
  const scroller = event.target.closest?.('.queue-scroll');
  childSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY, mode: screen.dataset.mode,
    screen, target, scroller, top: scroller?.scrollTop || 0, mouse: event.pointerType === 'mouse', moved: false, axis: null };
  target.setPointerCapture(event.pointerId);
  if (target === screen) screen.focus({ preventScroll: true });
});
document.addEventListener('pointermove', (event) => {
  if (childSwipe?.id !== event.pointerId) return;
  const drag = childSwipe;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  drag.moved ||= Math.hypot(dx, dy) > 8;
  if (drag.moved && !drag.axis) {
    if (Math.abs(dx) > Math.abs(dy) * 1.2) drag.axis = 'horizontal';
    else if (Math.abs(dy) > Math.abs(dx) * 1.2) drag.axis = 'vertical';
  }
  if (drag.axis === 'vertical' && drag.scroller && drag.mouse) {
    event.preventDefault();
    drag.scroller.scrollTop = drag.top - dy;
  }
});
document.addEventListener('pointerup', (event) => {
  if (childSwipe?.id !== event.pointerId) return;
  const swipe = childSwipe;
  childSwipe = undefined;
  if (swipe.target.hasPointerCapture(event.pointerId)) swipe.target.releasePointerCapture(event.pointerId);
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  // Cancel the click even when a drag reverses direction or stays on the boundary page.
  if (swipe.moved || Math.hypot(dx, dy) > 8) {
    suppressCatalogClick = true;
    setTimeout(() => { suppressCatalogClick = false; }, 0);
  }
  if (!canSwipeChildPage(swipe.screen)) return;
  if (swipe.axis === 'horizontal' && Math.abs(dx) >= 35 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    moveChildPage(swipe.screen, dx < 0 ? 'right' : 'left');
  }
});
['pointercancel', 'lostpointercapture'].forEach((name) => document.addEventListener(name, (event) => {
  if (childSwipe?.id !== event.pointerId) return;
  childSwipe = undefined;
  suppressCatalogClick = true;
  setTimeout(() => { suppressCatalogClick = false; }, 0);
}));

document.addEventListener('pointerdown', (event) => {
  const screen = event.target.closest?.('.round-screen');
  if (!screen || system.unavailable({ allowRestricted: screen.dataset.mode === 'family' }) || isChildPage(screen) || state.paywall || event.target.closest?.('button, input, .queue-scroll') || !event.isPrimary || event.button !== 0) return;
  if (event.clientX > screen.getBoundingClientRect().left + screen.clientWidth * .2) return;
  edgeSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY, screen };
  screen.setPointerCapture(event.pointerId);
});
document.addEventListener('pointerup', (event) => {
  if (edgeSwipe?.id !== event.pointerId) return;
  const swipe = edgeSwipe;
  edgeSwipe = undefined;
  if (swipe.screen.hasPointerCapture(event.pointerId)) swipe.screen.releasePointerCapture(event.pointerId);
  const dx = event.clientX - swipe.x;
  if (dx < 35 || dx < Math.abs(event.clientY - swipe.y) * 1.5) return;
  suppressCatalogClick = true;
  setTimeout(() => { suppressCatalogClick = false; }, 0);
  goBack(swipe.screen.dataset.mode);
});
['pointercancel', 'lostpointercapture'].forEach((name) => document.addEventListener(name, (event) => {
  if (edgeSwipe?.id === event.pointerId) edgeSwipe = undefined;
}));

// Native touch scrolling stays intact; mouse dragging mirrors the same vertical gesture on desktop.
document.addEventListener('pointerdown', (event) => {
  const scroller = event.target.closest?.('.queue-scroll');
  if (!scroller || system.unavailable({ allowRestricted: scroller.closest('.round-screen')?.dataset.mode === 'family' }) || event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return;
  if (isChildPage(scroller.closest('.round-screen'))) return;
  const target = event.target.closest?.('button') || scroller;
  queueDrag = { id: event.pointerId, y: event.clientY, top: scroller.scrollTop, scroller, target, moved: false };
  target.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove', (event) => {
  if (queueDrag?.id !== event.pointerId || !queueDrag.scroller.isConnected) return;
  const distance = event.clientY - queueDrag.y;
  queueDrag.moved ||= Math.abs(distance) > 8;
  if (queueDrag.moved) {
    event.preventDefault();
    queueDrag.scroller.scrollTop = queueDrag.top - distance;
  }
});
document.addEventListener('pointerup', (event) => {
  if (queueDrag?.id !== event.pointerId) return;
  const drag = queueDrag;
  queueDrag = undefined;
  if (drag.target.hasPointerCapture(event.pointerId)) drag.target.releasePointerCapture(event.pointerId);
  if (drag.moved) {
    suppressCatalogClick = true;
    setTimeout(() => { suppressCatalogClick = false; }, 0);
  }
});
['pointercancel', 'lostpointercapture'].forEach((name) => document.addEventListener(name, (event) => {
  if (queueDrag?.id === event.pointerId) queueDrag = undefined;
}));

function updatePlayerProgress() {
  if (state.overlay || !state.device.powered || state.device.locked) return;
  $$('.round-screen').forEach((screen) => {
    const mode = screen.dataset.mode;
    if (!Object.hasOwn(state.players, mode) || state.players[mode].queueOpen || state.players[mode].mediaStatus !== 'ready' || state.paywall?.screenId === screen.id) return;
    const player = state.players[mode];
    const track = currentTrack(mode);
    $('.elapsed', screen).textContent = formatTime(player.elapsed);
    $('.progress-current', screen).setAttribute('stroke-dashoffset', 100 - player.elapsed / track.duration * 100);
    const slider = $('.progress-input', screen);
    slider.value = player.elapsed;
    slider.setAttribute('aria-valuetext', `${formatTime(player.elapsed)} / ${formatTime(track.duration)}`);
  });
}

document.addEventListener('click', (event) => {
  if (embedded && event.target.closest?.('#parent-purchase-preview')) {
    event.preventDefault();
    return postReview({ type: 'open-purchase', albumId: state.paywall?.albumId || 'membership', renewal: isPaywallRenewal(state.paywall) });
  }
  if (suppressCatalogClick) {
    event.preventDefault();
    return;
  }
  const actionButton = event.target.closest?.('button[data-action]');
  if (actionButton?.dataset.action === 'dismiss-companion') return companion.dismiss();
  if (system.handleAction(actionButton?.dataset.action, actionButton?.dataset)) return;
  const voiceAction = actionButton?.dataset.action;
  if (voiceAction === 'family-voice-inbox') {
    if (!state.device.powered || state.device.locked) return;
    state.voicePlaying = null;
    state.overlay = { type: 'voice-inbox' };
    return renderScreens();
  }
  if (voiceAction === 'voice-inbox-play') {
    const message = state.voiceThread.find((item) => item.id === actionButton.dataset.id);
    if (!message) return;
    state.voiceThread = markVoicePlayed(message.id).messages;
    state.voicePlaying = message.id;
    renderScreens();
    clearTimeout(voiceInboxTimer);
    voiceInboxTimer = setTimeout(() => { state.voicePlaying = null; renderScreens(); }, message.seconds * 1000);
    announce(`正在播放${message.from === 'child' ? '我的' : message.sender || '家长'}的语音`);
    return;
  }
  if (voiceAction === 'voice-inbox-reply') {
    state.voiceThread = appendVoiceMessage({ from: 'child', seconds: 4 }).thread.messages;
    renderScreens();
    announce('已经发给家长');
    return;
  }
  const pageButton = event.target.closest?.('button[data-child-page]');
  if (pageButton) return selectChildPage(pageButton.closest('.round-screen'), pageButton.dataset.childPage);
  const collectionButton = event.target.closest?.('button[data-collection-id]');
  if (collectionButton) {
    if (!system.blocked()) selectCollection(collectionButton.dataset.collectionId, collectionButton.dataset.collectionOrigin || 'world');
    return;
  }
  const modeButton = event.target.closest?.('button[data-mode]');
  if (modeButton) {
    const mode = modeButton.dataset.mode;
    if (modeButton.closest('.mode-switcher-grid') && mode === state.mode && !state.paywall) return;
    const originScreen = modeButton.closest('.round-screen');
    if (mode === 'chat' && modeButton.matches('.player-ai-entry')) return startTalking(originScreen);
    return selectMode(mode, { origin: originScreen?.dataset.mode || state.mode, originScreen });
  }
  if (!actionButton || system.blocked()) return;
  const action = actionButton.dataset.action;
  if (action === 'companion-story-play') return companion.toggleStory();
  if (play.action(action, actionButton.dataset)) return;
  if (action === 'english-listen') { state.english.heard = true; renderScreens(); return announce(englishWords[state.english.index].word); }
  if (action === 'english-repeat') { state.english.scored = true; renderScreens(); return announce('读得真棒'); }
  if (action === 'english-next') { state.english = { index: (state.english.index + 1) % englishWords.length, heard: false, scored: false }; renderScreens(); return; }
  if (action === 'study-play') return playStudyItem(actionButton.dataset.album);
  if (action === 'study-start') return playStudyItem(nextStudyItem(state.study)?.albumId);
  if (action === 'sound-open') {
    const card = soundCards.find(item => item.id === actionButton.dataset.card);
    if (!card) return;
    if (!readCompanion().cards.includes(card.id)) return system.toast('听相关故事，发现新声音');
    state.activeSoundCard = card;
    selectMode('sound-card');
    cardNarrator.speak(card.narration);
    return;
  }
  if (action === 'sound-explain' && state.activeSoundCard) return cardNarrator.speak(state.activeSoundCard.narration);
  if (action === 'continue-listening') {
    const { album, resume } = worldListeningEntry();
    return startAlbum({ albumId: album.id, resume, origin: 'world', source: resume ? '继续收听' : '听一个故事' });
  }
  if (action === 'story-return') return restoreStory();
  if (action === 'world-membership') return openPaywall(null, { screenId: actionButton.closest('.round-screen')?.id });
  if (action === 'renew-membership') return renewMembership();
  if (action === 'continue-unlocked') return continueUnlocked();
  if (action === 'recommend-world') return startAlbum({ albumId: actionButton.dataset.albumId,
    origin: 'world', screenId: actionButton.closest('.round-screen')?.id });
  if (action === 'factory-reset') {
    if (actionButton.dataset.confirm !== 'true') {
      actionButton.dataset.confirm = 'true';
      const label = actionButton.querySelector('.utility-label');
      if (label) label.textContent = '清本机设置，保留 App 记录。再点一次确认';
      announce('恢复出厂后需重新绑定，家长 App 中的记录、会员和设置会保留');
      setTimeout(() => {
        if (!actionButton.isConnected) return;
        actionButton.dataset.confirm = 'false';
        if (label) label.textContent = '恢复出厂设置';
      }, 4000);
      return;
    }
    return factoryReset();
  }
  if (action === 'reset-membership-demo') {
    dismissPaywall({ render: false });
    state.pendingLock = null;
    commerce.reset();
    renderScreens();
    return announce('已重置会员与家长提醒演示');
  }
  if (action === 'voice-example') return runVoiceExample(actionButton.dataset.demoId, actionButton.closest('.round-screen'));
  if (action === 'voice-intro-confirm') {
    state.aiIntroSeen = true;
    try { localStorage.setItem(aiIntroductionKey, 'seen'); } catch { /* A blocked store must not prevent a child from continuing. */ }
    return startTalking();
  }
  if (action === 'voice-camera') {
    if (state.mode !== 'chat') selectMode('chat', { origin: state.mode });
    return system.openCamera();
  }
  if (action === 'explore-camera') return system.openCamera();
  if (action === 'voice-stop') {
    cancelStoryReturn();
    return voice.stopSpeaking();
  }
  if (action === 'voice-stories') return selectMode('catalog');
  if (action === 'voice-retry') return startTalking(actionButton.closest('.round-screen'), { input: 'live' });
  if (action === 'voice-offline-text') {
    startTalking(actionButton.closest('.round-screen'), { input: 'text', manual: true });
  }
  if (action === 'voice-enter-text' || action === 'voice-offline-text') {
    const screen = actionButton.closest('.round-screen');
    clearVoiceInput();
    state.voiceReply.typing = true;
    renderScreens();
    return screen?.querySelector('.voice-text-input')?.focus();
  }
  if (action === 'voice-accept') {
    voiceOutput.stop();
    return runVoiceExample('accept', actionButton.closest('.round-screen'));
  }
  if (action === 'voice-cached') {
    const saved = cachedStory();
    if (saved?.resume) return restoreStory();
    if (saved) return startAlbum({ ...saved, origin: 'bobo-stories', source: '离线收听' });
  }
  if (action === 'choose-voice-result') {
    const album = findAlbum(actionButton.dataset.albumId);
    if (album && state.voiceReply.results?.some((result) => result.id === album.id)) chooseVoiceAlbum(album, actionButton.closest('.round-screen').id);
    return;
  }
  if (action === 'toggle-subscription') {
    const album = findAlbum(actionButton.dataset.albumId);
    if (!album) return;
    updateLibrary((store) => store.toggleSubscription(album.id));
    showFeedback(actionButton.closest('.round-screen').dataset.mode, personalLibrary.subscriptions.includes(album.id) ? '已收藏' : '已取消收藏', { favorite: personalLibrary.subscriptions.includes(album.id) });
    renderScreens();
    announce(`${personalLibrary.subscriptions.includes(album.id) ? '已收藏专辑' : '已取消收藏专辑'}${album.title}`);
    return;
  }
  if (action === 'play-library' || action === 'play-personal') {
    const origin = actionButton.closest('.round-screen').dataset.mode;
    return startAlbum({ albumId: actionButton.dataset.albumId, episodeId: actionButton.dataset.episodeId, resume: !actionButton.dataset.episodeId && origin !== 'albums', origin, screenId: actionButton.closest('.round-screen').id });
  }
  const mode = actionButton.closest('.round-screen')?.dataset.mode;
  if (!Object.hasOwn(state.players, mode)) return;
  const player = state.players[mode];
  if (mode === 'album' && ['seek-forward', 'seek-backward', 'previous', 'next', 'toggle-play'].includes(action)) bedtime.cancel();
  if (action === 'retry-audio') return loadAudio(mode, { retry: true, autoplay: player.resumeAfterLoad });
  if (action === 'seek-backward' || action === 'seek-forward') {
    state.players[mode] = seekPlayback(player, action === 'seek-forward' ? 15 : -15, currentTrack(mode).duration);
    recordPlayback(mode);
    updatePlayerProgress();
    return announce(`${action === 'seek-forward' ? '快进' : '快退'}15秒，当前${formatTime(state.players[mode].elapsed)}`);
  }
  if (action === 'open-queue') {
    const screen = actionButton.closest('.round-screen');
    player.queueOpen = true;
    renderScreens();
    $('.queue-track[aria-current="true"]', screen)?.focus({ preventScroll: true });
    announce('播放列表，向上滑动查看更多音频');
    return;
  } else if (action === 'select-track') {
    pausePlayers();
    state.players[mode] = { ...selectTrack(player, Number(actionButton.dataset.trackIndex), tracksFor(mode).length), queueOpen: false };
    clearFeedback();
    loadAudio(mode);
    announce(`正在播放：${currentTrack(mode).title}`);
  } else if (action === 'toggle-repeat') {
    player.repeatMode = player.repeatMode === 'one' ? 'list' : 'one';
    showFeedback(mode, player.repeatMode === 'one' ? '单集循环' : '列表播放');
  } else if (action === 'toggle-play') {
    const album = playerAlbum(mode);
    if (!player.playing && album && blockedPlayback(album, { episodeIndex: player.index, intent: { kind: 'player', mode, autoplay: true }, source: '继续收听' })) return;
    player.playing = !player.playing;
    if (player.playing && player.elapsed >= currentTrack(mode).duration) player.elapsed = 0;
    if (player.playing) Object.keys(state.players).filter((name) => name !== mode).forEach((name) => { state.players[name].playing = false; });
    announce(player.playing ? '已开始播放' : '已暂停播放');
  } else if (action === 'previous' || action === 'next') {
    const tracks = tracksFor(mode);
    const step = action === 'next' ? 1 : -1;
    state.players[mode] = stepTrack(player, step, tracks.length);
    clearFeedback();
    loadAudio(mode, { autoplay: player.playing });
    announce(`已切换到${currentTrack(mode).title}`);
  }
  if (state.players[mode].mediaStatus === 'ready') recordPlayback(mode);
  renderScreens();
});

document.addEventListener('submit', event => {
  if (!event.target.matches('.voice-text-form')) return;
  event.preventDefault();
  const words = event.target.elements.words.value.trim();
  if (words) submitVoiceWords(words);
});
document.addEventListener('input', (event) => {
  if (!event.target.matches('.progress-input') || system.blocked()) return;
  const mode = event.target.closest?.('.round-screen').dataset.mode;
  if (mode === 'album') bedtime.cancel();
  state.players[mode].elapsed = Math.max(0, Math.min(currentTrack(mode).duration, Number(event.target.value)));
  recordPlayback(mode);
  syncStoryAudio();
  updatePlayerProgress();
});

document.addEventListener('keydown', (event) => {
  if (system.handleKeyDown(event)) return;
  if (['Space', 'Enter'].includes(event.code) && event.target.matches('[data-action="push-to-talk"]')) {
    event.preventDefault();
    if (event.repeat || activeHold) return;
    beginAIPress({ type: 'keyboard', code: event.code, button: event.target });
    return;
  }
  if (state.overlay || !state.device.powered || state.device.locked) {
    if (event.key === 'Escape') { event.preventDefault(); system.back(); }
    return;
  }
  if (state.paywall) {
    if (event.key === 'Escape') {
      event.preventDefault();
      dismissPaywall();
    }
    return;
  }
  const queue = event.target.closest?.('.round-screen[data-view="queue"]');
  if (queue && event.key === 'Escape') {
    event.preventDefault();
    state.players[queue.dataset.mode].queueOpen = false;
    renderScreens();
    $('[data-action="open-queue"]', queue)?.focus({ preventScroll: true });
    return;
  }
  if (queue && ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    const items = $$('.queue-track', queue);
    const index = items.indexOf(event.target.closest?.('.queue-track'));
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : Math.max(0, Math.min(items.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
    items[next]?.focus();
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    return goBack(event.target.closest?.('.round-screen')?.dataset.mode || state.mode);
  }
  const childPage = event.target.closest?.('.round-screen');
  if (childPage && canSwipeChildPage(childPage) && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    moveChildPage(childPage, event.key === 'ArrowRight' ? 'right' : 'left');
  }
});
document.addEventListener('keyup', (event) => {
  if (system.handleKeyUp(event)) return;
  if (activeHold?.type !== 'keyboard' || activeHold.code !== event.code) return;
  event.preventDefault();
  finishPress();
});

function applySettings() {
  document.documentElement.style.setProperty('--shell-color', settings.colors.shell);
  document.documentElement.style.setProperty('--accent-color', settings.colors.accent);
  document.documentElement.style.setProperty('--screen-color', settings.colors.screen);
  document.documentElement.style.setProperty('--screen-size', `${settings.screenSize}%`);
  $('#screen-size-value').textContent = `${settings.screenSize}%`;
  $('#prototype-title').textContent = settings.title;
  document.title = settings.title;
}

function syncSettingsInputs() {
  // 演示控制台的分龄选择要跟随真实的 state.ageGroup，否则会显示成默认值。
  const ageSelect = $('#demo-age');
  if (ageSelect) ageSelect.value = normalizeAgeGroup(state.ageGroup);
  const form = $('#prototype-settings');
  form.elements.title.value = settings.title;
  form.elements.screenSize.value = settings.screenSize;
  Object.entries(settings.colors).forEach(([name, value]) => { form.elements[name].value = value; });
}

$('#prototype-settings').addEventListener('submit', (event) => event.preventDefault());
$('#prototype-settings').addEventListener('input', (event) => {
  const { name, value } = event.target;
  if (name === 'title') settings.title = value || deviceConfig.title;
  else if (name === 'screenSize') settings.screenSize = Number(value);
  else if (Object.hasOwn(settings.colors, name)) settings.colors[name] = value;
  applySettings();
});

$('#reset-settings').addEventListener('click', () => {
  settings.title = deviceConfig.title;
  settings.screenSize = deviceConfig.screenSize;
  settings.colors = { ...deviceConfig.colors };
  syncSettingsInputs();
  applySettings();
  announce('样式参数已恢复默认');
});

$('#collection-preview').innerHTML = settings.worldCollections.map((collection) => `<option value="${escapeHTML(collection.id)}">${escapeHTML(collection.title)} · ${collection.albums.length} 个专辑</option>`).join('');
$('#collection-preview').addEventListener('change', (event) => {
  selectCollection(event.target.value);
});

$('#media-scenario').addEventListener('change', (event) => { mediaScenario = event.target.value; });
window.addEventListener('message', (event) => {
  if (!embedded || event.source !== window.parent || (location.protocol !== 'file:' && event.origin !== location.origin)) return;
  const message = event.data;
  const type = message?.type;
  if (type === 'device-status-request') return publishDeviceStatus(true);
  if (type === 'device-location-request') return publishDeviceStatus(true, true);
  if (system.handleMessage(message)) return;
  if (type === 'cast-album') {
    const theatreCast = message.albumId === 'play-theatre';
    const requestedAlbum = findAlbum(message.albumId);
    if (!theatreCast && !requestedAlbum) {
      postReview({ type: 'device-cast-rejected', reason: '这个专辑已下架，请选择其他内容。' });
      return;
    }
    if (message.episodeId != null && !requestedAlbum?.episodes.some(episode => episode.id === message.episodeId)) {
      postReview({ type: 'device-cast-rejected', reason: '找不到所选分集，请重新选集。' });
      return;
    }
    if (!state.device.activated || !state.device.network || system.unavailable()) {
      const reason = !state.device.activated ? '请先绑定设备。'
        : !state.device.network ? '设备离线，请恢复网络后重试。'
        : !state.device.powered ? '请先打开设备。'
        : state.device.locked ? '请先用侧面按键解锁设备。'
        : state.device.disabled ? '设备处于上课禁用时段。'
        : state.device.limitReached ? '今天的使用时长已用完。'
        : state.mode === 'bind' ? '设备正在完成绑定，请稍后重试。'
        : '设备正在执行其他操作，请返回设备首页后重试。';
      postReview({ type: 'device-cast-rejected', reason });
      return;
    }
    if (theatreCast) {
      selectMode('play-theatre');
      play.action('theatre-start', {});
      postReview({ type: 'device-playing', title: '恐龙岛大冒险' });
      return;
    }
    selectMode('world');
    startAlbum({ albumId: message.albumId, episodeId: message.episodeId, resume: true, autoplay: readDevicePreferences().autoPlay, source: '家长端投播' });
    return;
  }
  if (type === 'review-scenario-change') {
    selectMode('home');
    state.pendingLock = null;
    renderScreens();
    postReview({ type: 'review-scenario-ready', requestId: message.requestId });
    return;
  }
  if (type === 'device-navigate') { selectMode(message.mode); return; }
  // 未处理的消息不再静默吞掉，否则协议漏改很难被发现。
  if (typeof type === 'string' && type.startsWith('device-')) console.warn(`[kidbuddy] 设备端未处理的消息：${type}`, message);
});
window.addEventListener('focus', () => {
  libraryStore.refresh();
  refreshDeviceMembership();
});
window.addEventListener('offline', () => system.setNetwork(false));
window.addEventListener('online', () => system.setNetwork(true));

setInterval(() => {
  if (document.hidden) return;
  refreshDeviceMembership();
  system.tick();
  play.tick();
  checkSchedule();
  bedtime.tick();
  const now = new Date();
  $$('.home-clock, .bobo-mode-clock, .status-time').forEach((clock) => {
    clock.textContent = formatClock(now);
    if (clock.tagName === 'TIME') clock.dateTime = now.toISOString();
  });
  $$('.home-date').forEach((date) => { date.textContent = formatHomeDate(now); });
  if (!state.device.volume || !['album', 'story'].some(mode => state.players[mode].playing && playerAlbum(mode))) {
    recordListeningTick(null);
    flushListeningDiary();
  }
  let changedTrack = false;
  Object.entries(state.players).forEach(([mode, player]) => {
    if (!player.playing) return;
    const album = playerAlbum(mode);
    const deferLock = state.pendingLock?.mode === mode;
    if (!deferLock && album && !canPlayEpisode(album, player.index) && blockedPlayback(album, { episodeIndex: player.index, intent: { kind: 'player', mode, autoplay: true }, source: '继续收听' })) return;
    const bedtimeTrack = mode === 'album' && state.listeningSession;
    const track = currentTrack(mode);
    const localTrack = Boolean(voiceStories[track?.id]);
    const position = localTrack && storyAudio.position(track.id);
    if (localTrack && !Number.isFinite(position)) return;
    if (localTrack) player.elapsed = Math.floor(position);
    if (state.device.volume > 0 && album) {
      recordListeningTick(track, player.elapsed);
      if (!localTrack) noteHeardSecond(album.id, track, player.elapsed);
    }
    if (bedtimeTrack || (localTrack && !storyAudio.hasEnded(track.id))) {
      if (player.elapsed % 5 === 0) {
        storyAudio.reportPlayed();
        recordPlayback(mode);
      }
      return;
    }
    if (localTrack) storyAudio.sync(null, null, state.device.volume);
    const next = advancePlayback(localTrack ? { ...player, elapsed: track.duration } : player, tracksFor(mode));
    changedTrack ||= localTrack || next.index !== player.index || next.playing !== player.playing;
    state.players[mode] = next;
    // 到期锁：这一集播完（或列表播完）才弹续费页。
    if (state.pendingLock?.mode === mode && (next.index !== player.index || !next.playing)) {
      const locked = state.pendingLock;
      state.pendingLock = null;
      recordPlayback(mode);
      const lockedAlbum = findAlbum(locked.albumId);
      if (lockedAlbum) openPaywall(lockedAlbum, { intent: { kind: 'player', mode, autoplay: false }, source: '到期续费' });
      return;
    }
    if (next.index !== player.index) {
      // 自动播到收费集：停在这一集，弹扫码页。
      if (album && blockedPlayback(album, { episodeIndex: next.index, intent: { kind: 'player', mode, autoplay: true }, source: '继续收听' })) {
        renderScreens();
        return;
      }
      loadAudio(mode);
    }
    if (next.elapsed % 5 === 0 || next.index !== player.index || !next.playing) recordPlayback(mode);
  });
  if (changedTrack) renderScreens();
  else {
    updatePlayerProgress();
    const player = state.players[state.mode];
    if (!player?.playing || Math.floor(player.elapsed) % 5 === 0) publishDeviceStatus();
  }
}, 1000);

// 播放页长按：左半屏快退、右半屏快进（不加按钮）
document.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  const surface = event.target.closest?.('.round-screen[data-mode="album"] .player-surface, .round-screen[data-mode="story"] .player-surface');
  if (!surface || event.target.closest('button, input, .queue-content')) return;
  if (!state.device.powered || state.overlay || state.paywall || state.device.locked) return;
  const rect = surface.getBoundingClientRect();
  seekHold = { id: event.pointerId, mode: state.mode, direction: event.clientX < rect.left + rect.width / 2 ? -1 : 1, started: false };
  seekHold.timer = setTimeout(startSeekHold, 420);
});
document.addEventListener('pointermove', (event) => {
  if (!seekHold || seekHold.started || event.pointerId !== seekHold.id) return;
  seekHold.moved = true;
  clearTimeout(seekHold.timer);
  seekHold = null;
});
document.addEventListener('pointerup', (event) => endSeekHold(event.pointerId));
document.addEventListener('pointercancel', (event) => endSeekHold(event.pointerId));

window.addEventListener('pagehide', () => {
  storyAudio.reportPlayed();
  flushListeningDiary();
  Object.entries(state.players).forEach(([mode, player]) => { if (player.playing) recordPlayback(mode); });
});

$('.mode-switcher-grid').innerHTML = boboModes.map(({ mode, title }) =>
  `<button type="button" data-mode="${mode}" disabled>${title}</button>`).join('');
$('#shell-art').innerHTML = flowerShell();
for (const event of ['ended', 'error']) {
  $('#device-screen').addEventListener(event, ({ target }) => {
    if (target.matches('.boot-video')) system.finishBoot();
  }, true);
}
syncSettingsInputs();
applySettings();
const indexedAlbums = settings.worldCollections.flatMap(group => group.albums).map(album => ({
  title: album.title, numbers: album.episodes.filter(track => voiceStories[track.id]).map(track => track.number),
})).filter(album => album.numbers.length);
$('#voice-story-count').textContent = `支持片段问答与回放的本地示范 · ${indexedAlbums.length} 部`;
$('#voice-story-guide').textContent = indexedAlbums.map(album => `《${album.title}》第${album.numbers.join('、')}集`).join('，');
$('#voice-demo').value = settings.voice.defaultOutcome;
system.boot();
