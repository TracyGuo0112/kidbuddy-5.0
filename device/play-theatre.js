import { chapters, endings, propRoles, remindNarration } from './play-theatre-story.js';
import { renderScreenHeader } from './utility-view.js';

import { readCompanion, recordTheatreEnding } from '../shared/growth-ledger.js';
export { theatreEndingsKey } from '../shared/growth-ledger.js';
const roleIds = Object.keys(propRoles);
const effects = { fire: 'siren', doctor: 'pulse', space: 'rocket' };
const effectFiles = new Set(Object.values(effects));
const roleIcons = {
  fire: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="24" width="38" height="22" rx="5" fill="#f04e45"/><path d="M46 28h7l5 8v10H46Z" fill="#ff7369"/><rect x="49" y="31" width="6" height="6" rx="1.5" fill="#d9f3ff"/><rect x="13" y="18" width="24" height="5" rx="2.5" fill="#ffde6b"/><circle cx="20" cy="48" r="6" fill="#2c3340"/><circle cx="20" cy="48" r="2.5" fill="#e6edf5"/><circle cx="48" cy="48" r="6" fill="#2c3340"/><circle cx="48" cy="48" r="2.5" fill="#e6edf5"/><circle cx="38" cy="21" r="4" fill="#63b3ff"/></svg>',
  doctor: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 14v13a12 12 0 0 0 24 0V14" fill="none" stroke="#53d6a9" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="14" r="3.5" fill="#ffffff"/><circle cx="44" cy="14" r="3.5" fill="#ffffff"/><path d="M32 39v6a9 9 0 0 0 18 0v-4" fill="none" stroke="#85f0cb" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="36" r="7" fill="#fff5b8" stroke="#53d6a9" stroke-width="3.5"/><circle cx="50" cy="36" r="2.5" fill="#f06767"/></svg>',
  space: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8c11 8 15 20 14 33H18C17 28 21 16 32 8Z" fill="#eef4ff"/><path d="M25 14h14c-2-3-4.5-5-7-6-2.5 1-5 3-7 6Z" fill="#ff6b6b"/><circle cx="32" cy="27" r="6.5" fill="#59b5ff" stroke="#2c4e82" stroke-width="2.5"/><path d="M18 35l-7 9 9-1Zm28 0 7 9-9-1Z" fill="#ff844b"/><path d="M26 42h12l-6 14Z" fill="#ffdf5d"/></svg>',
};
const keyedButton = (label, action, icon = '', style = 'a') =>
  `<button type="button" data-action="theatre-${action}" class="island-key island-key-${style}"><span>${label}</span>${icon ? `<i aria-hidden="true">${icon}</i>` : ''}</button>`;
const badge = (icon, kind) => `<div class="island-picture island-picture-${kind}" aria-hidden="true"><span>${icon}</span></div>`;

export function createTheatrePlay({ state, render, goBack, tone, speak, stopSpeech }) {
  const clips = new Map();
  let mode = '';
  let chapter = 'shore';
  let stage = 'cover';
  let role = null;
  let cursor = 0;
  let display = '';
  let holdingPulse = false;
  let currentAudio;
  let reminderTimer, advanceTimer, playbackTimer;
  let reward;

  function preload(id) {
    if (!clips.has(id)) {
      const url = new URL(`../assets/play-theatre/${id}.${effectFiles.has(id) ? 'wav' : 'm4a'}`, import.meta.url);
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = url;
      clips.set(id, audio);
    }
    return clips.get(id);
  }

  function silence() {
    clearTimeout(playbackTimer);
    stopSpeech();
    if (!currentAudio) return;
    currentAudio.onended = currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio.loop = false;
    currentAudio = null;
  }

  function play(id, { end, loop = false, fallbackMs = 4500 } = {}) {
    silence();
    const audio = currentAudio = preload(id);
    const finish = () => {
      if (currentAudio !== audio) return;
      silence();
      end?.();
    };
    audio.volume = Math.max(0, Math.min(1, (state.device.volume ?? 70) / 100));
    audio.currentTime = 0;
    audio.loop = loop;
    audio.onended = finish;
    // Browsers can reject autoplay for a story launched by the paired phone.
    const unavailable = () => {
      if (currentAudio !== audio || loop) return;
      clearTimeout(playbackTimer);
      playbackTimer = setTimeout(finish, fallbackMs);
    };
    audio.onerror = unavailable;
    audio.play().catch(unavailable);
  }

  function clearWait() {
    clearTimeout(reminderTimer);
    clearTimeout(advanceTimer);
  }

  function showChoices() {
    if (stage !== 'narrating' || mode !== 'play-theatre') return;
    silence();
    stage = 'choose';
    render();
    reminderTimer = setTimeout(() => speak(remindNarration), 6000);
    advanceTimer = setTimeout(() => choose(0), 11000);
  }

  function runScene(id) {
    clearWait();
    silence();
    chapter = id;
    const scene = chapters[id];
    if (scene) {
      stage = 'narrating';
      scene.choices.forEach(([next]) => { if (endings[next]) preload(next); });
      speak(scene.narration, showChoices);
    } else {
      stage = 'ending';
      reward = recordTheatreEnding(id);
      play(id);
    }
    render();
  }

  function choose(index) {
    if (stage !== 'choose' || mode !== 'play-theatre') return;
    tone(index ? 523 : 659, .1, 'sine', .12);
    runScene(chapters[chapter].choices[index][0]);
  }

  function showProps() {
    silence();
    role = null;
    display = '';
    holdingPulse = false;
    render();
  }

  function selectRole(id) {
    if (!roleIds.includes(id)) return;
    silence();
    role = id;
    cursor = roleIds.indexOf(id);
    display = '';
    holdingPulse = false;
    preload(effects[id]);
    preload(id + '-dispatch');
    if (id === 'space') preload('launch');
    render();
  }

  function resetEffect() {
    silence();
    display = '';
    holdingPulse = false;
    render();
  }

  function useProp(held = false) {
    if (!role) return;
    holdingPulse = role === 'doctor' && held;
    display = 'effect';
    const effect = effects[role];
    const pulsePreview = role === 'doctor' && !held;
    const begin = () => play(effect, { end: resetEffect, loop: holdingPulse || pulsePreview });
    if (role === 'space') play('launch', { end: begin, fallbackMs: 500 });
    else begin();
    if (role === 'doctor') {
      navigator.vibrate?.([35, 140, 25]);
      // A tap previews two beats; the hardware key can be held indefinitely.
      if (pulsePreview) playbackTimer = setTimeout(resetEffect, 1600);
    }
    render();
  }

  function dispatch() {
    if (!role) return;
    holdingPulse = false;
    display = 'dispatch';
    tone(role === 'space' ? 990 : 770, .09, 'sine', .09);
    play(role + '-dispatch', { end: resetEffect });
    render();
  }

  function storyView() {
    const scene = chapters[chapter] || endings[chapter];
    let title = '恐龙岛大冒险';
    let content;
    if (stage === 'cover') {
      content = `${badge('🦕', 'shore')}<p>跟着脚印，去找岛上的新朋友</p>
        <button class="island-main" type="button" data-action="theatre-start">出发！</button>`;
    } else if (stage === 'choose') {
      title = chapter === 'shore' ? '往哪边走？' : '你会怎么做？';
      content = `<div class="island-steps" aria-hidden="true"><i></i><i class="${chapter === 'shore' ? '' : 'is-on'}"></i></div>
        <div class="island-choices">${scene.choices.map(([, label, icon], index) => keyedButton(label, index ? 'b' : 'a', icon, index ? 'b' : 'a')).join('')}</div>`;
    } else if (stage === 'ending') {
      title = scene.title;
      content = `${badge(scene.icon, 'ending')}
        <div class="island-badges"><span>🏆 ${readCompanion().theatreEndings.length}/4</span><span>❤️ +${reward.pointsDelta}</span><span>⚡ +${reward.energyDelta}</span></div>
        <button class="island-main" type="button" data-action="theatre-start">再探一次</button>`;
    } else {
      title = scene.title;
      content = `${badge(scene.icon, chapter)}<p>${scene.caption}</p>
        <button class="island-main" type="button" data-action="theatre-next">选路线</button>`;
    }
    return `<section class="island-stage island-story island-${stage}" aria-label="互动剧场"><div class="island-sky" aria-hidden="true"></div>${renderScreenHeader(title)}<div class="island-content">${content}</div></section>`;
  }

  function propView() {
    if (!role) return `<section class="island-stage island-wardrobe" aria-label="职业道具">
      ${renderScreenHeader('今天当什么？')}
      <div class="island-content">
        <div class="island-role-list">${roleIds.map((id, index) => `<button type="button" data-action="theatre-role" data-role="${id}" class="${cursor === index ? 'is-current' : ''}" aria-label="${propRoles[id].tool}"><i aria-hidden="true">${roleIcons[id]}</i><strong>${propRoles[id].name}</strong></button>`).join('')}</div>
      </div></section>`;

    const prop = propRoles[role];
    const caption = display === 'effect' ? prop.effect : display === 'dispatch' ? prop.dispatch
      : role === 'doctor' ? '按住听听小熊的心跳' : '点亮它，开始执勤吧！';
    return `<section class="island-stage island-instrument island-${role} ${display ? 'instrument-active' : ''}" aria-label="${prop.tool}">
      ${renderScreenHeader(prop.tool)}
      <div class="island-content">
        <button type="button" class="instrument-face" data-action="theatre-effect" aria-label="${prop.primary}"><i></i><span>${roleIcons[role]}</span></button>
        <p class="instrument-caption" aria-live="polite">${caption}</p>
        <div class="island-prop-keys">${keyedButton(prop.primary, 'effect', '', 'a')}${keyedButton(prop.secondary, 'dispatch', '', 'b')}</div>
      </div></section>`;
  }

  function handleBack() {
    if (mode !== 'play-props' || !role) return false;
    showProps();
    return true;
  }

  function action(name, dataset = {}) {
    if (!mode || !name.startsWith('theatre-')) return false;
    switch (name) {
      case 'theatre-back': goBack(); break;
      case 'theatre-start': if (mode === 'play-theatre') runScene('shore'); break;
      case 'theatre-next': showChoices(); break;
      case 'theatre-a': choose(0); break;
      case 'theatre-b': choose(1); break;
      case 'theatre-role': if (mode === 'play-props') selectRole(dataset.role); break;
      case 'theatre-effect': useProp(); break;
      case 'theatre-dispatch': dispatch(); break;
      default: return false;
    }
    return true;
  }

  function key(key, phase) {
    if (!mode || key !== 'A') return false;
    if (mode === 'play-props' && role) {
      if (phase === 'press') useProp(true);
      if (phase !== 'press' && holdingPulse) resetEffect();
      return true;
    }
    if (phase !== 'release') return true;
    if (mode === 'play-props') selectRole(roleIds[cursor]);
    else if (stage === 'choose') choose(0);
    else if (stage === 'narrating') showChoices();
    else runScene('shore');
    return true;
  }

  return {
    view: next => next === 'play-theatre' ? storyView() : next === 'play-props' ? propView() : '',
    action, key, handleBack,
    holdsA: () => mode === 'play-props' && role === 'doctor',
    enter(next) {
      if (!['play-props', 'play-theatre'].includes(next)) return;
      mode = next;
      stage = 'cover';
      chapter = 'shore';
      role = null;
      cursor = 0;
      reward = null;
    },
    leave(previous) {
      if (!mode || previous !== mode) return;
      clearWait();
      silence();
      holdingPulse = false;
      mode = '';
    },
  };
}
