import { readCompanion } from '../shared/growth-ledger.js';
import { renderScreenHeader } from './utility-view.js';
import { renderCollectionTabs } from './companion-view.js';
import { beanColors, beanRecipes, readBeanEvents, syncBeans } from '../shared/sound-bean.js';
import { createBeanRound } from './sound-bean-round.js';

const button = (action, body, label, extra = '') =>
  `<button type="button" data-action="bean-${action}" aria-label="${label}" ${extra}>${body}</button>`;
const paint = (c) => beanColors[c]?.[1] || '#bec9b7';
const ball = (c) => `<i class="bean-ball" style="--bead:${paint(c)}" aria-hidden="true"></i>`;
const art = (r) => (r.id === 'red-blue' ? '<img src="./assets/sound-beans/fire-engine.webp" alt="">' : r.icon);
const bottleHeader = (rightHtml = '') => renderScreenHeader('调音瓶', { rightHtml });
const time = (n) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');

export function beanBottle(colors = ['red', 'blue'], mixing = false) {
  return `<span class="bean-bottle ${mixing ? 'whirling' : ''}" aria-hidden="true"><i class="bean-cork"></i><i class="bean-neck"></i><i class="bean-flask"></i><span class="bean-contents">${colors.map(ball).join('')}</span></span>`;
}

export function createSoundBeans({ state, render, navigate, toast, speak, stopSpeech, tone }) {
  let mode = null,
    card = null,
    bookStory = false,
    hint = false,
    homeSince = null,
    lastOffer = -Infinity,
    wasOnline = false;
  let bookFx = null;
  let bottleSnapshot;
  let openingHomePress = false;
  function progress() {
    const el = document.querySelector('#device-screen .bean-playback'),
      a = round.audio;
    if (!el || !a) return;
    const seconds = a.currentTime || 0,
      duration = Number.isFinite(a.duration) ? a.duration : 0;
    el.querySelector('progress').value = duration ? seconds / duration : 0;
    el.querySelector('time').textContent = time(seconds) + ' / ' + time(duration);
  }
  function colorChanged(color) {
    const el = document.querySelector('#device-screen .bean-camera');
    el?.style.setProperty('--ring', paint(color));
  }
  function update(full = true) {
    if (!mode) return;
    if (full) {
      render();
    } else progress();
  }
  const round = createBeanRound({ state, update, colorChanged, speak, stopSpeech, tone });
  const active = () =>
    Boolean(
      mode &&
        state.mode === mode &&
        state.device.powered &&
        !state.device.locked &&
        !state.device.disabled &&
        !state.device.limitReached &&
        !state.overlay &&
        !state.paywall,
    );
  function stopBookFx() {
    if (bookFx) {
      bookFx.pause();
      bookFx = null;
    }
  }
  function enter(next) {
    mode = next;
    card = null;
    bookStory = false;
    hint = false;
    homeSince = null;
    if (next === 'sound-bean') {
      if (bottleSnapshot) round.restore(bottleSnapshot);
      else round.start();
      bottleSnapshot = null;
    }
  }
  function leave() {
    if (mode === 'sound-bean' && state.mode === 'sound-bean-book') {
      bottleSnapshot = { model: round.model, sample: round.camera.kind === 'sample' ? round.camera.color : null };
    } else if (!['sound-bean', 'sound-collection', 'sound-bean-book', 'adventure-book', 'sound-card', 'adventure-card'].includes(state.mode)) bottleSnapshot = null;
    openingHomePress = false;
    mode = null;
    card = null;
    bookStory = false;
    round.stop();
    stopBookFx();
  }
  function fallbackView() {
    if (!state.camera.enabled)
      return `<section class="bean-scene bean-center" aria-label="相机已关闭">${bottleHeader()}<span class="bean-symbol">📷</span><h3>相机休息啦</h3><p>请爸妈打开拍照权限</p></section>`;
    const waiting = round.camera.kind === 'loading';
    return `<section class="bean-scene bean-center" aria-label="选择取色方式">${bottleHeader()}${beanBottle([])}<h3>${waiting ? '打开相机中…' : '用颜色球来调音'}</h3>${button('demo', '🎨 选颜色调音', '用颜色球调音', 'class="bean-cta"')}${waiting ? '' : button('retry', '打开相机', '重试摄像头', 'class="bean-link"')}</section>`;
  }
  function captureView(m) {
    if (!state.camera.enabled || !['sample', 'live'].includes(round.camera.kind)) return fallbackView();
    const demo = round.camera.kind === 'sample',
      c = round.camera.color,
      colorName = beanColors[c]?.[0] || '',
      slots = [0, 1].map((i) => (m.colors[i] ? ball(m.colors[i]) : '<i class="bean-slot"></i>')).join('');
    const swatches = Object.entries(beanColors)
      .map(([id, [name, hex]]) =>
        button(
          'color',
          '',
          name + '色',
          `data-color="${id}" class="bean-swatch" style="--bead:${hex}" aria-pressed="${id === c}"`,
        ),
      )
      .join('');
    const stepText = m.colors.length && !m.drop ? '抓第 2 个颜色' : m.colors.length === 2 ? '抓第 2 个颜色' : '抓第 1 个颜色';
    const modeSwitch = !m.drop
      ? (demo
          ? '<button type="button" class="utility-action-right" data-action="bean-retry" aria-label="切到真实相机" title="切换实景相机">📷</button>'
          : '<button type="button" class="utility-action-right" data-action="bean-demo" aria-label="切回颜色球" title="切换颜色球">🎨</button>')
      : '';
    return `<section class="bean-camera ${demo ? 'bean-demo' : ''}" style="--ring:${paint(c)}" aria-label="${demo ? '颜色球取色' : '真实取景'}">
      <div class="bean-preview"></div><div class="bean-halo"></div>${bottleHeader(modeSwitch)}
      <small class="bean-stage-label">${stepText}</small>
      ${button('capture', `<b>${c === 'dark' ? '抓夜空' : colorName ? `抓${colorName}光` : '抓颜色'}</b>`, '拍下中心颜色', 'class="bean-reticle"')}
      ${m.drop ? `<span class="bean-falling" style="--offset:${m.colors.length === 1 ? '-8cqw' : '8cqw'}">${ball(m.colors.at(-1))}</span>` : ''}
      ${demo ? `<div class="bean-palette">${swatches}</div>` : ''}
      <div class="bean-tray" aria-label="已收集${m.colors.length}种颜色">${slots}</div></section>`;
  }
  function reward(m) {
    const r = m.recipe,
      first = m.award.fresh,
      hidden = r.id === 'dark',
      show = m.phase === 'reward';
    const character =
      hidden || ['blue-blue', 'blue-white', 'green-white'].includes(r.id)
        ? './assets/bobo-bedtime.webp'
        : r.id === 'red-blue'
          ? './assets/sound-beans/fire-bobo.webp'
          : './assets/bobo-front-idle.webp';
    const badgeText = [
      first ? (hidden ? '✨ 隐藏彩蛋' : `新收集 ${m.award.count}/15`) : '声音豆图鉴',
      m.award.energyDelta > 0 ? `⚡ +${m.award.energyDelta}` : '',
    ].filter(Boolean).join(' · ');
    const againBtn = show ? '<button type="button" class="utility-action-right" data-action="bean-again" aria-label="再调一瓶" title="再调一瓶">↻</button>' : '';
    return `<section class="bean-scene bean-result ${show ? 'settled' : 'revealing'}" aria-label="${r.name}">${bottleHeader(againBtn)}
      <div class="bean-reward-badge" role="img" aria-label="${r.name}">${art(r)}</div>
      <img class="bean-fed" src="${character}" alt="波波吸收了声音能量">
      <h3>${r.name}</h3><span class="bean-reward-count">${badgeText}</span>
      ${show ? button('story', '▶ 听故事', '听《' + r.story + '》', 'class="bean-cta"') : ''}</section>`;
  }
  function player(r) {
    const a = round.audio,
      playing = a && !a.paused,
      seconds = a?.currentTime || 0,
      duration = Number.isFinite(a?.duration) ? a.duration : 0;
    return `<section class="bean-scene bean-playback" aria-label="声音豆故事播放器">${renderScreenHeader('故事试听')}<span class="bean-track-art">${art(r)}</span><h3>${r.story}</h3>
      <progress max="1" value="${duration ? seconds / duration : 0}"></progress><time>${time(seconds)} / ${time(duration)}</time>
      ${button('toggle', playing ? 'Ⅱ' : '▶', playing ? '暂停故事' : '播放故事', 'class="bean-player-key"')}${round.model.storyError ? '<span>轻点重试</span>' : ''}</section>`;
  }
  function bookView() {
    const events = readBeanEvents(),
      unlocked = new Set(events.map((e) => e.recipe)),
      count = [...unlocked].filter((k) => k !== 'dark').length;
    if (card) {
      return `<section class="bean-scene bean-detail">${renderScreenHeader('声音豆详情')}<span class="bean-detail-art">${art(card)}</span>
        <h3>${card.name}</h3><div class="bean-detail-colors">${card.colors.map(ball).join('')}</div>
        <div class="bean-detail-actions">${button('foley', '♫', '重听拟音')}${button('story', '▶', '听《' + card.story + '》')}</div></section>`;
    }
    const tile = (r) => {
      const open = unlocked.has(r.id);
      const label = open ? r.name : (r.id === 'dark' ? '隐藏彩蛋未解锁，点击查看线索' : '声音豆未解锁，点击查看解锁方式');
      return `<button type="button" class="${open ? 'is-unlocked' : 'is-locked'}" data-action="bean-card" data-id="${r.id}" aria-label="${label}"><span>${open ? art(r) : '?'}</span></button>`;
    };
    return `<section class="bean-scene bean-book">${renderScreenHeader('探索图鉴')}${renderCollectionTabs('beans')}<p>${count}/15 · ⚡ ${readCompanion().energy}</p><div class="bean-book-scroll queue-scroll"><div class="bean-tiles">${beanRecipes.slice(0, 15).map(tile).join('')}</div><div class="bean-night-slot"><small>✨ 隐藏彩蛋</small>${tile(beanRecipes.at(-1))}</div></div></section>`;
  }
  function view(requested) {
    if (!mode) return '';
    const model = round.model;
    if (model?.phase === 'story') return player(model.recipe);
    if (requested === 'sound-bean-book') return bookView();
    if (!model) return '';
    if (model.phase === 'capture') {
      queueMicrotask(() => {
        if (active()) round.camera.attach(document.querySelector('#device-screen .bean-preview'));
      });
      return captureView(model);
    }
    if (model.phase === 'mix') {
      return `<section class="bean-scene bean-mix" style="--turn:${model.shakes}" aria-label="合成声音豆">${bottleHeader()}<div class="bean-orbit"></div>${button('mix', beanBottle(model.colors, true), '晃动调音瓶', 'class="bean-mix-target"')}<h3>摇一摇瓶子！</h3><div class="bean-beats">${[1, 2, 3].map((n) => `<i class="${n <= model.shakes ? 'lit' : ''}"></i>`).join('')}</div></section>`;
    }
    return reward(model);
  }
  function handleBack() {
    if (mode === 'sound-bean' && round.model?.phase === 'story') {
      round.endStory();
    } else if (mode === 'sound-bean-book' && bookStory) {
      round.stop();
      bookStory = false;
    } else if (mode === 'sound-bean-book' && card) {
      stopBookFx();
      card = null;
    } else return false;
    render();
    return true;
  }
  function openStory() {
    stopBookFx();
    if (mode === 'sound-bean-book' && card) {
      const event = readBeanEvents().find((e) => e.recipe === card.id);
      if (!event) return;
      round.selectRecipe(card, { event });
      bookStory = true;
    }
    round.startStory();
  }
  function action(name, data = {}) {
    if (!name?.startsWith('bean-')) return false;
    if (name === 'bean-invite' && state.mode === 'home' && hint) {
      dismissHint();
      navigate('sound-bean');
      return true;
    }
    if (!active()) return true;
    const m = round.model;
    if (name === 'bean-card' && mode === 'sound-bean-book') {
      if (readBeanEvents().some((e) => e.recipe === data.id)) {
        card = beanRecipes.find((r) => r.id === data.id);
        render();
      } else {
        toast?.(data.id === 'dark' ? '去调音瓶在暗处抓一抓夜空，解锁隐藏彩蛋吧' : '去波波的花园打开调音瓶，抓两种颜色试试');
      }
    } else if (name === 'bean-foley' && card) {
      stopBookFx();
      bookFx = new Audio('./assets/sound-beans/' + card.id + '-fx.m4a');
      bookFx.volume = state.device.volume / 100;
      bookFx.play().catch(() => {});
    } else if (name === 'bean-story' && (card || m?.phase === 'reward')) openStory();
    else if (name === 'bean-again') { round.start(); render(); }
    else if (name === 'bean-toggle' && m?.phase === 'story') round.replay();
    else if (name === 'bean-mix') round.mix();
    else if (name === 'bean-capture') round.capture();
    else if (m?.phase === 'capture' && state.camera.enabled && !m.drop) {
      if (name === 'bean-demo') round.camera.useSample('red');
      if (name === 'bean-retry') round.camera.start();
      if (name === 'bean-color' && round.camera.kind === 'sample') {
        if (data.color === round.camera.color) round.capture();
        else round.camera.useSample(data.color);
      }
    }
    return true;
  }
  function key(key, phase) {
    if (!active() || key !== 'A') return false;
    if (openingHomePress) {
      if (phase === 'release' || phase === 'cancel') openingHomePress = false;
      return true;
    }
    if (phase !== 'release') return true;
    const m = round.model;
    if (m?.phase === 'story') round.replay();
    else if (mode === 'sound-bean-book') {
      if (card) openStory();
    } else if (m?.phase === 'capture') {
      if (state.camera.enabled && ['loading', 'unavailable', 'off'].includes(round.camera.kind))
        round.camera.useSample('red');
      else round.capture();
    } else if (m?.phase === 'mix') round.mix();
    else if (m?.phase === 'reward') openStory();
    return true;
  }
  function eligible() {
    const d = state.device;
    return (
      state.mode === 'home' &&
      d.activated &&
      d.powered &&
      !d.locked &&
      !d.disabled &&
      !d.limitReached &&
      !state.overlay &&
      !state.paywall &&
      state.camera.enabled &&
      !document.hidden
    );
  }
  function dismissHint() {
    const was = hint;
    hint = false;
    homeSince = null;
    if (was && state.mode === 'home') render();
  }
  function offerIdle() {
    if (!eligible() || hint) return false;
    const now = Date.now();
    if (homeSince === null) homeSince = now;
    if (now - Math.max(homeSince, state.device.lastActivity || 0) < 12000 || now - lastOffer < 600000) return false;
    hint = true;
    lastOffer = now;
    render();
    speak('声音魔法瓶空啦！帮我找两种颜色，调一颗声音豆吧！');
    return true;
  }
  function tick(allowOffer = false) {
    const online = Boolean(state.device.network && state.device.activated && state.device.powered);
    if (online && !wasOnline) syncBeans();
    wasOnline = online;
    if (mode) {
      round.cameraPolicy();
      round.setVolume();
    }
    if (!eligible()) {
      if (hint) dismissHint();
      homeSince = null;
    } else {
      homeSince ??= Date.now();
      if (allowOffer) offerIdle();
    }
  }
  function homeKey(key, phase) {
    if (!hint || !eligible() || key !== 'A') return false;
    if (phase === 'press') {
      openingHomePress = true;
      action('bean-invite');
    }
    return true;
  }
  return {
    enter,
    leave,
    handleBack,
    view,
    action,
    key,
    tick,
    offerIdle,
    dismissHint,
    homeKey,
    homeHint: () =>
      hint && eligible() ? button('invite', beanBottle(), '打开彩虹调音瓶子', 'class="bean-home-hint"') : '',
  };
}
