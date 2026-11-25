import { renderScreenHeader } from './utility-view.js';
import { createNarrator } from './narration.js';
import { createFamilyPlay } from './play-family.js';
import { createMagicPlay } from './play-magic.js';
import { createWeatherPlay } from './play-weather.js';
import { createSoundBeans } from './sound-bean.js';
import { createTheatrePlay } from './play-theatre.js';
import { deviceControlsKey, readControls, saveControl } from '../shared/device-controls.js';
import { guardDate } from '../shared/guard-activity.js';

const MAX_DAILY_IDLE_OFFERS = 4;
const idleCooldownMs = 180000;

const games = [
  ['play-blow', '吹气魔法', '🫧', '#526ccd'],
  ['play-weather', '天气彩蛋', '🌦️', '#437e96'],
  ['play-habit', '习惯挑战', '🪥', '#38785e'],
  ['play-secret', '声音盲盒', '💌', '#b45d70'],
  ['play-theatre', '互动剧场', '🦕', '#5a8650'],
  ['play-props', '职业道具', '🚀', '#8c63aa'],
];
export const playLabels = { ...Object.fromEntries(games.map(([mode, title]) => [mode, title])), 'sound-bean': '彩虹调音瓶子', 'sound-bean-book': '声音豆图鉴' };

export function renderPlayRoom() {
  const tiles = games.map(([mode, title, symbol, color]) => `<button type="button" data-mode="${mode}" style="--tile:${color}"><span aria-hidden="true">${symbol}</span>${title}</button>`).join('');
  return `<section class="play-room" aria-label="陪你玩">${renderScreenHeader('陪你玩')}<div class="play-tiles">${tiles}</div></section>`;
}

export function createPlayRoom({ state, render, navigate, goBack, toast, companionBusy, openAlbum }) {
  let audio;
  let current;
  const { speak, stopSpeech } = createNarrator(() => state.device.volume);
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
  const context = { state, render, navigate, goBack, toast, speak, stopSpeech, tone };
  const magic = createMagicPlay({ ...context, openAlbum });
  const family = createFamilyPlay(context);
  const theatre = createTheatrePlay(context);
  const beans = createSoundBeans(context);
  const weather = createWeatherPlay({ ...context, openCake: () => magic.openScene('cake') });
  const owners = { 'sound-bean': beans, 'sound-bean-book': beans, 'play-blow': magic, 'play-weather': weather, 'play-habit': family, 'play-secret': family, 'play-theatre': theatre, 'play-props': theatre };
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
      weather.dismissHint();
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
    if (name.startsWith('weather-')) return weather.action(name, data);
    if (name.startsWith('magic-')) return magic.action(name, data);
    if (name.startsWith('familyplay-')) return family.action(name, data);
    if (name.startsWith('theatre-')) return theatre.action(name, data);
    return false;
  }

  function tick() {
    family.tick();
    beans.tick(false);
    magic.tick();
    if (current !== 'home' || !available() || companionBusy() || state.voicePlaying || state.listeningSession) return;
    if (!magic.homeHint() && !beans.homeHint()) weather.tickHome();
    if (state.device.proactiveEnabled === false || family.homeHint() || weather.hasHint() || magic.homeHint() || beans.homeHint()) return;
    const now = Date.now();
    if (now - Math.max(homeSince, state.device.lastActivity || 0) < 30000) return;
    const date = guardDate();
    const lastIdleOffer = unsavedIdleOffer || readControls(deviceControlsKey).idleOffers;
    const count = lastIdleOffer?.date === date ? lastIdleOffer.count : 0;
    if (count >= MAX_DAILY_IDLE_OFFERS || now - (lastIdleOffer?.at || 0) < idleCooldownMs) return;
    const offered = count % 2 ? magic.offerIdle() : beans.offerIdle() || magic.offerIdle();
    if (offered) {
      const offer = { date, count: count + 1, at: now };
      unsavedIdleOffer = saveControl(deviceControlsKey, 'idleOffers', offer) ? null : offer;
    }
  }

  return {
    sync, action, tick, openBlow: magic.openScene,
    handleBack: () => owners[current]?.handleBack?.() || false,
    holdsA: () => current === 'play-blow' || theatre.holdsA(),
    view(mode) {
      const content = owners[mode]?.view(mode) || '';
      if (['play-habit', 'play-secret', 'play-props', 'play-theatre'].includes(mode)) {
        return content + renderScreenHeader(playLabels[mode]);
      }
      return content;
    },
    key(key, phase) {
      if (key === 'B') return current === 'play-habit' && family.key(key, phase);
      if (current === 'home' && key === 'A' && phase === 'press') return weather.key(key, phase) || beans.homeKey(key, phase) || magic.key(key, phase);
      return owners[current]?.key(key, phase) || false;
    },
    homeGreetingPending: () => current === 'home' && (weather.hasHint() || weather.needsGreeting()),
    homeFace: weather.homeFace,
    homeTag: weather.homeTag,
    homeHint: () => current === 'home' ? family.homeHint() + (weather.homeHint() || beans.homeHint() || magic.homeHint()) : '',
  };
}
