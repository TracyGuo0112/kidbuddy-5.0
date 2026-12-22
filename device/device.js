// 静态模块不再挂 ?v= 缓存参数：统一用 dev-server.py 发 no-store，改完刷新即生效。
import { SHOWCASE_SCENES } from '../shared/protocol.js';
import { deviceConfig as settings, normalizeAgeGroup } from './config.js';
import { flowerShell, icon } from './illustrations.js';
import { createVoiceInput } from './voice-input.js';
import { createVoiceOutput } from './voice-output.js';
import { englishRateForAge, resolveVoiceWords, storyContext } from './voice-intents.js';
import { voiceStories } from './voice-stories.js';
import { createStoryAudio } from './voice-story-player.js';
import { createVoiceSession } from './voice-session.js';
import { createMediaSession } from './media-session.js';
import { createHardwarePress } from './hardware-press.js';
import { atlasModes, backDestination, childPages, childPageDestination, canNavigateWhileRestricted, resolveDeviceMode } from './navigation.js';
import { boboModes } from './bobo-carousel.js';
import { createPlayRoom, playLabels, renderPlayRoom } from './play-room.js';
import { renderDeviceSettings, renderFamilyContacts, renderScreenHeader } from './utility-view.js';
import { formatHomeClock, formatHomeDate, renderHomeInfo } from './home-clock.js';
import { boboOutfits, ipFriends } from '../shared/ip-friends.js';
import { adventureCard, renderGuestBadge, renderGuests, renderWardrobe, renderAdventureBook, renderAdventureCard, companionFace, companionHearts, companionStages, renderCompanionStory, renderChannelEntry, renderExploreHub, renderGrowth, renderSoundCollection, renderSoundCard } from './companion-view.js';
import { createCompanionMoments } from './companion-moments.js';
import { companionKey, setActiveGuest, feedCompanion, equipOutfit, unlockOutfit, setWishOutfit, isWishAffordable, stageProgress, intimacyStage, readCompanion, recordListeningTick, recordConversationPair, recordBedtimeCompletion, demoGrantEnergy, demoSimulateIdleDays } from './companion-progress.js';
import { soundCards } from './sound-cards.js';
import { createNarrator } from './narration.js';
import { categoryArtwork } from './catalog-art.js';
import { renderCategoryIcon } from './world-home.js';
import { advancePlayback, selectTrack, stepTrack, seekPlayback } from './player-state.js';
import { createPersonalLibraryStore } from '../shared/personal-library-store.js';
import { flushListeningDiary, noteHeardRanges, noteHeardSecond } from '../shared/listening-diary.js';

import { captureChatReturn, restoreChatReturn } from './chat-return.js';
import { renderVoiceView } from './voice-view.js';
import { createCommerceStore, contentAccess, membershipStatus } from '../shared/commerce.js';
import { FREE_EPISODE_COUNT, isPreviewEpisode, isMembershipCacheFresh, MEMBERSHIP_CACHE_MS, membershipCacheKey } from '../shared/membership-rules.js';
import { readVoiceThread, markVoicePlayed, appendVoiceMessage, subscribeVoiceThread } from '../shared/voice-thread.js';
import { clipSource, discardClip, makePlayId, recordPlayClip, saveClip } from '../shared/family-play.js';
import { deviceWhitelistKey, isAlbumAllowed, readWhitelist } from '../shared/content-whitelist.js';
import { readDevicePreferences } from '../shared/device-preferences.js';
import { purchaseLink, purchaseQR } from '../shared/purchase-link.js';

import { demoBindingCode, renderBoot, renderPowerOff, renderBedtime, renderBind, renderCamera, renderOverlay, renderSystemNotices, renderQuickSettingsHandle } from './system-view.js';
import { createBedtime } from './bedtime.js';
import { createSystemController } from './system-controller.js';
import { guardDate, hasReachedDailyLimit, readGuardUsage, rememberChat } from '../shared/guard-activity.js';
import { deviceScheduleKey, readSchedule, readScheduleRun, rememberScheduleRun, scheduleStartToday } from '../shared/listening-schedule.js';
import { deviceFocusKey, readFocusPlan } from '../shared/focus-plan.js';
import { clearFactoryData, readFamilySetup, setupKey } from '../shared/demo-reset.js';
import { aiIntroductionKey, deviceAgeGroupKey, deviceControlsKey, readControls } from '../shared/device-controls.js';
import { firmwareBaseVersion, firmwareLatestVersion, firmwareVersionKey } from '../shared/demo-version.js';
import { ageGroupFromBirthday } from '../shared/age-groups.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const screen = $('#device-screen');
const readDeviceValue = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const hasSeenAIIntroduction = () => {
  try { return localStorage.getItem(aiIntroductionKey) === 'seen'; }
  catch { return false; }
};
const initialBinding = new URLSearchParams(location.search).get('binding');
const postReview = (message) => window.parent.postMessage(message, location.origin);
if (typeof ResizeObserver !== 'undefined') {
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
  device: { powered: false, booting: true, shuttingDown: false, locked: false, activated: initialBinding === 'bound',
    signal: 4, battery: 68, charging: false, volume: 70, brightness: 100, disabled: false, disabledUntil: null,
    aiEnabled: savedControls.ai !== false, proactiveEnabled: savedControls.proactive !== false, manualDisabled: savedControls.focus === true, network: true,
    autoLock: false, screenTimeoutSec: 30, lastActivity: Date.now(), fading: false, usage: guardUsage, limitReached: hasReachedDailyLimit(guardUsage) },
  bind: { step: initialBinding === 'scanned' ? 'scanned' : 'qr', code: demoBindingCode, babyName: '' },
  homeKeyHolding: false,
  ageGroup: normalizeAgeGroup(initialAgeGroup),
  whitelist: readWhitelist(deviceWhitelistKey),
  activeSoundCard: null,
  parentCastAlbumId: null,
  wardrobe: { index: 0, confirmId: null, earnId: null, boughtId: null, boughtPoints: 0 },
  soundOrigin: 'explore-tools',
  playOrigin: 'home',
  aiIntroSeen: hasSeenAIIntroduction(),
  chatSession: { id: null, turns: [], startedAt: 0, lastTurnAt: 0, englishMode: false, englishTopicIndex: 0, lastEnglishPhrase: '' },
  overlay: null,
  toast: null,
  voiceMessage: null,
  voiceThread: readVoiceThread().messages,
  voicePlaying: null,
  voiceInboxRecording: null,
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
  collectionOrigin: 'catalog',
  playingCollectionId: null,
  playingAlbum: null,
  playerOrigin: 'bobo-stories',
  albumTracks: [],
  players: { ...Object.fromEntries(Object.entries(settings.playlists).map(([mode, tracks]) => [mode, {
    index: 0,
    elapsed: tracks[0].start,
    playing: false,
    repeatMode: 'list',
    queueOpen: false,
  }])), album: { index: 0, elapsed: 0, playing: false, repeatMode: 'list', queueOpen: false } },
};
let adventureAudio;
const screenNarrator = createNarrator(() => state.device.volume);
let narrationMode;
function narrateOnScreen(text, options) {
  narrationMode = state.mode;
  screenNarrator.speak(text, undefined, options);
}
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
subscribeVoiceThread((thread) => {
  state.voiceThread = thread.messages;
  if (state.voiceMessage?.id) {
    const match = thread.messages.find((item) => item.id === state.voiceMessage.id);
    if (!match || (match.played && !state.voiceMessage.playing)) state.voiceMessage = null;
  }
  queueMicrotask(renderScreens);
});
const modeLabels = { ...playLabels, 'family-contacts': '波波的朋友们', 'settings-list': '波波的工具箱', 'explore-tools': '波波的花园', 'play-hub': '波波的游乐场', 'bobo-growth': '和波波的关系', 'bobo-guests': '做客朋友', 'bobo-wardrobe': '波波装扮', 'companion-story': '小星星的回信', 'adventure-book': '探索图鉴', 'adventure-card': '冒险纪念卡', 'sound-collection': '探索图鉴', 'sound-card': '声音卡', games: '波波的游乐场', boot: '正在开机', bind: '设备绑定', lock: '锁屏', camera: '拍一拍', home: '波波', albums: '分类听单', catalog: '波波的书房', recent: '最近收听', subscriptions: '我的收藏', album: '专辑播放', story: '音频播放', chat: 'AI问问', ...Object.fromEntries(boboModes.map(({ mode, title }) => [mode, title])) };
const play = createPlayRoom({ state, render: renderScreens, navigate: selectMode, goBack, openAlbum: openTravelAlbum, toast: text => system.toast(text), companionBusy: () => companion.active || companion.welcome });
const screenPositions = new Map();
const routeOrigins = new Map();
let activeHold;
let suppressCatalogClick = false;
let pageDrag;
let childSwipe;
let feedbackTimer;
let mediaScenario = 'normal';
let paywallTimer;
let voiceInboxTimer;
let voiceInboxAudio = null;
let voicePlaybackToken = 0;
let voiceInboxRecordTimer;
let voiceInboxRecordToken = 0;
function stopVoicePlayback({ clearHome = false } = {}) {
  voicePlaybackToken++;
  clearTimeout(voiceInboxTimer);
  voiceInboxTimer = null;
  if (voiceInboxAudio) {
    voiceInboxAudio.onended = null;
    voiceInboxAudio.onerror = null;
    voiceInboxAudio.pause();
    voiceInboxAudio = null;
  }
  state.voicePlaying = null;
  if (state.voiceMessage) {
    if (clearHome) state.voiceMessage = null;
    else state.voiceMessage.playing = false;
  }
}
function playDeviceVoice(target, { fromHome = false } = {}) {
  if (!target) return;
  const threadMessages = readVoiceThread().messages;
  const message = (target.id && threadMessages.find((item) => item.id === target.id)) || target;
  const id = message.id || target.id || '';
  const alreadyPlaying = (fromHome && state.voiceMessage?.playing) || (!fromHome && id && state.voicePlaying === id);
  if (alreadyPlaying) {
    stopVoicePlayback();
    renderScreens();
    return;
  }
  stopVoicePlayback();
  pausePlayers({ keepVoice: true });
  const clipId = message.clipId || target.clipId || '';
  const senderLabel = message.from === 'child' ? '我的' : message.sender || target.sender || '家长';
  const durationSec = Math.max(1, Number(message.seconds || target.duration) || 3);
  const token = ++voicePlaybackToken;
  const markPlayed = () => {
    if (id && message.from !== 'child') {
      state.voiceThread = markVoicePlayed(id).messages;
    }
  };
  const finish = () => {
    if (token !== voicePlaybackToken) return;
    stopVoicePlayback({ clearHome: Boolean(id && state.voiceMessage?.id === id) || fromHome });
    renderScreens();
  };
  if (clipId) {
    const source = clipSource(clipId);
    if (!source) {
      system.toast('这段录音暂时不可用');
      renderScreens();
      return;
    }
    const player = new Audio(source);
    voiceInboxAudio = player;
    player.volume = Math.max(0, Math.min(1, state.device.volume / 100));
    state.voicePlaying = id || null;
    if (state.voiceMessage && (fromHome || (id && state.voiceMessage.id === id))) state.voiceMessage.playing = true;
    renderScreens();
    player.onended = finish;
    player.onerror = () => {
      if (token !== voicePlaybackToken) return;
      stopVoicePlayback();
      system.toast('播放失败，点一下重试');
      renderScreens();
    };
    player.play().then(() => {
      if (token !== voicePlaybackToken) return;
      markPlayed();
      renderScreens();
      announce(`正在播放${senderLabel}的语音`);
    }).catch(() => player.onerror?.());
    return;
  }
  markPlayed();
  state.voicePlaying = id || null;
  if (state.voiceMessage && (fromHome || (id && state.voiceMessage.id === id))) state.voiceMessage.playing = true;
  renderScreens();
  announce(`正在播放${senderLabel}的语音`);
  voiceInboxTimer = setTimeout(finish, durationSec * 1000);
}
function cancelVoiceInboxRecording({ render = true, cancelRecorder = true } = {}) {
  voiceInboxRecordToken++;
  clearInterval(voiceInboxRecordTimer);
  voiceInboxRecordTimer = null;
  const current = state.voiceInboxRecording;
  if (!current) return;
  state.voiceInboxRecording = null;
  if (cancelRecorder) current.controller?.cancel();
  if (render) renderScreens();
}
function handleVoiceInboxClip(token, clip) {
  const rec = state.voiceInboxRecording;
  if (!rec || rec.token !== token) return;
  const canceled = rec.canceled;
  const elapsed = (rec.releasedAt || Date.now()) - rec.startedAt;
  cancelVoiceInboxRecording({ render: false, cancelRecorder: false });
  if (canceled) {
    renderScreens();
    return system.toast('已取消录音');
  }
  if (elapsed < 400) {
    renderScreens();
    return system.toast('按住说话，松开发送');
  }
  if (!clip?.url) {
    renderScreens();
    return system.toast('录音失败，请重试');
  }
  if (!hasDeviceNetwork()) {
    renderScreens();
    return system.toast('流量年卡已过期，请让爸爸妈妈在 App 充值续费哦');
  }
  const clipId = makePlayId();
  try {
    saveClip(clipId, clip.url);
  } catch {
    renderScreens();
    return system.toast('本机存储空间不足，语音未能发送');
  }
  const seconds = Math.min(60, Math.max(1, Math.round(clip.seconds || elapsed / 1000)));
  try {
    state.voiceThread = appendVoiceMessage({ from: 'child', seconds, clipId }).thread.messages;
  } catch {
    discardClip(clipId);
    renderScreens();
    return system.toast('语音发送失败，请重试');
  }
  renderScreens();
  announce('语音已发给家长');
}
function finishVoiceInboxRecording() {
  const rec = state.voiceInboxRecording;
  if (!rec || rec.pendingStop || rec.released) return;
  const elapsed = Date.now() - rec.startedAt;
  if (rec.canceled) {
    cancelVoiceInboxRecording({ render: true });
    return system.toast('已取消录音');
  }
  if (elapsed < 400) {
    cancelVoiceInboxRecording({ render: true });
    return system.toast('按住说话，松开发送');
  }
  rec.released = true;
  rec.releasedAt = Date.now();
  clearInterval(voiceInboxRecordTimer);
  voiceInboxRecordTimer = null;
  if (rec.controller) {
    rec.pendingStop = true;
    rec.controller.stop();
  }
}
document.addEventListener('pointerdown', (event) => {
  const btn = event.target.closest?.('[data-action="voice-inbox-reply"]');
  if (!btn || event.button !== 0 || state.overlay?.type !== 'voice-inbox' || state.voiceInboxRecording) return;
  event.preventDefault();
  if (!hasDeviceNetwork()) return system.toast('流量年卡已过期，请让爸爸妈妈在 App 充值续费哦');
  stopVoicePlayback();
  const token = ++voiceInboxRecordToken;
  const rec = {
    token,
    startedAt: Date.now(),
    startY: event.clientY,
    seconds: 1,
    pointerId: event.pointerId,
    canceled: false,
    released: false,
    releasedAt: 0,
    controller: null,
    pendingStop: false,
  };
  state.voiceInboxRecording = rec;
  try { btn.setPointerCapture(event.pointerId); } catch { /* ignore */ }
  renderScreens();
  clearInterval(voiceInboxRecordTimer);
  voiceInboxRecordTimer = setInterval(() => {
    if (state.voiceInboxRecording !== rec || state.overlay?.type !== 'voice-inbox') return cancelVoiceInboxRecording();
    const sec = Math.min(60, Math.max(1, Math.round((Date.now() - rec.startedAt) / 1000)));
    if (sec >= 60) return finishVoiceInboxRecording();
    if (sec !== rec.seconds) {
      rec.seconds = sec;
      renderScreens();
    }
  }, 250);
  recordPlayClip((clip) => handleVoiceInboxClip(token, clip), 60).then((controller) => {
    if (state.voiceInboxRecording !== rec || rec.token !== token) {
      controller.cancel();
      return;
    }
    rec.controller = controller;
    if (rec.canceled) {
      cancelVoiceInboxRecording({ render: true });
      system.toast('已取消录音');
      return;
    }
    if (rec.released) {
      const elapsed = rec.releasedAt - rec.startedAt;
      if (elapsed < 400) {
        cancelVoiceInboxRecording({ render: true });
        system.toast('按住说话，松开发送');
      } else {
        rec.pendingStop = true;
        controller.stop();
      }
    }
  }).catch(() => {
    if (state.voiceInboxRecording !== rec || rec.token !== token) return;
    cancelVoiceInboxRecording({ render: true, cancelRecorder: false });
    system.toast('麦克风未开启，请允许麦克风权限后重试');
  });
});
document.addEventListener('pointermove', (event) => {
  const rec = state.voiceInboxRecording;
  if (!rec || event.pointerId !== rec.pointerId || rec.pendingStop || rec.released) return;
  const nextCanceled = rec.startY - event.clientY > 45;
  if (nextCanceled !== rec.canceled) {
    rec.canceled = nextCanceled;
    renderScreens();
  }
});
document.addEventListener('pointerup', (event) => {
  if (state.voiceInboxRecording && event.pointerId === state.voiceInboxRecording.pointerId) finishVoiceInboxRecording();
});
document.addEventListener('pointercancel', (event) => {
  const rec = state.voiceInboxRecording;
  if (rec && event.pointerId === rec.pointerId && !rec.pendingStop && !rec.released) cancelVoiceInboxRecording();
});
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
  if (state.listeningSession?.episodeId === id) {
    const album = playerAlbum('album');
    const player = state.players.album;
    const tracks = tracksFor('album');
    // M11：晚安仪式严格按设定时长熏听，续播前必须确认后续集同时有真实音频与播放权限
    const nextIndex = album && state.listeningSession.remaining > 0
      ? tracks.findIndex((track, index) => index > player.index && Boolean(voiceStories[track.id]?.src) && !playbackBlock(album, index))
      : -1;
    if (nextIndex !== -1) {
      recordPlayback('album');
      state.players.album = selectTrack(player, nextIndex, tracks.length);
      state.listeningSession.episodeId = currentTrack('album').id;
      loadAudio('album', { autoplay: true });
      return;
    }
    recordPlayback('album');
    return bedtime.end(true);
  }
  const mode = state.mode;
  const player = state.players[mode];
  if (!player?.playing || currentTrack(mode)?.id !== id || state.listeningSession || state.pendingLock ||
      state.device.locked || state.overlay || state.paywall) return;
  recordPlayback(mode);
  const tracks = tracksFor(mode);
  if (tracks.length <= 1) {
    player.elapsed = 0;
    loadAudio(mode, { autoplay: true });
    return;
  }
  state.players[mode] = stepTrack(player, 1, tracks.length);
  loadAudio(mode, { autoplay: true });
}, (id, duration, ranges, position) => {
  const album = settings.worldCollections.flatMap(group => group.albums).find(item => item.episodes.some(track => track.id === id));
  if (album) noteHeardRanges(album.id, id, duration, ranges, position);
});
const fallbackStoryId = 'science-why-episode-01';
const STORY_PRELOAD_DELAY_MS = 3500;
setTimeout(() => {
  storyAudio.prepare(fallbackStoryId).catch(() => console.warn('[kidbuddy] 离线故事预加载失败，播放时将重试'));
}, STORY_PRELOAD_DELAY_MS);
const preparedTracks = album => album.episodes.map(episode => ({
  ...episode, cover: album.cover, duration: voiceStories[episode.id]?.duration ?? episode.duration ?? settings.albumPlaybackDemoSeconds,
}));
function syncStoryAudio() {
  const mode = ['album', 'story'].find(key => state.players[key].playing);
  const albumId = playerAlbum(mode)?.id;
  const player = mode && (allowedAlbum(albumId) || (albumId && albumId === state.parentCastAlbumId)) && state.players[mode];
  storyAudio.sync(mode && currentTrack(mode), player, state.device.volume, !state.listeningSession);
}
const pausePlayers = ({ keepBedtime = false, keepVoice = false } = {}) => {
  if (!keepVoice) stopVoicePlayback();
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
const whitelistNotice = '这本不在爸爸妈妈选好的白名单里哦';
const allowedAlbum = id => isAlbumAllowed(id, state.whitelist, settings.worldCollections);

function playbackBlock(album, episodeIndex = 0, { bypassWhitelist = false } = {}) {
  const whitelistBypassed = bypassWhitelist || Boolean(album?.id && album.id === state.parentCastAlbumId);
  if (!whitelistBypassed && !allowedAlbum(album.id)) return 'whitelist';
  const access = accessFor(album);
  const preview = !access.allowed && access.kind === 'vip' && isPreviewEpisode(episodeIndex);
  if (!access.allowed && !preview) return 'vip';
  if (!hasDeviceNetwork()) {
    if (!cachedAlbumIds().has(album.id)) return 'data-expired';
    if (access.kind === 'vip' && !preview && (membershipCache?.active !== true || !isMembershipCacheFresh(membershipCache))) return 'offline-stale';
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

const playbackNotices = {
  whitelist: whitelistNotice,
  'data-expired': '流量年卡已过期，请让爸爸妈妈在 App 充值续费哦',
  'offline-uncached': '流量年卡已过期，请让爸爸妈妈在 App 充值续费哦',
  'offline-stale': '流量年卡已过期，续费恢复后即可继续畅听',
};
const reminderCopy = {
  created: '已经告诉爸爸妈妈啦',
  duplicate: '刚才已经告诉过爸爸妈妈啦',
  quiet: '太晚啦，明天再告诉爸爸妈妈吧',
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
function blockedPlayback(album, { intent = null, source = '设备点播', episodeIndex = 0, bypassWhitelist = false } = {}) {
  const block = playbackBlock(album, episodeIndex, { bypassWhitelist });
  if (!block) return false;
  if (block !== 'vip') {
    pausePlayers();
    system.toast(playbackNotices[block] || '这段内容暂时听不了');
    return true;
  }
  // 孩子点到了收费集：既弹二维码，也把「想听」推给家长。
  openPaywall(album, { intent, source, notifyParent: true, episodeLimited: Number(episodeIndex) >= FREE_EPISODE_COUNT });
  return true;
}
function accessBadge(item) {
  const { kind, label } = accessFor(findAlbum(item.id) || item);
  return ['vip', 'limited'].includes(kind) ? `<span class="content-access content-access-${kind}">${kind === 'vip' ? 'VIP' : label}</span>` : '';
}

let lastDeviceStatus = '';
let reportedLocation = null;
function publishDeviceStatus(force = false, refreshLocation = false) {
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
    disabled: device.disabled, manualDisabled: device.manualDisabled, family: state.family,
    focusPlan: state.focusPlan, schedule: state.schedule, aiEnabled: device.aiEnabled, proactiveEnabled: device.proactiveEnabled, whitelist: state.whitelist, cameraEnabled: state.camera.enabled, ageGroup: normalizeAgeGroup(state.ageGroup), volume: device.volume, brightness: device.brightness,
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
  if (wall && next.vipActive && !wasActive) {
    wall.phase = 'unlocked';
    wall.episodeLimited = false;
    state.pendingLock = null;
    const continuation = wall.intent ? (startsPaused(wall.intent) ? 'paused' : 'playing') : null;
    speakPaywall(continuation === 'playing' ? '爸爸妈妈已经开通啦！马上接着播。' : `会员权益已更新，有效期至 ${formatMembershipDate(next.vipExpiresAt)}。`);
    postReview({ type: 'device-membership', phase: wall.phase, continuation, expiresAt: next.vipExpiresAt });
    scheduleUnlockedContinuation();
  } else if (wasActive && !next.vipActive) {
    if (wall) {
      wall.phase = 'asking';
      wall.reminderStatus = null;
      speakPaywall('这个故事需要会员。请爸爸妈妈来扫码，续费后就能听啦。');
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
  autoResumeTimer = null;
  state.paywall = null;
  if (render) renderScreens();
}

function scheduleUnlockedContinuation() {
  const wall = state.paywall;
  if (autoResumeTimer || wall?.phase !== 'unlocked' || !wall.intent || !canVerifyMembership() || system?.unavailable()) return;
  // A call or disconnect can interrupt the unlock animation without consuming its intent.
  autoResumeTimer = setTimeout(() => {
    autoResumeTimer = null;
    if (state.paywall === wall) continueUnlocked();
  }, 900);
}

function backFromPaywall() {
  return dismissPaywall();
}

const isPaywallRenewal = (wall, membership = membershipStatus(commerceState)) =>
  wall?.phase === 'asking' && membership.status === 'expired';

function openPaywall(album = null, { intent = null, source = '设备点播', notifyParent = false, episodeLimited = false } = {}) {
  if (!album) return;
  voice.cancelSelection();
  pausePlayers();
  clearHold();
  const url = purchaseLink(location.href, album.id);
  const membership = membershipStatus(commerceState);
  const phase = membership.active ? 'unlocked' : 'asking';
  const requested = notifyParent ? commerce.request(album, { origin: 'device', source }) : null;
  const reminderStatus = requested?.status || null;
  state.paywall = { albumId: album.id, intent, phase, qr: purchaseQR(url), ttsText: '', reminderStatus, episodeLimited };
  const renewal = isPaywallRenewal(state.paywall, membership);
  speakPaywall(phase === 'unlocked' ? '会员已经开通啦，快去发现更多好故事吧！'
    : `这个故事需要会员。请爸爸妈妈来扫码，${renewal ? '续费' : '开通'}后就能听啦。${reminderCopy[reminderStatus] ? `${reminderCopy[reminderStatus]}。` : ''}`);
  renderScreens();
  postReview({ type: phase === 'unlocked' ? 'device-membership' : 'device-paywall', phase: renewal ? 'renewing' : phase, expiresAt: membership.expiresAt, albumId: album.id, title: album.title, source });
}

const startsPaused = (intent) => intent?.options?.autoplay === false || intent?.autoplay === false;

function renderPaywall() {
  const wall = state.paywall;
  const membership = membershipStatus(commerceState);
  const unlocked = wall.phase === 'unlocked';
  const renewing = isPaywallRenewal(wall, membership);
  const title = unlocked ? '可以听啦！' : wall.episodeLimited ? '免费听完啦' : '喊爸妈扫一扫';
  const note = unlocked ? '' : wall.episodeLimited
    ? '<p class="paywall-note">喊爸妈扫码就能继续听</p>'
    : reminderCopy[wall.reminderStatus] ? `<p class="paywall-note">${reminderCopy[wall.reminderStatus]}</p>` : renewing ? '<p class="paywall-note">请爸妈扫码续费</p>' : '<p class="paywall-note">请爸妈扫码开通</p>';
  return `<section class="device-paywall${unlocked ? ' is-unlocked' : renewing ? ' is-renewing' : ' is-asking'}" role="dialog" aria-modal="true" aria-label="${unlocked ? '内容已解锁' : renewing ? '请家长扫码续费会员' : '请家长扫码开通会员'}">
    ${renderScreenHeader(title)}
    ${unlocked ? '<span class="paywall-check" aria-hidden="true">✓</span>' : `<div class="paywall-qr">${wall.qr}</div>`}
    ${note}
    ${unlocked ? `<button class="paywall-primary" data-action="continue-unlocked" type="button">${startsPaused(wall.intent) ? '打开播放器' : '▶ 开始听'}</button>` : '<button class="paywall-free-btn" data-action="paywall-free-stories" type="button">听其他免费故事</button>'}
  </section>`;
}

function continueUnlocked() {
  const intent = state.paywall?.intent;
  const album = findAlbum(state.paywall?.albumId);
  if (system.unavailable() || !canVerifyMembership() || !membershipStatus(commerceState).active || (album && !canPlay(album))) return;
  dismissPaywall({ render: false });
  if (intent?.kind === 'album') startAlbum(intent.options);
  else if (intent?.kind === 'voice' && album) chooseVoiceAlbum(album);
  else if (intent?.kind === 'player') loadAudio(intent.mode, { autoplay: intent.autoplay !== false });
  else selectMode('bobo-stories');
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
    if (status === 'ready') recordPlayback(mode);
    renderScreens();
    announce({ loading: '音频加载中', ready: '音频已就绪', error: '加载失败，请重试', offline: '流量年卡已过期，请让爸爸妈妈在 App 充值续费' }[status]);
  },
})]));

function loadAudio(mode, { retry = false, autoplay = true } = {}) {
  const album = playerAlbum(mode);
  if (album && blockedPlayback(album, { episodeIndex: state.players[mode].index, intent: { kind: 'player', mode, autoplay }, source: '继续收听' })) return;
  const player = state.players[mode];
  player.resumeAfterLoad = autoplay;
  player.playing = false;
  player.lastAudioPos = undefined;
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
  if (state.overlay) return system.back();
  if (state.paywall) return backFromPaywall();
  if (companion.dismiss() || system.back() || play.handleBack()) return;
  cancelStoryReturn();
  if (mode === 'chat' && state.chat === 'announcing') return voice.cancelSelection();
  if (mode === 'bobo-wardrobe' && (state.wardrobe.confirmId || state.wardrobe.earnId || state.wardrobe.boughtId)) {
    state.wardrobe.confirmId = state.wardrobe.earnId = state.wardrobe.boughtId = null;
    state.wardrobe.boughtPoints = 0;
    return renderScreens();
  }
  const destination = backDestination({ mode, queueOpen: state.players[mode]?.queueOpen, playerOrigin: state.playerOrigin, collectionOrigin: state.collectionOrigin, playOrigin: state.playOrigin, chatOrigin: state.chatOrigin, soundOrigin: state.soundOrigin });
  if (destination === 'close-queue') {
    state.players[mode].queueOpen = false;
    renderScreens();
    $('[data-action="open-queue"]', screen)?.focus({ preventScroll: true });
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
  selectMode(destination, { returning: true });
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
    state.voiceReply.typing = true;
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
  speak: (text, done) => {
    const reply = state.voiceReply || {};
    if (reply.englishPhrase) {
      const rate = reply.englishRate || 0.9;
      if (reply.englishGuide) {
        return voiceOutput.speakSequence([
          { text: reply.englishPhrase, lang: 'en-US', rate },
          { text: reply.englishGuide, lang: reply.englishBilingual ? 'zh-CN' : 'en-US' },
        ], done);
      }
      return voiceOutput.speak(reply.englishPhrase, done, undefined, { lang: 'en-US', rate });
    }
    if (reply.segments) return voiceOutput.speakSequence(reply.segments, done);
    return voiceOutput.speak(text, done, undefined, { verbatim: reply.verbatim });
  },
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
      const words = weak ? '信号有点弱，暂时连不上网啦，可以先听已下载的故事哦。' : twice ? '还是没听清呢，靠近一点再说一次吧！' : '哎呀我没听清，再对我说一遍好吗？';
      voiceOutput.speak(words, undefined, weak ? 'offline' : twice ? 'miss-again' : 'miss');
    }
    if (status === 'speaking') {
      state.chatSession.misses = 0;
      if (payload.recommendation) state.chatSession.recommendation = payload.recommendation.id;
    }
    const replyText = status === 'announcing' ? payload.ttsText : status === 'speaking' ? payload.answer : '';
    if (state.device.activated && payload.query && replyText) {
      const albumTitle = payload.album?.title || storyContext(state.chatReturn)?.album?.title || '';
      rememberChat({
        id: globalThis.crypto?.randomUUID?.() || `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        question: payload.query, answer: replyText, askedAt: payload.askedAt ?? Date.now(),
        ...(albumTitle ? { albumTitle } : {}),
        ...(payload.englishMode ? { englishMode: true } : {}),
      });
    }
    if (status === 'answered') {
      if (state.device.activated && !payload.stopped && payload.query && payload.answer && !payload.command) {
        const chatAward = recordConversationPair(payload.query);
        if (chatAward?.energyDelta > 0) notifyEnergyGain(chatAward);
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
      // M07/M08：听中问答完固定 5 秒自动回原故事且不自动开麦（想追问需再按 A 键，按 A 键立刻取消倒计时）
      if (!payload.stopped && !payload.command && !payload.recommendation && state.chatReturn?.player) {
        const snapshot = state.chatReturn;
        state.storyReturnPending = snapshot;
        storyReturnTimer = setTimeout(() => {
          if (state.mode === 'chat' && state.chat === 'answered' && state.chatReturn === snapshot && !system.unavailable()) restoreStory();
        }, 5000);
      }
    }
    if (status === 'speaking' && payload.command?.kind === 'play') {
      const { mode, action, role, scene } = payload.command;
      if (mode === 'play-blow' && scene) return play.openBlow(scene);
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
      snapshot.player.playing = true;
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

function renderHomeKeyHold() {
  return `<section class="bobo-big-stage" role="status" aria-label="按住按键，和波波对话">
    <img class="bobo-big-bg" src="./assets/bobo-front-still.webp" alt="波波">
    <span class="bobo-big-dots" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="bobo-big-rim-key" aria-hidden="true"></span>
    <strong class="bobo-big-text">按住按键<br>和波波对话</strong>
  </section>`;
}

function notifyEnergyGain(award) {
  if (!award?.energyDelta || award.energyDelta <= 0) return;
  const progress = readCompanion();
  const wish = award.wishReady && progress.wishOutfitId
    ? boboOutfits.find(item => item.id === progress.wishOutfitId)
    : null;
  if (wish) {
    system?.toast(`⚡ +${award.energyDelta} · 够换${wish.name}啦！`, '', 2400);
  } else {
    system?.toast(`⚡ 能量 +${award.energyDelta}`, '', 1600);
  }
}

function renderHome(locked = false) {
  if (!locked && state.homeKeyHolding) return renderHomeKeyHold();
  const progress = readCompanion();
  const sp = stageProgress(progress);
  const stage = sp.stage;
  const greeting = companion.welcome ? '<span class="bond-welcome" role="status">♫ 好想你呀</span>' : '';
  if (locked) return `<section class="home-carousel-page home-lock" aria-label="锁屏">
    <img class="home-wallpaper" src="./assets/bobo-home-wallpaper.webp" alt="" draggable="false" aria-hidden="true">
    ${renderHomeInfo(state.device)}${greeting}
    ${state.device.lockView === 'wake-hint' ? '<p class="home-unlock-hint wake-hint">再按一下跟我聊</p>' : ''}
  </section>`;
  const freshCard = progress.moments.some(moment => moment.card) || isWishAffordable(progress);
  const sceneTag = play.homeTag();
  const hasDailyOutfit = progress.activeOutfit && progress.activeOutfit !== 'default';
  const equippedToday = progress.outfitEquippedDate === guardDate();
  const softWeather = ['sunny', 'cloudy'].includes(sceneTag);
  // M04/M05 装扮优先级：晴/阴不盖孩子日常装扮；生日/雨/雪默认展示场景装扮，但当天主动穿戴装扮立即生效
  const showDailyOutfit = hasDailyOutfit && (!sceneTag || softWeather || equippedToday);
  const homeOutfit = showDailyOutfit ? progress.activeOutfit : 'default';
  const sceneCostume = showDailyOutfit ? '' : play.homeCostume();
  const homeFace = showDailyOutfit ? '' : play.homeFace();
  return `<section class="home-carousel-page home-ip${sceneTag ? ` weather-${sceneTag}` : ''}" aria-label="波波主页">
    <time class="bobo-mode-clock">${formatClock()}</time>
    <button class="home-ip-art" type="button" data-mode="chat" aria-label="和波波聊聊">${companionFace(stage, homeOutfit, homeFace)}${sceneCostume}</button>
    <button class="bond-entry${freshCard ? ' has-new' : ''}" data-mode="bobo-growth" aria-label="查看亲密度，${companionStages[stage - 1]}">${companionHearts(progress.points, progress.bestFriendLocked)}<span aria-hidden="true">›</span></button>
    ${renderGuestBadge(progress)}${greeting}${play.homeHint()}
  </section>`;
}

function renderChildPagination(mode) {
  return `<nav class="home-pagination child-page-pagination" aria-label="设备页面分页">${childPages.map((page) => `<button type="button" data-child-page="${page}" aria-label="${modeLabels[page]}" aria-current="${page === mode ? 'page' : 'false'}"></button>`).join('')}</nav>`;
}

function renderCatalog() {
  const collections = settings.worldCollections.filter(group => !state.whitelist.enabled || state.whitelist.categories.includes(group.id));
  const dataExpiredBanner = !hasDeviceNetwork() ? '<span class="catalog-data-expired">流量年卡已过期 · 请家长在 App 充值</span>' : '';
  return `<section class="mine-view catalog-view" aria-label="波波的书房">
    ${renderScreenHeader('波波的书房')}
    <div class="catalog-shortcuts"><button type="button" data-mode="recent">${icon('history')}<span>最近听</span></button><button type="button" data-mode="subscriptions">${icon('star')}<span>收藏</span></button></div>
    <div class="catalog-list mine-scroll queue-scroll" role="region" aria-label="故事分类列表">
    ${dataExpiredBanner}${state.whitelist.enabled ? '<span class="catalog-whitelist">家长白名单</span>' : ''}
    <ul class="catalog-grid">${collections.map((collection) => `<li><button class="catalog-tile" type="button" data-collection-id="${collection.id}" data-collection-origin="catalog" aria-label="${escapeHTML(collection.title)}"><span class="catalog-row-art" aria-hidden="true">${renderCategoryIcon(collection, 'catalog', categoryArtwork)}</span><span class="catalog-row-label">${escapeHTML(collection.title)}</span></button></li>`).join('')}</ul></div>
  </section>`;
}

function renderChildrenLibrary(mode) {
  const isRecent = mode === 'recent';
  const isPersonal = ['recent', 'subscriptions'].includes(mode);
  const entries = mode === 'albums' ? currentCollection().albums.map((album) => ({ albumId: album.id }))
    : isRecent ? personalLibrary.recent : personalLibrary.subscriptions.map((albumId) => ({ albumId }));
  const albums = entries.filter(entry => allowedAlbum(entry.albumId)).map(entry => findAlbum(entry.albumId)).filter(Boolean);
  const title = isPersonal ? modeLabels[mode] : currentCollection().title;
  const dataExpired = !hasDeviceNetwork();
  const cachedIds = dataExpired ? cachedAlbumIds() : null;
  const dataExpiredBanner = dataExpired ? '<span class="catalog-data-expired">流量年卡已过期 · 请家长在 App 充值</span>' : '';
  return `${renderScreenHeader(title)}
    ${albums.length ? `<div class="personal-scroll queue-scroll" role="region" aria-label="${isPersonal ? modeLabels[mode] : currentCollection().title}专辑列表">${dataExpiredBanner}<ul class="personal-items">${albums.map((album) => {
      const progress = personalLibrary.recent.find((item) => item.albumId === album.id);
      const episode = progress ? album.episodes.find((item) => item.id === progress.episodeId) : null;
      const needsData = dataExpired && !cachedIds.has(album.id);
      const subCopy = isPersonal && episode
        ? `<small class="album-progress">续听 · 第 ${String(episode.number).padStart(2, '0')} 集</small>`
        : needsData ? '<small class="album-progress is-expired">需充值流量年卡</small>' : '';
      return `<li><button class="personal-album${needsData ? ' is-needs-data' : ''}" type="button" data-action="${isPersonal ? 'play-personal' : 'play-library'}" data-album-id="${album.id}" aria-label="${episode ? '继续收听' : '播放'}${escapeHTML(album.title)}"><span class="personal-album-art"><img src="${escapeHTML(album.cover)}" loading="lazy" decoding="async" alt="" draggable="false">${accessBadge(album)}</span><span class="personal-album-copy"><strong class="album-name">${escapeHTML(album.title)}</strong>${subCopy}</span><span class="personal-play" aria-hidden="true">${icon('play')}</span></button></li>`;
    }).join('')}</ul></div>` : `<div class="personal-empty"><span aria-hidden="true">${icon(isRecent ? 'history' : 'star')}</span><h3 class="device-subtitle">${isRecent ? '还没有听过的专辑' : '还没有收藏的专辑'}</h3><button type="button" data-mode="catalog" aria-label="找故事">找故事 ${icon('arrow')}</button></div>`}
    `;
}

function selectCollection(id, origin = 'catalog') {
  const index = settings.worldCollections.findIndex((collection) => collection.id === id);
  if (index < 0 || (state.whitelist.enabled && !state.whitelist.categories.includes(id))) return;
  state.worldIndex = index;
  state.collectionOrigin = origin;
  selectMode('albums');
  announce(`${currentCollection().title}，共 ${currentCollection().albums.length} 个专辑`);
}

function startAlbum({ albumId, episodeId, resume = false, autoplay = true, origin = 'bobo-stories', source = '设备点播', bypassWhitelist = false } = {}) {
  if (system?.blocked()) return;
  const collection = settings.worldCollections.find((item) => item.albums.some((album) => album.id === albumId));
  const album = findAlbum(albumId);
  if (!album?.episodes.length) return;
  const saved = resume && episodeId == null ? personalLibrary.recent.find((item) => item.albumId === album.id) : null;
  const selected = album.episodes.findIndex(episode => episode.id === (episodeId ?? saved?.episodeId));
  if (episodeId != null && selected < 0) return;
  const index = Math.max(0, selected);
  if (blockedPlayback(album, { episodeIndex: index, bypassWhitelist, intent: { kind: 'album', options: { albumId, episodeId, resume, autoplay, origin, source, bypassWhitelist } }, source })) return;
  state.parentCastAlbumId = bypassWhitelist ? album.id : null;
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

function openTravelAlbum(albumId) {
  return startAlbum({ albumId, resume: true, origin: state.mode, source: 'IP 种子旅行推荐' });
}

function backToLibrary() {
  selectMode(state.playerOrigin, { returning: true });
}

function renderPlayer(mode) {
  const player = state.players[mode];
  const track = currentTrack(mode);
  const album = mode === 'album' ? state.playingAlbum : state.voiceAlbum;
  const subscribed = album && personalLibrary.subscriptions.includes(album.id);
  const aiEntry = `<button class="player-ai-entry" type="button" data-mode="chat" aria-label="AI问问，打断播放并提问">${icon('mic')}<span>问波波</span></button>`;
  const favoriteEntry = album ? `<button class="favorite-button" data-action="toggle-subscription" data-album-id="${album.id}" type="button" aria-pressed="${subscribed}" aria-label="${subscribed ? '取消收藏专辑' : '收藏专辑'}${escapeHTML(album.title)}" title="${subscribed ? '已收藏，点击取消收藏' : '收藏当前专辑'}">${icon('star')}<span>${subscribed ? '已收藏' : '收藏'}</span></button>` : '';
  const secondaryActions = `<div class="player-secondary-actions${album ? '' : ' is-solo'}">${favoriteEntry}${aiEntry}</div>`;
  const queueTrigger = `<button class="utility-action-right" data-action="open-queue" type="button" aria-label="打开播放列表" aria-expanded="false">${icon('playlist')}</button>`;
  const headerTitle = album?.title || track.title;
  const header = renderScreenHeader(headerTitle, { rightHtml: queueTrigger });
  if (player.mediaStatus && player.mediaStatus !== 'ready') {
    const loading = player.mediaStatus === 'loading';
    const interrupted = player.mediaStatus === 'interrupted';
    const expired = player.mediaStatus === 'offline';
    return `${header}
      <div class="media-state" role="status">${loading ? '<span class="loading-spinner" aria-hidden="true"></span>' : `<span class="error-symbol" aria-hidden="true">${expired ? '⌁' : '!'}</span>`}
      <p class="device-subtitle">${loading ? '音频加载中……' : interrupted ? '已暂停加载' : expired ? '流量年卡已过期' : '加载失败'}</p>
      ${expired ? '<small>请让爸爸妈妈在 App 充值续费</small>' : ''}
      ${loading ? '' : `<button data-action="retry-audio" type="button">${interrupted ? '继续加载' : expired ? '已续费，重试' : '重试'}</button>`}</div>`;
  }
  const previewing = album && previewLabel(album, player.index);
  const episodeTag = album
    ? `第 ${String(track.number).padStart(2, '0')} 集${previewing ? ` · 试听 ${player.index + 1}/${FREE_EPISODE_COUNT}` : ''}`
    : '';
  return `${header}
    ${episodeTag ? `<p class="preview-note${previewing ? ' is-preview' : ''}" role="status">${escapeHTML(episodeTag)}</p>` : ''}
    <div class="progress-control">
      <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true"><path class="progress-track" d="M 5 12 H 295"/><path class="progress-track progress-current" d="M 5 12 H 295" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - player.elapsed / track.duration * 100}"/></svg>
      <input class="progress-input" type="range" min="0" max="${track.duration}" value="${player.elapsed}" step="1" aria-label="${escapeHTML(track.title)}播放进度" aria-valuetext="${formatTime(player.elapsed)} / ${formatTime(track.duration)}">
    </div>
    <div class="player-time"><span class="elapsed">${formatTime(player.elapsed)}</span> / <span class="duration">${formatTime(track.duration)}</span></div>
    <div class="player-controls">
      <button class="transport prev-track" data-action="previous" type="button" aria-label="上一集">${icon('previous')}</button>
      <button class="transport primary" data-action="toggle-play" type="button" aria-label="${player.playing ? '暂停' : '播放'}" aria-pressed="${player.playing}">${icon(player.playing ? 'pause' : 'play')}</button>
      <button class="transport next-track" data-action="next" type="button" aria-label="下一集">${icon('next')}</button>
    </div>
    ${secondaryActions}`;
}

function renderQueue(mode) {
  const player = state.players[mode];
  const tracks = tracksFor(mode);
  const album = mode === 'album' ? state.playingAlbum : state.voiceAlbum;
  return `${renderScreenHeader(album?.title || '播放列表')}
    <div class="queue-content"><div class="queue-scroll" role="region" aria-label="上下滑动浏览音频">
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
    activeStory: storyContext(state.chatReturn),
    labels: settings.chatLabels, examples: settings.voiceExamples, icon, escapeHTML, accessBadge, chatReturn: state.chatReturn, session: state.chatSession, aiEnabled: state.device.aiEnabled,
    ageGroup: normalizeAgeGroup(state.ageGroup), cameraEnabled: state.camera.enabled,
    examplesTitle: addressChild('点我聊一聊'),
    introduction: state.aiIntroSeen ? '' : addressChild(settings.aiIntroduction[normalizeAgeGroup(state.ageGroup)]) });
}

function saveScreenPositions() {
  if (screen.dataset.positionKey) screenPositions.set(screen.dataset.positionKey, $('.queue-scroll', screen)?.scrollTop || 0);
}

function positionKey(mode, queueOpen) {
  if (queueOpen) return `queue-${mode}-${(mode === 'album' ? state.playingAlbum : state.voiceAlbum)?.id || ''}`;
  if (mode === 'albums') return `albums-${currentCollection().id}`;
  if (mode === 'chat') return `chat-${state.chat}`;
  return mode;
}

function renderDisplay(restartBoot) {
  const mode = state.device.booting ? 'boot' : !state.device.powered ? 'off'
    : state.mode === 'bind' ? 'bind' : state.device.locked && !state.overlay ? (state.device.lockView === 'off' ? 'sleep' : 'lock')
    : state.listeningSession?.introVisible && !state.overlay ? 'bedtime' : state.mode;
  const queueOpen = state.players[mode]?.queueOpen || false;
  const key = positionKey(mode, queueOpen);
  const scrollTop = screenPositions.get(key);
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
  screen.tabIndex = childPages.includes(mode) || mode === 'chat' ? 0 : -1;
  screen.innerHTML = mode === 'boot' ? renderBoot() : mode === 'off' ? renderPowerOff(state)
    : mode === 'sleep' ? '<div role="img" aria-label="息屏"></div>' : mode === 'bedtime' ? renderBedtime()
    : mode === 'bind' ? renderBind(state) : mode === 'lock' ? renderHome(true)
    : mode === 'camera' ? renderCamera(state) : queueOpen ? renderQueue(mode) : ['albums', 'recent', 'subscriptions'].includes(mode) ? renderChildrenLibrary(mode)
    : mode === 'catalog' ? renderCatalog()
    : mode === 'bobo-stories' ? renderChannelEntry('波波的书房', 'stories', 'catalog', formatClock())
    : mode === 'bobo-explore' ? renderChannelEntry('波波的花园', 'explore', 'explore-tools', formatClock())
    : mode === 'explore-tools' ? renderExploreHub()
    : mode === 'bobo-wardrobe' ? renderWardrobe(readCompanion(), state.wardrobe)
    : mode === 'bobo-guests' ? renderGuests(readCompanion())
    : mode === 'bobo-growth' ? renderGrowth(readCompanion())
    : mode === 'companion-story' ? renderCompanionStory(companion.playingStoryId, readCompanion())
    : mode === 'sound-collection' ? renderSoundCollection(readCompanion())
    : mode === 'adventure-book' ? renderAdventureBook(readCompanion())
    : mode === 'adventure-card' && state.activeAdventureCard ? renderAdventureCard(state.activeAdventureCard, readCompanion())
    : mode === 'sound-card' && state.activeSoundCard ? renderSoundCard(state.activeSoundCard)
    : mode === 'games' ? renderPlayRoom()
    : Object.hasOwn(playLabels, mode) ? play.view(mode)
    : mode === 'home' ? renderHome()
    : mode === 'bobo-settings' ? renderChannelEntry('波波的工具箱', 'settings', 'settings-list', formatClock())
    : mode === 'bobo-family' ? renderChannelEntry('波波的朋友们', 'family', 'family-contacts', formatClock())
    : mode === 'settings-list' ? renderDeviceSettings({ ota: state.ota, screenTimeoutSec: state.device.screenTimeoutSec })
    : mode === 'family-contacts' ? renderFamilyContacts(state.family, { messages: state.voiceThread, clock: latestParentVoiceClock() })
    : mode === 'chat' ? renderChat() : renderPlayerSurface(mode);
  if (isChildPage(screen)) screen.insertAdjacentHTML('beforeend', renderChildPagination(mode));
  const interactive = state.device.powered && !state.device.locked && !['boot', 'bind', 'sleep', 'bedtime'].includes(mode);
  if (interactive && !state.overlay && !state.paywall) {
    if (state.feedback?.mode === mode && !queueOpen) {
      screen.insertAdjacentHTML('beforeend', `<span class="screen-feedback" role="status">${escapeHTML(state.feedback.message)}</span>`);
      if (state.feedback.favorite) $('.favorite-button', screen)?.classList.add('favorite-pop');
    }
    screen.insertAdjacentHTML('beforeend', renderQuickSettingsHandle() + renderSystemNotices(state));
    if (companion.active && !state.listeningSession && state.call.state === 'idle') {
      screen.innerHTML = `<div class="overlay-underlay" inert aria-hidden="true">${screen.innerHTML}</div>${companion.markup()}`;
    }
  }
  if (interactive && state.paywall && !state.overlay) screen.innerHTML = `<div class="paywall-underlay" inert aria-hidden="true">${screen.innerHTML}</div>${renderPaywall()}`;
  const overlay = state.device.powered ? renderOverlay(state, { clock: formatClock() }) : '';
  if (overlay) screen.innerHTML = `<div class="overlay-underlay" inert aria-hidden="true">${screen.innerHTML}</div>${overlay}`;
  screen.classList.toggle('is-fading', state.device.fading);
  screen.dataset.fade = state.fadeReason || '';
  const scroller = $('.queue-scroll', screen);
  if (scroller) {
    const current = $('.queue-track[aria-current="true"]', scroller);
    scroller.scrollTop = scrollTop ?? (current ? Math.max(0, current.offsetTop - (scroller.clientHeight - current.offsetHeight) / 2) : 0);
  }
}

function renderScreens({ restartBoot = false } = {}) {
  play.sync();
  syncStoryAudio();
  companion.sync();
  const interrupted = system?.unavailable() || state.overlay || state.paywall || companion.active || document.hidden;
  if (state.mode !== narrationMode || interrupted) screenNarrator.stopSpeech();
  if (state.mode !== 'adventure-card' || interrupted) {
    adventureAudio?.pause();
    adventureAudio = null;
  }
  const membershipOnline = canVerifyMembership();
  if (membershipOnline && !wasOnlineForMembership) queueMicrotask(() => refreshDeviceMembership(true));
  wasOnlineForMembership = membershipOnline;
  saveScreenPositions();
  const activeElement = document.activeElement;
  const focusedScreen = screen.contains(activeElement);
  const focusSelector = activeElement?.matches('.progress-input') ? '.progress-input'
    : activeElement?.dataset.childPage ? `[data-child-page="${activeElement.dataset.childPage}"]`
    : activeElement?.dataset.collectionId ? `[data-collection-id="${CSS.escape(activeElement.dataset.collectionId)}"]`
    : activeElement?.dataset.contact ? `[data-contact="${CSS.escape(activeElement.dataset.contact)}"]`
    : activeElement?.dataset.action ? `[data-action="${activeElement.dataset.action}"]${activeElement.dataset.trackIndex !== undefined ? `[data-track-index="${activeElement.dataset.trackIndex}"]` : ''}${activeElement.dataset.albumId ? `[data-album-id="${activeElement.dataset.albumId}"]` : ''}`
    : activeElement?.dataset.mode ? `[data-mode="${activeElement.dataset.mode}"]` : null;
  renderDisplay(restartBoot);
  system?.syncCamera?.();
  scheduleUnlockedContinuation();
  if (focusedScreen && focusSelector) {
    const target = state.paywall ? $('.paywall-primary', screen) : $(focusSelector, screen) || $('.queue-track[aria-current="true"], .primary, .personal-album', screen);
    (target || $('.hardware-key')).focus({ preventScroll: true });
  }
  $$('[data-action="push-to-talk"]').forEach((button) => {
    button.setAttribute('aria-pressed', String(state.chat === 'recording'));
  });
  const inGame = state.mode === 'games' || state.mode === 'camera' || Object.hasOwn(playLabels, state.mode);
  $('#play-key-hint').hidden = !inGame || interrupted;
  const aiKey = $('.hardware-key:not(.power-key)');
  const firstMeet = state.mode === 'bind' && state.bind.step === 'first-meet';
  aiKey.title = firstMeet || canInvokeAIDialogue()
    ? 'A 键 · 短按倾听，按住说话，松手发送 · 空格 / Enter'
    : 'A 键 · 仅在主屏、播放页与对话页可用';
  aiKey.setAttribute('aria-label', aiKey.title);
  $('#demo-age').value = state.ageGroup;
  const sceneSelect = $('#demo-scene');
  if (sceneSelect) sceneSelect.value = play.scenePreviewValue();
  $('#voice-demo').disabled = ['recording', 'thinking', 'announcing'].includes(state.chat);
  const membership = membershipStatus(commerceState);
  $('#membership-demo-status').textContent = membership.expiresAt
    ? `当前：${membership.label} · ${new Date(membership.expiresAt).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })} 到期（演示）`
    : '当前：VIP未开通（演示）';
  const paywallPhase = state.paywall?.phase;
  $('#parent-purchase-preview').hidden = !['asking', 'renewing'].includes(paywallPhase);
  $('#parent-purchase-preview').textContent = isPaywallRenewal(state.paywall, membership) ? '模拟扫码续费 ↗' : '模拟扫码开通 ↗';
  $('#membership-tts').hidden = !state.paywall?.ttsText;
  $('#membership-tts').textContent = state.paywall ? `设备 TTS：${state.paywall.ttsText}` : '';
  updateDeviceShortcuts();
  publishDeviceStatus();
}

const QUICK_QUESTIONS = {
  story: ['刚才讲了什么', '再听一遍刚才那段', '快进 15 秒'],
  english: ['I like blue', '慢一点', '恐龙怎么说', '说中文'],
  home: ['为什么会打雷', '跟我练英语', '播放《西游记》', '吹蒲公英去种子旅行'],
};
const QUICK_LISTEN_MS = 850;
const quickQuestions = $('#quick-questions');
function syncQuickQuestions() {
  const inStory = ['album', 'story'].includes(state.mode) || (state.mode === 'chat' && state.chatReturn?.player);
  const group = state.chatSession.englishMode ? 'english' : inStory ? 'story' : 'home';
  if (quickQuestions.dataset.group !== group) {
    quickQuestions.dataset.group = group;
    quickQuestions.innerHTML = QUICK_QUESTIONS[group].map(query => `<button type="button">${query}</button>`).join('');
  }
  const disabled = system.unavailable() || !state.device.aiEnabled;
  for (const button of quickQuestions.children) button.disabled = disabled;
}
quickQuestions.addEventListener('click', event => {
  const query = event.target.closest('button')?.textContent;
  if (!QUICK_QUESTIONS[quickQuestions.dataset.group]?.includes(query) || system.blocked()) return;
  companion.dismiss();
  if (!canInvokeAIDialogue()) selectMode('home');
  if (state.chat === 'recording') voice.reset();
  startTalking(undefined, { input: 'text', manual: true });
  if (state.chat === 'recording') voiceDemoTimer = setTimeout(() => submitVoiceWords(query), QUICK_LISTEN_MS);
});

function updateDeviceShortcuts() {
  syncQuickQuestions();
  const { device, mode, overlay, paywall } = state;
  const unavailable = system.unavailable({ allowRestricted: true });
  const restricted = device.disabled || device.limitReached;
  const status = device.booting ? '正在开机…'
    : !device.powered ? '长按侧键开机后可切换'
    : device.locked ? '短按侧键解锁后可切换'
    : mode === 'bind' ? (state.bind.step === 'first-meet' ? '波波初次见面' : '完成设备绑定后可切换')
    : overlay ? '请先处理圆屏上的提示'
    : device.disabled ? '上课时间，仅可打开波波主页和朋友们'
    : device.limitReached ? '时长已用完，仅可打开波波主页和朋友们'
    : `当前 · ${paywall ? '会员提示' : modeLabels[mode]}`;
  const statusLabel = $('#device-state-label');
  if (statusLabel.textContent !== status) statusLabel.textContent = status;

  const activeMode = ['album', 'albums', 'catalog', 'recent', 'subscriptions'].includes(mode) ? 'bobo-stories'
    : mode === 'settings-list' ? 'bobo-settings'
    : mode === 'family-contacts' ? 'bobo-family'
    : ['bobo-growth', 'bobo-guests', 'bobo-wardrobe', 'companion-story'].includes(mode) ? 'home'
    : ['explore-tools', 'camera', 'play-blow', 'adventure-card', 'adventure-book', 'sound-collection', 'sound-card', 'sound-bean', 'sound-bean-book'].includes(mode) && state.playOrigin !== 'games' ? 'bobo-explore' : mode;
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
  activationControl.querySelector('[value="true"]').disabled = !state.device.activated;
  $('#demo-proactive').checked = state.device.proactiveEnabled;
  $('#demo-camera-enabled').checked = state.camera.enabled;
  $('#demo-disabled').checked = state.device.manualDisabled;
}

function releaseHold() {
  const hold = activeHold;
  activeHold = undefined;
  if (hold?.type === 'pointer' && hold.button.hasPointerCapture(hold.id)) hold.button.releasePointerCapture(hold.id);
  if (state.homeKeyHolding) {
    state.homeKeyHolding = false;
    renderScreens();
  }
}

function clearHold() {
  if (activeHold?.play) play.key('A', 'cancel');
  releaseHold();
  hardwarePress.cancel();
}

function rememberChatOrigin(origin = state.mode, originScreen) {
  saveScreenPositions();
  const snapshot = captureChatReturn(state, { mode: origin, scrollTop: $('.queue-scroll', originScreen || screen)?.scrollTop || 0 });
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
  if (state.mode === 'home') resetEnglishPractice();
  if (state.mode === 'story' && state.voiceAlbum) voice.restorePlayback(snapshot?.voiceReply || {});
  else voice.reset();
  syncModeControls();
  const album = playerAlbum(state.mode);
  if (state.pendingLock?.mode === state.mode) {
    // 到期已记账：让这一集自然播完，这里不打断。
  } else if (album && (state.players[state.mode].playing || state.players[state.mode].mediaStatus === 'loading') && blockedPlayback(album, { episodeIndex: state.players[state.mode].index, intent: { kind: 'player', mode: state.mode, autoplay: true }, source: '继续收听' })) {
    return;
  }
  if (snapshot?.player?.mediaStatus === 'loading') loadAudio(snapshot.mode, { autoplay: snapshot.player.resumeAfterLoad === true });
  renderScreens();
  syncStoryAudio();
  announce(`对话已结束，返回${modeLabels[state.mode]}`);
  $('.hardware-key').focus({ preventScroll: true });
}

function selectMode(requestedMode, { origin = state.mode, originScreen, autoplay = true, returning = false } = {}) {
  const mode = resolveDeviceMode(requestedMode);
  if (companion.active) return companion.dismiss();
  if (mode === 'companion-story' && readCompanion().highestStage < 3) return;
  if (mode === 'bobo-wardrobe' && !returning) {
    const progress = readCompanion();
    const targetId = isWishAffordable(progress) ? progress.wishOutfitId : progress.activeOutfit;
    const found = boboOutfits.findIndex(item => item.id === targetId);
    state.wardrobe = { index: found >= 0 ? found : 0, confirmId: null, earnId: null, boughtId: null, boughtPoints: 0 };
  }
  if (system?.blocked({ allowRestricted: canNavigateWhileRestricted(mode) })) return;
  if (mode === 'camera') return system.openCamera();
  if (mode === 'chat' && !state.device.aiEnabled) return system.showAiDisabled();
  cancelStoryReturn();
  if (mode === 'home') resetEnglishPractice();
  if (!Object.hasOwn(modeLabels, mode)) return;
  if (mode === 'album' && !state.albumTracks.length) return;
  if (origin !== mode && (mode.startsWith('play-') || mode === 'sound-bean')) {
    // A nested game or the bean book can return to a game that already has a parent.
    const parent = origin === 'chat' ? state.chatOrigin || 'home' : origin;
    if (!returning && parent !== mode && origin !== 'sound-bean-book') routeOrigins.set(mode, parent);
    state.playOrigin = routeOrigins.get(mode) || (mode === 'sound-bean' ? 'explore-tools' : 'home');
  }
  if (atlasModes.has(mode) && !returning && !atlasModes.has(origin) && !['sound-card', 'adventure-card'].includes(origin)) {
    state.soundOrigin = ['bobo-growth', 'sound-bean'].includes(origin) ? origin : 'explore-tools';
  }
  dismissPaywall({ render: false });
  if (mode === 'chat') rememberChatOrigin(origin, originScreen);
  else {
    if (origin === 'chat') resetEnglishPractice();
    if (mode !== 'story') state.chatReturn = null;
  }
  clearHold();
  closeQueues();
  clearFeedback();
  state.mode = mode;
  pausePlayers();
  syncModeControls();
  voice.reset();
  if (Object.hasOwn(state.players, mode)) {
    loadAudio(mode, { autoplay });
  }
  announce(`设备已切换到${modeLabels[mode]}`);
}

function startTalking(originScreen, { input = $('#voice-demo').value, manual = false, awaitingResume = false, directQuestion = false } = {}) {
  if (state.paywall || system?.blocked()) return;
  if (!state.device.aiEnabled) return system.showAiDisabled();
  if (!state.aiIntroSeen) acknowledgeVoiceIntroduction();
  state.homeKeyHolding = false;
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
  if (input === 'live') micInput.start(state.chatSession.englishMode ? 'en-US' : 'zh-CN');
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
  const activeContext = storyContext(state.chatReturn);
  const cleanChoice = String(query ?? '').trim().replace(/[\s\p{P}\p{S}]/gu, '');
  const hasStoryCtx = Boolean(activeContext);
  const inEnglish = Boolean(state.chatSession.englishMode);
  const normalizedQuery = /^(说|选|听|问)?(1|一|第一个|第一|一号)$/.test(cleanChoice)
    ? (hasStoryCtx ? '刚才讲了什么' : inEnglish ? 'Good morning!' : '为什么会打雷')
    : /^(说|选|听|问)?(2|二|第二个|第二|二号)$/.test(cleanChoice)
      ? (hasStoryCtx ? (activeContext.cue ? '再听一遍刚才那段' : '快退15秒') : inEnglish ? 'I like blue' : '我想听科普故事')
      : query;
  const result = resolveVoiceWords(normalizedQuery, { albums: settings.worldCollections.flatMap(item => item.albums), allowedAlbum,
    demos: settings.voiceDemos, age: normalizeAgeGroup(state.ageGroup), context: activeContext, pending,
    turns: state.chatSession.turns, englishMode: state.chatSession.englishMode, englishTopicIndex: state.chatSession.englishTopicIndex,
    lastEnglishPhrase: state.chatSession.lastEnglishPhrase });
  if (result.outcome === 'audio' && result.results?.length) {
    result.results = result.results.filter(album => allowedAlbum(album.id));
    if (!result.results.length) Object.assign(result, { outcome: 'talk', answer: whitelistNotice });
  }
  if (result.englishMode !== undefined && hasDeviceNetwork()) {
    state.chatSession.englishMode = result.englishMode;
    state.chatSession.englishTopicIndex = result.englishTopicIndex;
    state.chatSession.lastEnglishPhrase = result.englishMode ? (result.englishPhrase || state.chatSession.lastEnglishPhrase || '') : '';
  }
  if (result.outcome !== 'no-speech') state.chatSession.recommendation = null;
  if (result.answer && !result.command && !result.englishPhrase && !result.verbatim) {
    const progress = readCompanion();
    const stage = intimacyStage(progress.points, progress.bestFriendLocked);
    const guest = ipFriends.find(friend => friend.id === progress.activeGuest);
    const greeting = guest && !state.chatSession.turns.length ? guest.name + '陪着波波说，' : '';
    const familiar = stage >= 5 ? '铁哥们，' : stage === 4 ? '知心好友，' : stage === 3 ? '好搭档，' : stage === 2 ? '小伙伴，' : '';
    result.answer = addressChild(greeting + familiar + result.answer);
  }
  releaseVoice(result);
}

function submitVoiceDemo(id = $('#voice-demo').value) {
  if (state.chat !== 'recording') return;
  if (id === 'live') return micInput.finish();
  const demo = Object.hasOwn(settings.voiceDemos, id) && settings.voiceDemos[id];
  if (!demo) {
    voice.reset();
    return system.toast('换一句再试试吧');
  }
  if (['offline', 'timeout', 'no-speech', 'not-found'].includes(demo.outcome)) return releaseVoice(demo);
  submitVoiceWords(demo.query);
}

function runVoiceExample(id, originScreen) {
  if (!Object.hasOwn(settings.voiceDemos, id)) return;
  startTalking(originScreen, { input: id, manual: true });
  submitVoiceDemo(id);
}

function acknowledgeVoiceIntroduction() {
  state.aiIntroSeen = true;
  try { localStorage.setItem(aiIntroductionKey, 'seen'); } catch { /* Keep the acknowledgement for this visit. */ }
}

function chooseVoiceAlbum(album) {
  if (blockedPlayback(album, { intent: { kind: 'voice', albumId: album.id }, source: '语音找内容' })) return;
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

const aiShortcutModes = new Set(['home', 'album', 'story', 'chat']);
const canInvokeAIDialogue = () => aiShortcutModes.has(state.mode) && state.call.state === 'idle' && !state.overlay && !state.paywall;

const hardwarePress = createHardwarePress({
  delay: 260,
  onShortPress: () => {
    const wasHomeHold = state.homeKeyHolding;
    state.homeKeyHolding = false;
    if (activeHold?.immediate) {
      if (wasHomeHold) renderScreens();
      return;
    }
    if (!system.unavailable() && !state.paywall && play.key('A', 'press')) {
      play.key('A', 'release');
      return;
    }
    if (system.aiShort()) return;
    if (!canInvokeAIDialogue()) return;
    if (state.chat === 'recording') return submitVoiceDemo();
    startTalking(activeHold?.button.closest('.round-screen'));
  },
  onLongPressStart: () => {
    if (!canInvokeAIDialogue()) return;
    startTalking(activeHold?.button.closest('.round-screen'), { manual: true });
  },
  onLongPressEnd: () => {
    state.homeKeyHolding = false;
    if (!state.paywall && state.chat === 'recording') submitVoiceDemo();
    else renderScreens();
  },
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
  resetEnglishPractice();
}

function resetEnglishPractice() {
  state.chatSession.englishMode = false;
  state.chatSession.englishTopicIndex = 0;
  state.chatSession.lastEnglishPhrase = '';
}

function restoreStory() {
  if (!state.chatReturn?.player) return;
  state.chatReturn.player.playing = true;
  state.chatReturn.player.resumeAfterLoad = true;
  returnFromChat();
}

function beginAIPress(hold) {
  if (state.mode === 'bind' && state.bind.step === 'qr') {
    if (!state.device.network) system.handleAction('bind-reconnect');
    else system.promptBindQr();
    return;
  }
  if (state.mode === 'bind' && state.bind.step === 'first-meet') {
    acknowledgeVoiceIntroduction();
    system.finishFirstMeet({ silent: true });
    if (system.beforeAI()) { renderScreens(); return; }
    state.homeKeyHolding = true;
    activeHold = hold;
    renderScreens();
    hardwarePress.start();
    return;
  }
  if (!state.overlay && !state.paywall && companion.dismiss()) return;
  if (!system.unavailable() && !state.paywall && play.holdsA() && play.key('A', 'press')) {
    activeHold = { ...hold, play: true };
    return;
  }
  const allowAKeyHere = aiShortcutModes.has(state.mode);
  if (!allowAKeyHere) return;
  if (system.beforeAI({ allowPlay: Object.hasOwn(playLabels, state.mode) })) return;
  activeHold = hold;
  if (state.mode === 'home' && !state.overlay && !state.paywall && state.device.aiEnabled) {
    play.dismissHomeHints();
    state.homeKeyHolding = true;
    renderScreens();
  }
  if (!state.overlay && ['speaking', 'announcing'].includes(state.chat)) {
    activeHold.immediate = true;
    startTalking(hold.button.closest('.round-screen'));
  }
  hardwarePress.start();
}

window.addEventListener('storage', (event) => {
  if (event.key === null || event.key === companionKey || (event.key === setupKey && state.mode === 'chat')) renderScreens();
});
document.addEventListener('change', (event) => {
  if (event.target?.id === 'demo-scene') play.setScenePreview(event.target.value);
});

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
  hasTrackAudio: () => Boolean(voiceStories[currentTrack('album')?.id]?.src),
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
  onSosLocationRefresh: () => publishDeviceStatus(true, true),
  getLocationName: () => reportedLocation?.name || '阳光幼儿园',
  onWhitelistChange() {
    if (state.pendingLock && !allowedAlbum(state.pendingLock.albumId)) state.pendingLock = null;
    if (state.mode === 'albums' && !state.whitelist.categories.includes(currentCollection().id) && state.whitelist.enabled) {
      state.mode = 'catalog';
    }
    const restricted = Object.entries(state.players).some(([mode, player]) =>
      (player.playing || player.mediaStatus === 'loading') && !allowedAlbum(playerAlbum(mode)?.id));
    if (restricted) {
      pausePlayers();
      return system.toast(whitelistNotice);
    }
    renderScreens();
  },
  onCameraAsk(result, origin) {
    if (!state.device.aiEnabled) return system.showAiDisabled();
    if (state.mode !== 'chat') selectMode('chat', { origin });
    startTalking(undefined, { input: 'text', manual: true, directQuestion: true });
    releaseVoice({ outcome: 'talk', query: result.followUp, answer: result.followUpAnswer[normalizeAgeGroup(state.ageGroup)] });
  },
  onCameraPracticeWord(result, origin) {
    if (!state.device.aiEnabled) return system.showAiDisabled();
    if (state.mode !== 'chat') selectMode('chat', { origin });
    const age = normalizeAgeGroup(state.ageGroup);
    const word = result.shortEnglish || result.english;
    const bilingual = ['0-3', '3-6'].includes(age);
    const phrase = `It is ${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}!`;
    const guide = bilingual ? `这是${result.label}，跟我读一遍！` : `Great! Can you make a sentence with "${word}"?`;
    state.chatSession.englishMode = true;
    state.chatSession.lastEnglishPhrase = phrase;
    startTalking(undefined, { input: 'text', manual: true, directQuestion: true });
    releaseVoice({
      outcome: 'talk',
      query: `练单词 ${word}`,
      answer: `${phrase} ${guide}`,
      englishMode: true,
      englishPhrase: phrase,
      englishGuide: guide,
      englishBilingual: bilingual,
      englishRate: englishRateForAge(age),
    });
  },
  onCameraStory: (result, origin) => startAlbum({ albumId: result.albumId, origin, source: '拍照识图推荐' }),
  onPlayB: () => !state.paywall && !companion.active && !system.unavailable() && play.key('B', 'press'),
  onSettingsClose: () => { if (state.storyReturnPending === state.chatReturn && state.chatReturn?.player && state.mode === 'chat' && state.chat === 'answered') restoreStory(); },
  onFirstMeetDone: () => acknowledgeVoiceIntroduction(),
  onFirstMeetTalk: () => {
    if (!state.device.aiEnabled) return system.showAiDisabled();
    acknowledgeVoiceIntroduction();
    startTalking();
  },
  loadAudio, startBedtime, endListening: () => bedtime.end(false), leaveBedtimeIntro: bedtime.leaveIntro, openStories: () => selectMode('catalog'),
  playVoiceMessage: playDeviceVoice, stopVoicePlayback, cancelVoiceInboxRecording });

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
  system?.syncCamera?.();
  if (document.hidden) {
    cancelRecording();
    if (state.mode === 'chat' && ['recording','thinking','speaking','announcing'].includes(state.chat)) voice.reset();
    screenNarrator.stopSpeech();
    adventureAudio?.pause();
    recordListeningTick(null);
    storyAudio.reportPlayed();
  }
  play.sync();
  if (document.hidden) companion.sync();
  else renderScreens();
});

function factoryReset() {
  clearFactoryData();
  state.whitelist = readWhitelist(deviceWhitelistKey);
  bedtime.cancel();
  Object.assign(state.device, { aiEnabled: true, proactiveEnabled: true, disabled: false, disabledUntil: null, manualDisabled: false, autoLock: false, volume: 70 });
  Object.assign(state.camera, { enabled: true, phase: 'idle', origin: null });
  state.ageGroup = normalizeAgeGroup(null);
  state.schedule = null;
  state.scheduleFiredOn = null;
  scheduleWaitingForMembership = undefined;
  state.focusPlan = null;
  state.aiIntroSeen = false;
  state.voiceMessage = null;
  state.voicePlaying = null;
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

// Mouse drag scrolling on subpage lists (back navigation is unified on physical side key B).
document.addEventListener('pointerdown', (event) => {
  const screen = event.target.closest?.('.round-screen');
  if (!screen || isChildPage(screen) || !event.isPrimary || event.button !== 0 || event.target.closest('input')
    || state.paywall || system.unavailable({ allowRestricted: canNavigateWhileRestricted(screen.dataset.mode) })) return;
  const scroller = event.pointerType === 'mouse' && event.target.closest('.queue-scroll');
  if (!scroller) return;
  const target = event.target.closest('button') || scroller || screen;
  pageDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, mode: screen.dataset.mode,
    scroller, top: scroller.scrollTop || 0, axis: null };
  target.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove', (event) => {
  if (pageDrag?.id !== event.pointerId) return;
  const dx = event.clientX - pageDrag.x;
  const dy = event.clientY - pageDrag.y;
  if (!pageDrag.axis && Math.hypot(dx, dy) > 8) pageDrag.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'horizontal' : 'vertical';
  if (pageDrag.axis === 'vertical' && pageDrag.scroller) {
    event.preventDefault();
    pageDrag.scroller.scrollTop = pageDrag.top - dy;
  }
});
document.addEventListener('pointerup', (event) => {
  if (pageDrag?.id !== event.pointerId) return;
  const drag = pageDrag;
  pageDrag = undefined;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.axis && Math.hypot(dx, dy) <= 8) return;
  suppressCatalogClick = true;
  setTimeout(() => { suppressCatalogClick = false; }, 0);
});
['pointercancel', 'lostpointercapture'].forEach((name) => document.addEventListener(name, (event) => {
  if (pageDrag?.id === event.pointerId) pageDrag = undefined;
}));

function updatePlayerProgress() {
  if (state.overlay || !state.device.powered || state.device.locked) return;
  const mode = screen.dataset.mode;
  if (!Object.hasOwn(state.players, mode) || state.players[mode].queueOpen || state.players[mode].mediaStatus !== 'ready' || state.paywall) return;
  const slider = $('.progress-input', screen);
  if (!slider) return;
  const player = state.players[mode];
  const track = currentTrack(mode);
  $('.elapsed', screen).textContent = formatTime(player.elapsed);
  $('.progress-current', screen).setAttribute('stroke-dashoffset', 100 - player.elapsed / track.duration * 100);
  slider.value = player.elapsed;
  slider.setAttribute('aria-valuetext', `${formatTime(player.elapsed)} / ${formatTime(track.duration)}`);
}

document.addEventListener('click', (event) => {
  if (event.target.closest?.('#parent-purchase-preview')) {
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
    if (!state.device.powered || state.device.locked || state.overlay || state.paywall) return;
    stopVoicePlayback();
    state.voiceThread = readVoiceThread().messages;
    state.overlay = { type: 'voice-inbox' };
    return renderScreens();
  }
  if (voiceAction === 'voice-inbox-play') {
    const message = state.voiceThread.find((item) => item.id === actionButton.dataset.id);
    if (!message) return;
    playDeviceVoice(message);
    return;
  }
  if (voiceAction === 'voice-inbox-reply') {
    // 已由 pointerdown / pointerup 按住说话处理，防止单击直接假发语音。
    return;
  }
  if (voiceAction === 'factory-reset-answer' && state.overlay?.type === 'factory-reset-confirm') {
    const payload = state.overlay.payload;
    if (Number(actionButton.dataset.value) === payload.a * payload.b) {
      state.overlay = null;
      return factoryReset();
    }
    payload.wrong = true;
    announce('答案不对，请重试');
    return renderScreens();
  }
  const pageButton = event.target.closest?.('button[data-child-page]');
  if (pageButton) return selectChildPage(pageButton.closest('.round-screen'), pageButton.dataset.childPage);
  const collectionButton = event.target.closest?.('button[data-collection-id]');
  if (collectionButton) {
    if (!system.blocked()) selectCollection(collectionButton.dataset.collectionId, collectionButton.dataset.collectionOrigin || 'catalog');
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
  if (action === 'companion-story-play') return companion.toggleStory(actionButton.dataset.storyId || 'star-letter');
  if (action === 'demo-grant-energy') {
    demoGrantEnergy(30);
    return system.toast('演示：获得 ⚡ +30 能量');
  }
  if (action === 'demo-idle-3' || action === 'demo-idle-6') {
    const days = action === 'demo-idle-3' ? 3 : 6;
    const res = demoSimulateIdleDays(days);
    if (res.locked) return system.toast(`闲置 ${days} 天：铁哥们永久保级，零衰减！`, '', 2600);
    if (!res.pointsLost) return system.toast(`闲置 ${days} 天：在 3 天宽限期内，未衰减`, '', 2400);
    const stageLabel = companionStages[res.afterStage - 1];
    return system.toast(`闲置 ${days} 天：亲密 -${res.pointsLost}（${stageLabel} · 互动×2找回）`, '', 2800);
  }
  if (play.action(action, actionButton.dataset)) return;
  if (action === 'explore-seed') return play.openBlow('flower');
  if (action === 'demo-games') return selectMode('games');
  if (action === 'settings-bedtime-info') return system.toast('可在家长 App「我的」中修改晚安仪式');
  if (action === 'companion-feed') {
    const result = feedCompanion();
    if (!result.ok) return system.toast(result.reason === 'daily-limit' ? '波波今天吃饱啦，明天再喂吧' : '喂波波需要 5 点能量，去听故事或花园玩吧！');
    voiceOutput.unlockCue();
    voiceOutput.cue();
    if (result.reunited) {
      narrateOnScreen(`欢迎回来，我们又变回${companionStages[result.stage - 1]}啦！`);
    } else if (!result.promoted) {
      narrateOnScreen(result.wasRecovering ? '啊呜！能量真甜，我们一下子又变熟啦！' : '啊呜！能量真甜，我更喜欢你啦！');
    }
    return system.toast(result.wasRecovering ? `⚡ -5 · 进度 +${result.pointsDelta}（×2找回！）` : `⚡ -5 · 关系进度 +${result.pointsDelta}`);
  }
  if (action === 'wardrobe-open-wish') {
    const idx = boboOutfits.findIndex(item => item.id === actionButton.dataset.outfit);
    state.wardrobe = { index: idx >= 0 ? idx : 0, confirmId: null, earnId: null, boughtId: null, boughtPoints: 0 };
    return selectMode('bobo-wardrobe', { returning: true });
  }
  if (action === 'wardrobe-prev' || action === 'wardrobe-next') {
    const step = action === 'wardrobe-next' ? 1 : -1;
    state.wardrobe.index = (state.wardrobe.index + step + boboOutfits.length) % boboOutfits.length;
    return renderScreens();
  }
  if (action === 'wardrobe-equip') {
    const outfit = boboOutfits.find(item => item.id === actionButton.dataset.outfit);
    if (!outfit) return;
    if (!equipOutfit(outfit.id).ok) return;
    narrateOnScreen(outfit.quip || `穿上${outfit.name}啦！`);
    return system.toast(`已穿戴 · ${outfit.name}`);
  }
  if (action === 'wardrobe-buy-open') {
    state.wardrobe.confirmId = actionButton.dataset.outfit;
    return renderScreens();
  }
  if (action === 'wardrobe-buy-confirm') {
    const outfit = boboOutfits.find(item => item.id === actionButton.dataset.outfit);
    if (!outfit) return;
    const res = unlockOutfit(outfit.id);
    if (!res.ok) {
      state.wardrobe.confirmId = null;
      state.wardrobe.earnId = outfit.id;
      setWishOutfit(outfit.id);
      renderScreens();
      return system.toast(`还差 ${outfit.cost - readCompanion().energy} 点能量`);
    }
    voiceOutput.unlockCue();
    voiceOutput.cue();
    state.wardrobe.confirmId = null;
    state.wardrobe.boughtId = outfit.id;
    state.wardrobe.boughtPoints = res.pointsDelta || 0;
    if (!res.promoted) narrateOnScreen(outfit.quip || `换到${outfit.name}啦！`);
    return renderScreens();
  }
  if (action === 'wardrobe-go-home') {
    state.wardrobe.confirmId = state.wardrobe.earnId = state.wardrobe.boughtId = null;
    return selectMode('home');
  }
  if (action === 'wardrobe-earn-open') {
    const id = actionButton.dataset.outfit;
    setWishOutfit(id);
    state.wardrobe.earnId = id;
    return renderScreens();
  }
  if (action === 'earn-listen') {
    state.wardrobe.earnId = null;
    const recentPlayable = personalLibrary.recent.find(entry => {
      const alb = findAlbum(entry.albumId);
      return alb && canPlay(alb);
    });
    const fallbackAlbum = findAlbum('science-why') || settings.worldCollections.flatMap(c => c.albums).find(alb => canPlay(alb));
    const targetId = recentPlayable?.albumId || fallbackAlbum?.id;
    if (targetId) return startAlbum({ albumId: targetId, resume: Boolean(recentPlayable), origin: 'bobo-wardrobe', source: '去赚能量' });
    return selectMode('catalog');
  }
  if (action === 'earn-explore') {
    state.wardrobe.earnId = null;
    return selectMode('explore-tools', { origin: 'bobo-wardrobe' });
  }
  if (action === 'earn-chat') {
    state.wardrobe.earnId = null;
    return selectMode('chat', { origin: 'bobo-wardrobe' });
  }
  if (action === 'companion-outfit') {
    const outfit = boboOutfits.find(item => item.id === actionButton.dataset.outfit);
    if (!outfit) return;
    const result = unlockOutfit(outfit.id);
    if (!result.ok) return system.toast(`还差 ${outfit.cost - readCompanion().energy} 点能量，去听故事或花园玩吧！`);
    if (result.newlyUnlocked) narrateOnScreen(outfit.quip || `穿上${outfit.name}啦！`);
    return system.toast(`已穿戴 · ${outfit.name}`);
  }
  if (action === 'companion-guest') {
    const id = actionButton.dataset.guest;
    if (!setActiveGuest(id).ok) return system.toast('吹种子去旅行，就能邀请这位朋友');
    const guest = ipFriends.find(friend => friend.id === id);
    return system.toast(guest ? `已请${guest.name}来主屏做客！` : '波波陪着你');
  }
  if (action === 'guest-album') {
    return openTravelAlbum(actionButton.dataset.albumId);
  }
  if (action === 'adventure-open') {
    const progress = readCompanion();
    const id = actionButton.dataset.card;
    const targetCard = adventureCard(id);
    if (!progress.seedTravels.includes(id)) {
      return system.toast(`去波波的花园吹种子，有机会遇见${targetCard?.name || '这位朋友'}哦`);
    }
    state.activeAdventureCard = targetCard;
    if (state.activeAdventureCard) selectMode('adventure-card');
    return;
  }
  if (action === 'adventure-replay') {
    const card = state.activeAdventureCard;
    if (card.homeland) return narrateOnScreen(card.greeting, { rate: card.rate });
    adventureAudio?.pause();
    adventureAudio = new Audio(`./assets/play-theatre/${card.id}.m4a`);
    adventureAudio.volume = state.device.volume / 100;
    adventureAudio.play().catch(() => {});
    return;
  }
  if (action === 'adventure-album') {
    const { albumId } = state.activeAdventureCard;
    return openTravelAlbum(albumId);
  }
  if (action === 'sound-open') {
    const card = soundCards.find(item => item.id === actionButton.dataset.card);
    if (!card) return;
    if (!readCompanion().cards.includes(card.id)) {
      return system.toast(card.kind === 'knowledge' ? '去波波的花园拍照识物，点亮这张知识卡' : '去波波的书房听相关故事，发现新声音');
    }
    state.activeSoundCard = card;
    selectMode('sound-card');
    narrateOnScreen(card.narration + ' ' + card.english);
    return;
  }
  if (action === 'sound-explain' && state.activeSoundCard) return narrateOnScreen(state.activeSoundCard.narration + ' ' + state.activeSoundCard.english);
  if (action === 'story-return') return restoreStory();
  if (action === 'continue-unlocked') return continueUnlocked();
  if (action === 'paywall-free-stories') {
    dismissPaywall({ render: false });
    return selectMode('catalog');
  }
  if (action === 'factory-reset') {
    const pairs = [[3, 4], [4, 6], [3, 7], [6, 5]];
    const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
    const answer = a * b;
    const choices = [answer - 2, answer, answer + 3].sort((x, y) => x - y);
    state.overlay = { type: 'factory-reset-confirm', payload: { a, b, choices, wrong: false } };
    announce('恢复出厂需家长确认，请回答屏幕上算式');
    return renderScreens();
  }
  if (action === 'reset-membership-demo') {
    dismissPaywall({ render: false });
    state.pendingLock = null;
    commerce.reset();
    renderScreens();
    return announce('已重置会员与家长提醒演示');
  }
  if (action === 'voice-example') return runVoiceExample(actionButton.dataset.demoId, actionButton.closest('.round-screen'));
  if (action === 'voice-lang-mode') {
    const targetEn = actionButton.dataset.lang === 'en';
    if (Boolean(state.chatSession.englishMode) === targetEn) return;
    const wasRecording = state.chat === 'recording';
    const wasTyping = Boolean(state.voiceReply?.typing || state.voiceReply?.unavailable);
    state.chatSession.englishMode = targetEn;
    state.chatSession.englishTopicIndex = 0;
    state.chatSession.lastEnglishPhrase = '';
    state.chatSession.recommendation = null;
    voiceOutput.stop();
    if (wasRecording) {
      clearVoiceInput();
      if (!wasTyping && $('#voice-demo').value === 'live' && hasDeviceNetwork()) {
        micInput.start(targetEn ? 'en-US' : 'zh-CN');
      }
      renderScreens();
    } else {
      voice.reset();
      if (targetEn) {
        const age = normalizeAgeGroup(state.ageGroup);
        if (age === '0-3' || age === '3-6') {
          const phrase = age === '0-3' ? 'Hi! Apple!' : "Hi! Let's practice English! Good morning!";
          const guide = age === '0-3' ? '嗨！一起来磨耳朵读单词吧！' : '嗨！按住右上按键，跟我一起读英语吧！';
          state.chatSession.lastEnglishPhrase = phrase;
          voiceOutput.speakSequence([{ text: phrase, lang: 'en-US', rate: englishRateForAge(age) }, { text: guide, lang: 'zh-CN', rate: 1.0 }]);
        } else {
          const phrase = "Hi! Let's speak English together! What would you like to talk about?";
          state.chatSession.lastEnglishPhrase = phrase;
          voiceOutput.speak(phrase, undefined, undefined, { lang: 'en-US', rate: englishRateForAge(age) });
        }
      } else voiceOutput.speak('好呀，我们用中文聊吧！');
    }
    return system.toast(targetEn ? '已切换至 ABC 英语陪练' : '已切回中文对话');
  }
  if (action === 'voice-exit-english') {
    resetEnglishPractice();
    voice.reset();
    return system.toast('已切回中文');
  }
  if (action === 'voice-suggestion') {
    if (!state.aiIntroSeen) acknowledgeVoiceIntroduction();
    if (state.chat !== 'recording') startTalking(undefined, { input: 'text', manual: true });
    return submitVoiceWords(actionButton.dataset.prompt);
  }
  if (action === 'voice-intro-confirm') {
    acknowledgeVoiceIntroduction();
    return startTalking();
  }
  if (action === 'voice-camera') {
    if (state.mode !== 'chat') selectMode('chat', { origin: state.mode });
    return system.openCamera();
  }
  if (action === 'explore-camera' || action === 'explore-camera-object') return system.openCamera('object');
  if (action === 'explore-camera-word') return system.openCamera('word');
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
    if (album && state.voiceReply.results?.some((result) => result.id === album.id)) chooseVoiceAlbum(album);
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
    return startAlbum({ albumId: actionButton.dataset.albumId, episodeId: actionButton.dataset.episodeId, resume: !actionButton.dataset.episodeId, origin });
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
  if (state.overlay || state.paywall || !state.device.powered || state.device.locked) return;
  const queue = event.target.closest?.('.round-screen[data-view="queue"]');
  if (queue && ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    const items = $$('.queue-track', queue);
    const index = items.indexOf(event.target.closest?.('.queue-track'));
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : Math.max(0, Math.min(items.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
    items[next]?.focus();
    return;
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

$('#media-scenario').addEventListener('change', (event) => { mediaScenario = event.target.value; });
function showScene(scene) {
  if (!SHOWCASE_SCENES.has(scene)) return;
  mediaScenario = $('#media-scenario').value = 'normal';
  refreshDeviceMembership(true);
  if (scene === 'story') startAlbum({ albumId: 'classics-west', episodeId: 'classics-west-episode-01' });
  if (scene === 'english') runVoiceExample('english-start');
  if (scene === 'bean') selectMode('sound-bean');
  if (scene === 'seed') selectMode('play-blow');
  if (scene === 'sos') system.startSOS();
  if (scene === 'vip') startAlbum({ albumId: 'classics-under-sea', episodeId: 'classics-under-sea-episode-03' });
}

window.addEventListener('message', (event) => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  const message = event.data;
  const type = message?.type;
  if (type === 'device-showcase') return showScene(message.scene);
  if (type === 'device-presentation') {
    document.documentElement.classList.toggle('presentation-mode', message.enabled === true);
    if (message.enabled) $('.demo-panel').open = false;
    return;
  }
  if (type === 'device-status-request') return publishDeviceStatus(true);
  if (type === 'device-location-request') return publishDeviceStatus(true, true);
  if (system.handleMessage(message)) return;
  if (type === 'cast-album') {
    const requestedAlbum = findAlbum(message.albumId);
    if (!requestedAlbum) {
      postReview({ type: 'device-cast-rejected', reason: '这个专辑已下架，请选择其他内容。' });
      return;
    }
    if (message.episodeId != null && !requestedAlbum.episodes.some(episode => episode.id === message.episodeId)) {
      postReview({ type: 'device-cast-rejected', reason: '找不到所选分集，请重新选集。' });
      return;
    }
    if (!state.device.activated || !state.device.network || system.unavailable()) {
      const reason = !state.device.activated ? '请先绑定设备。'
        : !state.device.powered ? '波波当前未开机，请先打开设备。'
        : !state.device.network ? '波波流量年卡已过期，请先充值续费后再投播。'
        : state.device.locked ? '请先用侧面按键解锁设备。'
        : state.device.disabled ? '设备处于上课禁用时段。'
        : state.device.limitReached ? '今天的使用时长已用完。'
        : state.mode === 'bind' ? '设备正在完成绑定，请稍后重试。'
        : '设备正在执行其他操作，请返回设备首页后重试。';
      postReview({ type: 'device-cast-rejected', reason });
      return;
    }
    // M11：家长主动投播拥有最高优先级，直接无视内容白名单放行播放
    selectMode('bobo-stories');
    startAlbum({ albumId: message.albumId, episodeId: message.episodeId, resume: true, autoplay: readDevicePreferences().autoPlay, origin: 'bobo-stories', source: '家长端投播', bypassWhitelist: true });
    return;
  }
  if (type === 'review-scenario-change') {
    if (SHOWCASE_SCENES.has(message.scene)) {
      companion.dismiss();
      dismissPaywall({ render: false });
      system.prepareShowcase(message.scene !== 'setup');
    } else selectMode('home');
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
    const localTrack = Boolean(voiceStories[track?.id]?.src);
    if (bedtimeTrack && !localTrack) {
      player.playing = false;
      bedtime.end(false);
      return;
    }
    const position = localTrack && storyAudio.position(track.id);
    if (localTrack && !Number.isFinite(position)) return;
    const prevElapsed = player.elapsed;
    const prevPos = player.lastAudioPos;
    if (localTrack) {
      player.elapsed = Math.floor(position);
      player.lastAudioPos = position;
    }
    const audioAdvanced = !localTrack || !Number.isFinite(prevPos) || position > prevPos + 0.05 || player.elapsed !== prevElapsed;
    if (state.device.volume > 0 && album && audioAdvanced && !(localTrack && storyAudio.hasEnded(track.id))) {
      const listenAward = recordListeningTick(track, player.elapsed);
      if (listenAward?.energyDelta > 0) notifyEnergyGain(listenAward);
      if (!localTrack) noteHeardSecond(album.id, track, player.elapsed);
    }
    if (bedtimeTrack || (localTrack && !storyAudio.hasEnded(track.id))) {
      if (player.elapsed % 5 === 0 && !(localTrack && storyAudio.hasEnded(track.id))) {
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
const indexedAlbums = settings.worldCollections.flatMap(group => group.albums).map(album => ({
  title: album.title, numbers: album.episodes.filter(track => voiceStories[track.id]).map(track => track.number),
})).filter(album => album.numbers.length);
$('#voice-story-count').textContent = `支持片段问答与回放的本地示范 · ${indexedAlbums.length} 部`;
$('#voice-story-guide').textContent = indexedAlbums.map(album => `《${album.title}》第${album.numbers.join('、')}集`).join('，');
$('#voice-demo').value = settings.voice.defaultOutcome;
system.boot(undefined, { instant: initialBinding === 'bound' });
