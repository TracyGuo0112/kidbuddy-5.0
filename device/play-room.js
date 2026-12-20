import { renderScreenHeader } from './utility-view.js';
import { createNarrator } from './narration.js';
import { createFamilyPlay } from './play-family.js';
import { createMagicPlay } from './play-magic.js';
import { createWeatherPlay } from './play-weather.js';
import { createSoundBeans } from './sound-bean.js';
import { deviceControlsKey, readControls, saveControl } from '../shared/device-controls.js';
import { guardDate } from '../shared/guard-activity.js';
import { isQuietHours } from './weather-environment.js';

const MAX_DAILY_IDLE_OFFERS = 3;
const idleDelayMs = 15000;
const idleCooldownMs = 180000;

const games = [
  ['play-blow', '种子旅行', '🌱', '#526ccd'],
  ['play-secret', '声音盲盒', '💌', '#b45d70'],
];
export const playLabels = { ...Object.fromEntries(games.map(([mode, title]) => [mode, title])), 'sound-bean': '调音瓶', 'sound-bean-book': '声音豆图鉴' };

export function renderPlayRoom() {
  const tiles = games.map(([mode, title, symbol, color]) => `<button type="button" data-mode="${mode}" style="--tile:${color}"><span aria-hidden="true">${symbol}</span>${title}</button>`).join('');
  return `<section class="play-room" aria-label="陪你玩">${renderScreenHeader('陪你玩')}<div class="play-tiles">${tiles}</div></section>`;
}

export function createPlayRoom({ state, render, navigate, goBack, toast, companionBusy, openAlbum }) {
  let audio;
  let current;
  const { speak, speakSequence, stopSpeech } = createNarrator(() => state.device.volume);
  function tone(frequency, duration = .16, type = 'sine', volume = .12) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || !state.device.volume) return;
    audio ||= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const source = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    source.type = type;
    source.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0001, volume * state.device.volume / 100), now + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    source.connect(gain).connect(audio.destination);
    source.start(now);
    source.stop(now + duration);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
  }
  const context = { state, render, navigate, goBack, toast, speak, speakSequence, stopSpeech, tone };
  const magic = createMagicPlay({ ...context, openAlbum });
  const family = createFamilyPlay(context);
  const beans = createSoundBeans(context);
  const weather = createWeatherPlay({ state, render });
  const owners = { 'sound-bean': beans, 'sound-bean-book': beans, 'play-blow': magic, 'play-secret': family };
  let homeSince = 0;
  let unsavedIdleOffer;
  const available = () => state.device.activated && state.device.powered && !state.device.booting && !state.device.shuttingDown
    && !state.device.locked && !state.device.disabled && !state.device.limitReached && !state.overlay && !state.paywall && !document.hidden
    && state.call.state === 'idle' && !state.listeningSession?.introVisible;

  function sync() {
    magic.syncRoute();
    if (state.device.proactiveEnabled === false) {
      magic.dismissHint();
      beans.dismissHint();
    }
    const next = available() && (owners[state.mode] || state.mode === 'home') ? state.mode : null;
    if (current === next) return;
    const previous = current;
    current = next;
    if (previous === 'home') {
      magic.dismissHint();
      beans.dismissHint();
    } else if (previous) {
      stopSpeech();
      owners[previous].leave(previous);
    }
    if (next === 'home') homeSince = Date.now();
    else if (next) owners[next].enter(next);
  }

  function action(name, data) {
    if (!available()) return false;
    if (name.startsWith('bean-')) return beans.action(name, data);
    if (name.startsWith('magic-')) return magic.action(name, data);
    if (name.startsWith('familyplay-')) return family.action(name, data);
    return false;
  }

  function tick() {
    family.tick();
    beans.tick(false);
    magic.tick();
    if (current !== 'home' || !available() || companionBusy() || state.voicePlaying || state.listeningSession) return;
    if (state.device.proactiveEnabled === false || isQuietHours() || family.homeHint() || magic.homeHint() || beans.homeHint()) return;
    const now = Date.now();
    if (now - Math.max(homeSince, state.device.lastActivity || 0) < idleDelayMs) return;
    const date = guardDate();
    const lastIdleOffer = unsavedIdleOffer || readControls(deviceControlsKey).idleOffers;
    const count = lastIdleOffer?.date === date ? lastIdleOffer.count : 0;
    if (count >= MAX_DAILY_IDLE_OFFERS || now - (lastIdleOffer?.at || 0) < idleCooldownMs) return;
    const offered = count % 2 ? magic.offerIdle() : beans.offerIdle() || magic.offerIdle();
    if (offered) {
      // 触发闲置邀约后顺延息屏计时，避免 15s 刚开口很快撞上 30s 自动息屏。
      state.device.lastActivity = now;
      const offer = { date, count: count + 1, at: now };
      unsavedIdleOffer = saveControl(deviceControlsKey, 'idleOffers', offer) ? null : offer;
    }
  }

  return {
    sync, action, tick, openBlow: magic.openScene,
    handleBack: () => owners[current]?.handleBack?.() || false,
    holdsA: () => false,
    view(mode) {
      return owners[mode]?.view(mode) || '';
    },
    dismissHomeHints() {
      beans.dismissHint();
      magic.dismissHint();
    },
    setScenePreview: weather.setPreview,
    scenePreviewValue: weather.previewValue,
    key(key, phase) {
      if (key === 'B') return false;
      // 主屏按右上橙色 A 键永远优先进入 AI 对话，不再被主动触达气泡劫持；触达气泡仅点屏进入。
      if (current === 'home') return false;
      return owners[current]?.key(key, phase) || false;
    },
    homeGreetingPending: () => false,
    homeFace: weather.homeFace,
    homeCostume: weather.homeCostume,
    homeTag: weather.homeTag,
    homeHint: () => current === 'home' ? weather.homeAtmosphere() + family.homeHint() + (beans.homeHint() || magic.homeHint()) : '',
  };
}
