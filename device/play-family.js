import { appendVoiceMessage, readVoiceThread } from '../shared/voice-thread.js';
import { clipSource, discardClip, familySignalPrefix, habitRequestKey, habitResultKey, habits, listSignals, makePlayId, readFamilyItem, recordPlayClip, sampleSignalUrl, saveClip, saveFamilyItem, saveSignal } from '../shared/family-play.js';

const button = (action, text, minor = false) => `<button type="button" class="fp-button${minor ? ' minor' : ''}" data-action="familyplay-${action}">${text}</button>`;
const who = value => String(value || '家长').replace(/[<>&"']/g, '');
const stamp = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function createFamilyPlay({ state, render, navigate, speak, stopSpeech, tone }) {
  let habit = null;
  let fast = false;
  let resumeHabit = false;
  let signal = null;
  let phase = 'empty';
  let detail = '';
  let replyUnavailable = false;
  let recorder = null;
  let audio = null;
  let cueAudio = null;
  let generation = 0;
  let arrivedAt = 0;
  let bootAt = 0;
  let wasOn = false;
  let pending = [];
  let dirty = true;
  const allowed = () => state.device.powered && !state.device.booting && !state.device.shuttingDown && state.device.activated && !state.device.disabled && !state.device.limitReached && !state.device.locked && !state.overlay && !state.paywall && !document.hidden && state.mode !== 'bind';
  const online = () => allowed() && state.device.network;
  const secretMode = () => state.mode === 'play-secret';

  window.addEventListener('storage', ({ key }) => {
    if (key === null || key.startsWith(familySignalPrefix)) dirty = true;
  });
  const refreshInbox = () => {
    if (!dirty) return;
    dirty = false;
    pending = listSignals().filter(item => item.status !== 'opened');
  };
  const updateSignal = status => {
    if (!signal || signal.sample) return;
    signal = { ...signal, status };
    saveSignal(signal);
    dirty = true;
  };
  const eligible = item => item.status === 'waiting' || (item.trigger === 'boot' ? bootAt > item.createdAt : Date.now() >= item.dueAt);
  function stopCue() {
    if (cueAudio) { cueAudio.pause(); cueAudio.onerror = null; cueAudio = null; }
  }
  function playCue(kind, index) {
    stopCue();
    stopSpeech();
    const current = new Audio('./assets/family-play/' + kind + '-' + index + '.m4a');
    cueAudio = current;
    current.volume = Math.min(.72, (state.device.volume ?? 70) / 100);
    current.play().catch(() => {
      if (current !== cueAudio || !allowed() || state.mode !== 'play-habit') return;
      const config = habits[kind];
      speak(index === 'done' ? '太棒啦，你' + config.done + '！' : config.cues[index][1]);
    });
  }
  const cleanup = () => {
    stopCue();
    generation++;
    recorder?.cancel();
    recorder = null;
    if (audio) { audio.onended = null; audio.onerror = null; audio.pause(); audio = null; }
    stopSpeech();
  };
  const announceSignal = () => {
    stopCue();
    const radio = new Audio('./assets/family-play/radio.wav');
    cueAudio = radio;
    radio.volume = Math.min(.72, (state.device.volume ?? 70) / 100);
    const announce = () => {
      if (cueAudio === radio && phase === 'envelope' && secretMode() && online()) speak(`收到来自${who(signal.sender)}的秘密信号！`);
    };
    radio.onended = announce;
    radio.play().catch(announce);
  };
  const startHabit = kind => {
    const total = habits[kind].seconds;
    habit = { kind, left: total, end: Date.now() + total * 1000 / (fast ? 10 : 1), scale: fast ? 10 : 1, cue: 0, paused: false, done: false };
    playCue(kind, 0);
    render();
  };
  const remaining = () => Math.max(0, Math.ceil((habit.end - Date.now()) * habit.scale / 1000));
  const finishHabit = () => {
    habit.done = true;
    habit.left = 0;
    saveFamilyItem(habitResultKey, { kind: habit.kind, at: Date.now() });
    tone(740, .14, 'sine', .07);
    playCue(habit.kind, 'done');
    render();
  };
  const togglePause = () => {
    if (!habit || habit.done) return;
    if (habit.paused) habit.end = Date.now() + habit.left * 1000 / habit.scale;
    else { habit.left = remaining(); if (!habit.left) return finishHabit(); stopCue(); stopSpeech(); }
    habit.paused = !habit.paused;
    render();
  };
  function playSignal() {
    if (!signal || (!signal.sample && !online())) return;
    cleanup();
    phase = 'playing';
    detail = '';
    tone(860, .1, 'sine', .06);
    const url = signal.recorded ? clipSource(signal.id) : sampleSignalUrl;
    const failed = () => {
      if (phase !== 'playing' || !secretMode()) return;
      phase = 'envelope';
      detail = '声音没能播放，点一下再听。';
      render();
    };
    if (!url) return failed();
    const current = generation;
    audio = new Audio(url);
    audio.volume = Math.min(.8, (state.device.volume ?? 70) / 100);
    audio.onended = () => {
      if (current !== generation || !secretMode()) return;
      updateSignal('opened');
      if (signal.recorded) discardClip(signal.id);
      phase = 'heard';
      speak('要给家人回个秘密信号吗？按一下上面的键就能说哦。');
      render();
    };
    audio.onerror = () => { if (current === generation) failed(); };
    audio.play().catch(() => { if (current === generation) failed(); });
    render();
  }
  async function reply() {
    if (!online()) { detail = '联网后就能回信了'; render(); return; }
    if (phase === 'record') { recorder?.stop(); return; }
    if (phase !== 'heard') return;
    cleanup();
    const current = generation;
    phase = 'request';
    detail = '';
    render();
    try {
      const next = await recordPlayClip(record => {
        if (current !== generation || !secretMode()) return;
        recorder = null;
        if (!record || record.seconds < .45 || !online()) {
          phase = 'heard';
          detail = !online() ? '联网后再试一次' : '没录清楚，再说一次吧';
        } else {
          // Write the clip first so the parent can play the reply as soon as the thread changes.
          const clipId = makePlayId();
          try {
            saveClip(clipId, record.url);
            const { message } = appendVoiceMessage({ from: 'child', seconds: Math.ceil(record.seconds), clipId });
            if (!readVoiceThread().messages.some(item => item.id === message.id)) throw new Error();
            phase = 'sent';
            tone(880, .14, 'sine', .07);
          } catch { discardClip(clipId); phase = 'heard'; detail = '存储空间不足，回信未发送'; }
        }
        render();
      });
      if (current !== generation || !secretMode() || !online()) { next.cancel(); return; }
      recorder = next;
      phase = 'record';
    } catch {
      if (current !== generation) return;
      phase = 'heard';
      detail = '麦克风未开启，可重试或寄示例';
      replyUnavailable = true;
    }
    render();
  }

  const habitView = () => {
    if (!habit) return `<section class="fp-screen fp-habit"><span class="fp-art">🪥</span><h2>习惯小挑战</h2><div class="fp-options">${button('brush','刷牙 · 2 分钟')}${button('tidy','收玩具 · 3 分钟')}</div>${button('speed',fast ? '✓ 快速演示 ×10' : '快速演示 ×10',true)}</section>`;
    const config = habits[habit.kind];
    if (habit.done) return `<section class="fp-screen fp-win"><span class="fp-art">🌟</span><h2>${config.done}！</h2><p>今日${config.title}挑战完成</p>${button('back','回到陪你玩')}</section>`;
    return `<section class="fp-screen fp-habit"><div class="fp-ring" style="--arc:${habit.left / config.seconds * 360}deg"></div><span class="fp-tool"><img src="./assets/children-mascot-transparent.png" alt=""><i>${config.icon}</i></span><strong class="fp-clock">${stamp(habit.left)}</strong><h2>${habit.paused ? '休息一下' : config.title + '时间'}</h2><p>${habit.paused ? '准备好了就继续吧' : config.cues[habit.cue][1]}</p><div class="fp-options">${button('pause',habit.paused ? 'B 继续' : 'B 暂停')}${habit.kind === 'tidy' ? button('finish','收好啦') : ''}</div></section>`;
  };
  const secretView = () => {
    const sender = signal?.sample ? '示例' : who(signal?.sender);
    let icon = '✉️', title = '秘密信号', copy = '', controls = '';
    switch (phase) {
      case 'empty': copy = '等家人寄来一个小秘密'; controls = button('sample','试听示例信号'); break;
      case 'envelope': title = '有你的秘密信号'; copy = detail || `来自${sender}的声音盲盒`; controls = button('open','A 拆信听听'); break;
      case 'playing': icon = '🎙️'; title = `${sender}的声音`; copy = '正在播放'; controls = button('back','稍后再听',true); break;
      case 'heard': icon = '💌'; title = '要回一封信吗？'; copy = detail || '给家人留一段你的声音'; controls = button('reply','A 录一条回信') + (replyUnavailable ? button('sample-reply','寄示例回信',true) : button('back','下次再说',true)); break;
      case 'request': icon = '🎙️'; title = '打开麦克风'; copy = '请允许浏览器使用麦克风'; break;
      case 'record': icon = '🎙️'; title = '听你说呢'; copy = '再按 A 就能寄出'; controls = button('reply','A 说好了'); break;
      case 'sent': icon = '💌'; title = '回信寄出啦'; copy = '家长端「消息」里可以收听'; controls = button('back','回到陪你玩'); break;
    }
    return `<section class="fp-screen fp-secret" data-phase="${phase}"><span class="fp-art">${icon}</span><h2>${title}</h2><p>${copy}</p><div class="fp-options">${controls}</div></section>`;
  };
  return {
    view: mode => mode === 'play-habit' ? habitView() : secretView(),
    enter(mode) {
      if (mode === 'play-habit') { if (!resumeHabit) { habit = null; fast = false; } resumeHabit = false; }
      if (mode === 'play-secret') {
        refreshInbox();
        signal = online() ? pending.find(item => item.status === 'queued' && eligible(item)) || pending.find(eligible) : null;
        phase = signal ? 'envelope' : 'empty';
        detail = '';
        replyUnavailable = false;
        arrivedAt = Date.now();
        if (signal) {
          updateSignal('waiting');
          announceSignal();
        }
      }
    },
    leave(mode) {
      if (mode !== 'play-habit' && mode !== 'play-secret') return;
      cleanup();
      resumeHabit = mode === 'play-habit' && state.mode === mode && state.device.powered && Boolean(habit);
      if (resumeHabit && !habit.paused && !habit.done) { habit.left = Math.max(1, remaining()); habit.paused = true; }
      if (mode === 'play-habit' && habit && !habit.done && ['home','games'].includes(state.mode) && allowed()) speak('没关系，我们下次再挑战。');
      if (!resumeHabit) habit = null;
      signal = null;
    },
    homeHint() {
      refreshInbox();
      return online() && pending.some(eligible) ? '<button type="button" class="fp-home-mail" data-action="familyplay-inbox" aria-label="打开秘密信号">✉️</button>' : '';
    },
    action(action) {
      if (!action?.startsWith('familyplay-')) return false;
      const id = action.slice(11);
      if (id === 'inbox') { if (online()) navigate('play-secret'); return true; }
      if (!allowed()) return true;
      if (id === 'back') navigate('games');
      if (state.mode === 'play-habit') {
        if (id === 'brush' || id === 'tidy') startHabit(id);
        if (id === 'speed' && !habit) { fast = !fast; render(); }
        if (id === 'pause') togglePause();
        if (id === 'finish' && habit?.kind === 'tidy' && !habit.done) finishHabit();
      }
      if (secretMode()) {
        if (id === 'sample') { signal = { sample: true }; playSignal(); }
        if (id === 'open' && phase === 'envelope') playSignal();
        if (id === 'reply') reply();
        if (id === 'sample-reply' && phase === 'heard' && replyUnavailable && online()) {
          appendVoiceMessage({ from: 'child', seconds: 4, clipId: 'sample-signal-reply' });
          phase = 'sent'; render();
        }
      }
      return true;
    },
    key(key, phaseName) {
      if (!['play-habit','play-secret'].includes(state.mode)) return false;
      if (phaseName !== 'press' || !allowed()) return true;
      if (state.mode === 'play-habit') {
        if (!habit) startHabit(key === 'A' ? 'brush' : 'tidy');
        else if (habit.done) navigate('games');
        else if (key === 'B') togglePause();
      } else if (key === 'B') navigate('games');
      else if (phase === 'envelope') playSignal();
      else if (phase === 'empty') { signal = { sample: true }; playSignal(); }
      else if (phase === 'heard' || phase === 'record') reply();
      else if (phase === 'sent') navigate('games');
      return true;
    },
    tick() {
      if (resumeHabit && (state.mode !== 'play-habit' || !state.device.powered)) { habit = null; resumeHabit = false; }
      if (state.device.powered && !wasOn) bootAt = Date.now();
      wasOn = state.device.powered;
      if (secretMode() && !online() && (['playing','record','request'].includes(phase) || (phase === 'envelope' && signal))) {
        cleanup(); phase = 'empty'; signal = null; render();
      }
      if (!allowed()) {
        if (state.mode === 'play-habit' && habit && !habit.paused && !habit.done) {
          habit.left = Math.max(1, remaining()); habit.paused = true; stopCue(); stopSpeech(); render();
        }
        return;
      }
      if (state.mode === 'play-habit' && habit && !habit.done && !habit.paused) {
        habit.left = remaining();
        if (!habit.left) finishHabit();
        else {
          const config = habits[habit.kind];
          const cue = config.cues.findLastIndex(([at]) => config.seconds - habit.left >= at);
          if (cue !== habit.cue) { habit.cue = cue; playCue(habit.kind, cue); }
          render();
        }
      }
      if (!online()) return;
      refreshInbox();
      const request = readFamilyItem(habitRequestKey);
      if (request && Object.hasOwn(habits, request.kind) && !['playing','record','request'].includes(secretMode() ? phase : '')) {
        localStorage.removeItem(habitRequestKey);
        if (state.mode !== 'play-habit') navigate('play-habit');
        if (state.mode === 'play-habit') { fast = request.fast === true; startHabit(request.kind); }
        return;
      }
      if (secretMode() && phase === 'envelope' && !signal?.sample && Date.now() - arrivedAt >= 15000) { navigate('home'); return; }
      const canInvite = secretMode() ? phase === 'empty' : !(state.mode === 'play-habit' && habit && !habit.done);
      if (canInvite && pending.some(item => item.status === 'queued' && eligible(item))) {
        if (secretMode()) { this.enter('play-secret'); render(); }
        else navigate('play-secret');
      }
    },
  };
}
