import { chapters, endings, propRoles } from './play-theatre-story.js';

export const theatreEndingsKey = 'kidbuddy.play-theatre-endings.v1';
const roleIds = Object.keys(propRoles);
const effects = { fire: 'siren', doctor: 'pulse', space: 'rocket' };
const effectFiles = new Set(Object.values(effects));
const keyedButton = (key, label, action, icon = '') =>
  `<button type="button" data-action="theatre-${action}" class="island-key island-key-${key.toLowerCase()}"><b>${key}</b><span>${label}</span><i aria-hidden="true">${icon}</i></button>`;
const exitButton = (label = '返回玩法') => `<button type="button" class="island-exit" data-action="theatre-back">${label}</button>`;
const badge = (icon, kind) => `<div class="island-picture island-picture-${kind}" aria-hidden="true"><span>${icon}</span></div>`;

export function createTheatrePlay({ state, render, navigate, tone }) {
  const clips = new Map();
  let mode = '';
  let chapter = 'shore';
  let stage = 'cover';
  let role = null;
  let cursor = 0;
  let display = '';
  let holdingPulse = false;
  let lastB = null;
  let currentAudio;
  let reminderTimer, advanceTimer, playbackTimer;
  let collected = new Set();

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
    reminderTimer = setTimeout(() => play('remind'), 6000);
    advanceTimer = setTimeout(() => choose(0), 11000);
  }

  function runScene(id) {
    clearWait();
    silence();
    chapter = id;
    const scene = chapters[id];
    if (scene) {
      stage = 'narrating';
      scene.choices.forEach(([next]) => preload(next));
      play(id, { end: showChoices, fallbackMs: 6500 });
    } else {
      stage = 'ending';
      collected.add(id);
      try { localStorage.setItem(theatreEndingsKey, JSON.stringify([...collected])); }
      catch { /* The collection stays available for this visit. */ }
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
    lastB = null;
    holdingPulse = false;
    render();
  }

  function selectRole(id) {
    if (!roleIds.includes(id)) return;
    silence();
    role = id;
    cursor = roleIds.indexOf(id);
    lastB = null;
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

  function readCollection() {
    try {
      const saved = JSON.parse(localStorage.getItem(theatreEndingsKey) || '[]');
      if (Array.isArray(saved)) collected = new Set(saved.filter(id => Object.hasOwn(endings, id)));
    } catch { /* The collection stays available for this visit. */ }
  }

  function storyView() {
    const scene = chapters[chapter] || endings[chapter];
    let content;
    if (stage === 'cover') {
      content = `${badge('🦕', 'shore')}<h3>恐龙岛大冒险</h3><p>跟着脚印，去找岛上的新朋友</p>
        <button class="island-main" type="button" data-action="theatre-start">A · 出发</button>${exitButton()}`;
    } else if (stage === 'choose') {
      content = `<div class="island-steps" aria-hidden="true"><i></i><i class="${chapter === 'shore' ? '' : 'is-on'}"></i></div>
        <h3>${chapter === 'shore' ? '往哪边走？' : '你会怎么做？'}</h3>
        <div class="island-choices">${scene.choices.map(([, label, icon], index) => keyedButton(index ? 'B' : 'A', label, index ? 'b' : 'a', icon)).join('')}</div>
        ${exitButton()}`;
    } else if (stage === 'ending') {
      content = `${badge(scene.icon, 'ending')}<h3>${scene.title}</h3>
        <p>已解锁 ${collected.size} / 4 个结局</p>
        <button class="island-main" type="button" data-action="theatre-start">A · 再探一次</button>${exitButton()}`;
    } else {
      content = `${badge(scene.icon, chapter)}<h3>${scene.title}</h3><p>${scene.caption}</p>
        <button class="island-main" type="button" data-action="theatre-next">A · 选路线</button>${exitButton()}`;
    }
    return `<section class="island-stage island-story island-${stage}" aria-label="分支剧场"><div class="island-sky" aria-hidden="true"></div><div class="island-content">${content}</div></section>`;
  }

  function propView() {
    if (!role) return `<section class="island-stage island-wardrobe" aria-label="职业道具"><div class="island-content"><h3>今天当什么？</h3>
      <div class="island-role-list">${roleIds.map((id, index) => `<button type="button" data-action="theatre-role" data-role="${id}" class="${cursor === index ? 'is-current' : ''}" aria-label="${propRoles[id].tool}"><i aria-hidden="true">${propRoles[id].icon}</i><strong>${propRoles[id].name}</strong></button>`).join('')}</div>
      <p>B 换一个 · A 选中</p>${exitButton()}</div></section>`;

    const prop = propRoles[role];
    const caption = display === 'effect' ? prop.effect : display === 'dispatch' ? prop.dispatch
      : role === 'doctor' ? '按住 A 键听听小熊的心跳' : '双击 B 键回到首页';
    return `<section class="island-stage island-instrument island-${role} ${display ? 'instrument-active' : ''}" aria-label="${prop.tool}">
      <div class="island-content"><h3>${prop.tool}</h3><div class="instrument-face" aria-hidden="true"><i></i><span>${prop.icon}</span></div>
      <p class="instrument-caption" aria-live="polite">${caption}</p>
      <div class="island-prop-keys">${keyedButton('A', prop.primary, 'effect')}${keyedButton('B', prop.secondary, 'dispatch')}</div>
      ${exitButton('换道具')}</div></section>`;
  }

  function back() {
    if (mode === 'play-props' && role) showProps();
    else navigate('games');
  }

  function action(name, dataset = {}) {
    if (!mode || !name.startsWith('theatre-')) return false;
    switch (name) {
      case 'theatre-back': back(); break;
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
    if (!mode || !['A', 'B'].includes(key)) return false;
    if (mode === 'play-props' && role) {
      if (key === 'A') {
        if (phase === 'press') useProp(true);
        if (phase !== 'press' && holdingPulse) resetEffect();
      } else if (phase === 'release') {
        const now = performance.now();
        if (lastB !== null && now - lastB < 420) navigate('home');
        else { lastB = now; dispatch(); }
      }
      return true;
    }
    if (phase !== 'release') return true;
    if (mode === 'play-props') {
      if (key === 'A') selectRole(roleIds[cursor]);
      else { cursor = (cursor + 1) % roleIds.length; render(); }
    } else if (stage === 'choose') choose(key === 'A' ? 0 : 1);
    else if (key === 'B') back();
    else if (stage === 'narrating') showChoices();
    else runScene('shore');
    return true;
  }

  return {
    view: next => next === 'play-theatre' ? storyView() : next === 'play-props' ? propView() : '',
    action, key,
    enter(next) {
      if (!['play-props', 'play-theatre'].includes(next)) return;
      mode = next;
      stage = 'cover';
      chapter = 'shore';
      role = null;
      cursor = 0;
      readCollection();
      if (next === 'play-theatre') ['shore', 'remind'].forEach(preload);
    },
    leave(previous) {
      if (!mode || previous !== mode) return;
      clearWait();
      silence();
      holdingPulse = false;
      lastB = null;
      mode = '';
    },
  };
}
