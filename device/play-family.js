import { recordHabitCompletion } from '../shared/growth-ledger.js';
import { renderScreenHeader } from './utility-view.js';
import { childPages } from './navigation.js';
import { appendVoiceMessage, markVoicePlayed, readVoiceThread } from '../shared/voice-thread.js';
import { discardClip, familySignalPrefix, habitRequestKey, habits, listSignals, makePlayId, readFamilyItem, recordHabitResult, recordPlayClip, saveClip, saveSignal, signalSource } from '../shared/family-play.js';

const button = (action, text, minor = false) => `<button type="button" class="fp-button${minor ? ' minor' : ''}" data-action="familyplay-${action}">${text}</button>`;
const who = value => String(value || '家长').replace(/[<>&"']/g, '');
const stamp = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function createFamilyPlay({ state, render, navigate, goBack, toast, speak, stopSpeech, tone }) {
  let habit = null;
  let fast = false;
  let resumeHabit = false;
  let signal = null;
  let phase = 'empty';
  let detail = '';
  let replyUnavailable = false;
  let recorder = null;
  let recordedSeconds = 0, microphoneLevel = 0;
  let audio = null;
  let cueAudio = null;
  let generation = 0;
  let arrivedAt = 0;
  let bootAt = 0;
  let wasOn = false;
  let pending = [];
  let dirty = true;
  let openFromHome = false;
  const allowed = () => state.device.powered && !state.device.booting && !state.device.shuttingDown && state.device.activated && !state.device.disabled && !state.device.limitReached && !state.device.locked && !state.overlay && !state.paywall && !document.hidden && state.mode !== 'bind';
  const online = () => allowed() && state.device.network;
  const secretMode = () => state.mode === 'play-secret';
  const canAutoOpenSecret = () => childPages.includes(state.mode) && !state.listeningSession;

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
    const at = Date.now();
    signal = { ...signal, status, ...(status === 'opened' ? { openedAt: at } : { deliveredAt: at }) };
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
    recordedSeconds = 0; microphoneLevel = 0;
    if (audio) { audio.onended = null; audio.onerror = null; audio.pause(); audio = null; }
    stopSpeech();
  };
  const announceSignal = () => {
    stopCue();
    const radio = new Audio('./assets/family-play/radio.wav');
    cueAudio = radio;
    radio.volume = Math.min(.72, (state.device.volume ?? 70) / 100);
    const announce = () => {
      if (cueAudio === radio && phase === 'envelope' && secretMode() && online()) speak(`收到来自地球${who(signal.sender)}的秘密信号！`);
    };
    radio.onended = announce;
    radio.play().catch(announce);
  };
  const isFastMode = () => fast || Boolean(document.querySelector('#demo-habit-fast')?.checked);
  const startHabit = kind => {
    const total = habits[kind].seconds;
    const speed = isFastMode() ? 10 : 1;
    habit = { kind, left: total, end: Date.now() + total * 1000 / speed, scale: speed, cue: 0, paused: false, done: false };
    playCue(kind, 0);
    render();
  };
  const remaining = () => Math.max(0, Math.ceil((habit.end - Date.now()) * habit.scale / 1000));
  const finishHabit = (early = false) => {
    if (!habit || habit.done) return;
    const left = habit.paused ? habit.left : remaining();
    habit.done = true;
    habit.left = 0;
    habit.reward = recordHabitCompletion(habit.kind);
    recordHabitResult(habit.kind, habits[habit.kind].seconds - (early ? left : 0), early && left > 0);
    tone(740, .14, 'sine', .07);
    playCue(habit.kind, 'done');
    render();
  };
  const togglePause = () => {
    if (!habit || habit.done) return;
    if (habit.paused) habit.end = Date.now() + habit.left * 1000 / habit.scale;
    else { habit.left = remaining(); if (!habit.left) return finishHabit(); stopCue(); stopSpeech(); }
    habit.paused = !habit.paused;
    speak(habit.paused ? '先歇一歇，准备好了再继续。' : '准备好了，我们接着来吧！');
    render();
  };
  function playSignal() {
    if (!signal || (!signal.sample && !online())) return;
    cleanup();
    phase = 'playing';
    detail = '';
    tone(860, .1, 'sine', .06);
    const url = signalSource(signal);
    const failed = () => {
      if (phase !== 'playing' || !secretMode()) return;
      phase = 'envelope';
      arrivedAt = Date.now();
      detail = '声音没能播放，点一下再听。';
      render();
    };
    if (!url) return failed();
    const current = generation;
    audio = new Audio(url);
    audio.volume = Math.min(.8, (state.device.volume ?? 70) / 100);
    audio.onended = () => {
      if (current !== generation || !secretMode()) return;
      if (signal.id) {
        const clipId = signal.recorded ? signal.id : 'sample-family-' + signal.id;
        const old = readVoiceThread().messages.find(item => item.clipId === clipId);
        const saved = old || appendVoiceMessage({ from: 'parent', sender: signal.sender, clipId,
          seconds: Math.round(signal.seconds || audio.duration || 11), at: signal.deliveredAt || signal.createdAt }).message;
        markVoicePlayed(saved.id);
      }
      updateSignal('opened');
      phase = 'heard';
      speak('要给' + who(signal.sender) + '回个秘密信号吗？按一下上面的键就能说哦。');
      render();
    };
    audio.onerror = () => { if (current === generation) failed(); };
    audio.play().catch(() => { if (current === generation) failed(); });
    render();
  }
  function sendReply(record) {
    const clipId = record ? makePlayId() : 'sample-signal-reply';
    const seconds = Math.max(1, Math.round(record?.seconds ?? 4));
    const at = Date.now();
    const previous = signal;
    const updated = signal?.id ? { ...signal, reply: { clipId, seconds, at } } : null;
    if (record) saveClip(clipId, record.url);
    try {
      if (updated) saveSignal(updated);
      const { message } = appendVoiceMessage({ from: 'child', seconds, clipId, at });
      if (!readVoiceThread().messages.some(item => item.id === message.id)) throw new Error();
    } catch (error) {
      if (updated) saveSignal(previous);
      if (record) discardClip(clipId);
      throw error;
    }
    if (updated) { signal = updated; dirty = true; }
    phase = 'sent';
    tone(880, .14, 'sine', .07);
    speak('发给' + who(signal?.sender) + '啦！');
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
          try {
            sendReply(record);
          } catch { phase = 'heard'; detail = '回信没有保存好，请再试一次'; }
        }
        render();
      }, 60, { stopOnSilence: true, onLevel(level, seconds) {
        microphoneLevel = level;
        recordedSeconds = seconds;
        const meter = document.querySelector('.fp-record-meter');
        if (meter) {
          meter.style.setProperty('--level', String(level));
          meter.querySelector('time').textContent = stamp(Math.floor(seconds));
        }
      } });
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
    if (!habit) return `<section class="fp-screen fp-habit">${renderScreenHeader('习惯挑战')}
      <div class="fp-habit-cards">
        <button type="button" class="fp-habit-card" data-action="familyplay-brush"><img src="./assets/family-play/brush.webp" alt=""><strong>刷牙</strong><small>2 分钟</small></button>
        <button type="button" class="fp-habit-card" data-action="familyplay-tidy"><img src="./assets/family-play/tidy.webp" alt=""><strong>收玩具</strong><small>3 分钟</small></button>
      </div></section>`;
    const config = habits[habit.kind];
    if (habit.done) return `<section class="fp-screen fp-win">${renderScreenHeader('挑战完成')}<span class="fp-art">🌟</span><h2>${config.done}！</h2><div class="fp-reward-pills"><span>❤️ +${habit.reward.pointsDelta}</span><span>⚡ +${habit.reward.energyDelta}</span></div>${button('back','太棒啦')}</section>`;
    if (habit.confirmExit) return `<section class="fp-screen fp-habit">${renderScreenHeader('歇会儿吗？', { backAction: 'familyplay-continue' })}<span class="fp-art">🫧</span>
      <div class="fp-options">${button('continue', '继续加油')}${button('confirm-exit', '先退出', true)}</div></section>`;
    return `<section class="fp-screen fp-habit"><div class="fp-ring" style="--arc:${habit.left / config.seconds * 360}deg"></div>${renderScreenHeader(habit.paused ? '休息一下' : config.title + '时间')}<span class="fp-tool"><img src="./assets/family-play/${habit.kind}.webp" alt=""></span><strong class="fp-clock">${stamp(habit.left)}</strong><p>${habit.paused ? '准备好了就继续吧' : config.cues[habit.cue][1]}</p><div class="fp-options">${button('pause',habit.paused ? '▶ 继续' : '⏸ 歇一歇')}${habit.paused ? button('exit','退出') : habit.kind === 'tidy' ? button('finish','✨ 收好啦') : ''}</div></section>`;
  };
  const secretView = () => {
    const sender = signal?.sample ? '示例' : who(signal?.sender);
    let icon = '✉️', title = '秘密信号', copy = '', controls = '';
    switch (phase) {
      case 'empty': copy = '等家人寄来一个小秘密'; controls = button('sample','听示例信号'); break;
      case 'envelope': title = '有新信号！'; copy = detail || `来自${sender}`; controls = button('open','拆开听听'); break;
      case 'playing': icon = '🎙️'; title = `${sender}的声音`; copy = '正在播放…'; controls = button('back','稍后再听',true); break;
      case 'heard': icon = '💌'; title = '要回一封信吗？'; copy = detail || '说一句送给家人'; controls = button('reply','🎤 录回信') + (replyUnavailable ? button('sample-reply','寄示例',true) : button('back','下次吧',true)); break;
      case 'request': icon = '🎙️'; title = '准备录音'; copy = '请允许使用麦克风'; break;
      case 'record': icon = '🎙️'; title = '听你说呢'; copy = '说完点寄出'; controls = button('reply','寄出'); break;
      case 'sent': icon = '💌'; title = '寄出啦！'; copy = '家人很快就能听到'; controls = button('back','好耶'); break;
    }
    const art = phase === 'envelope'
      ? '<span class="fp-art fp-envelope"><img src="./assets/children-mascot-transparent.png" alt=""><i aria-hidden="true">✉️</i></span>'
      : `<span class="fp-art">${icon}</span>`;
    const meter = phase === 'record' ? `<div class="fp-record-meter" style="--level:${microphoneLevel}"><i aria-hidden="true"></i><time>${stamp(Math.floor(recordedSeconds))}</time></div>` : '';
    return `<section class="fp-screen fp-secret" data-phase="${phase}">${renderScreenHeader(title)}${art}${meter}<p>${copy}</p><div class="fp-options">${controls}</div></section>`;
  };
  return {
    view: mode => mode === 'play-habit' ? habitView() : secretView(),
    enter(mode) {
      if (mode === 'play-habit') { if (!resumeHabit) { habit = null; fast = false; } resumeHabit = false; }
      if (mode === 'play-secret') {
        refreshInbox();
        const priority = openFromHome ? 'waiting' : 'queued';
        signal = online() ? pending.find(item => item.status === priority && eligible(item)) || pending.find(eligible) : null;
        phase = signal ? 'envelope' : 'empty';
        detail = '';
        replyUnavailable = false;
        arrivedAt = Date.now();
        const openNow = openFromHome;
        openFromHome = false;
        if (signal?.status === 'queued') { updateSignal('waiting'); announceSignal(); }
        else if (signal && openNow) playSignal();
      }
    },
    leave(mode) {
      if (mode !== 'play-habit' && mode !== 'play-secret') return;
      cleanup();
      resumeHabit = mode === 'play-habit' && state.mode === mode && state.device.powered && Boolean(habit);
      if (resumeHabit && !habit.paused && !habit.done) { habit.left = Math.max(1, remaining()); habit.paused = true; }
      if (!resumeHabit) habit = null;
      signal = null;
    },
    homeHint() {
      refreshInbox();
      return online() && pending.some(item => item.status === 'waiting') ? '<button type="button" class="fp-home-mail" data-action="familyplay-inbox" aria-label="打开未读秘密信号">✉️</button>' : '';
    },
    action(action) {
      if (!action?.startsWith('familyplay-')) return false;
      const id = action.slice(11);
      if (id === 'inbox') { if (online()) { openFromHome = true; navigate('play-secret'); } return true; }
      if (!allowed()) return true;
      if (id === 'back') { goBack(); return true; }
      if (state.mode === 'play-habit') {
        if (id === 'brush' || id === 'tidy') startHabit(id);
        if (id === 'exit' && habit && !habit.done) {
          habit.confirmExit = true;
          if (!habit.paused) habit.left = remaining();
          stopCue();
          stopSpeech();
          render();
        }
        if (id === 'continue' && habit?.confirmExit) {
          habit.confirmExit = false;
          if (!habit.paused) habit.end = Date.now() + habit.left * 1000 / habit.scale;
          render();
        }
        if (id === 'confirm-exit' && habit?.confirmExit) {
          goBack();
          speak('没关系，我们下次再挑战。');
        }
        if (id === 'speed' && !habit) { fast = !fast; render(); }
        if (id === 'pause') togglePause();
        if (id === 'finish' && habit?.kind === 'tidy' && !habit.done) finishHabit(true);
      }
      if (secretMode()) {
        if (id === 'sample') { signal = { sample: true }; playSignal(); }
        if (id === 'open' && phase === 'envelope') playSignal();
        if (id === 'reply') reply();
        if (id === 'sample-reply' && phase === 'heard' && replyUnavailable && online()) {
          try { sendReply(null); } catch { detail = '回信没有保存好，请再试一次'; }
          render();
        }
      }
      return true;
    },
    key(key, phaseName) {
      if (!['play-habit','play-secret'].includes(state.mode)) return false;
      if (phaseName !== 'press' || !allowed()) return false;
      if (key === 'B') {
        if (state.mode !== 'play-habit' || !habit || habit.done) return false;
        if (habit.confirmExit) this.action('familyplay-confirm-exit');
        else this.action('familyplay-exit');
        return true;
      }
      if (key !== 'A') return false;
      if (state.mode === 'play-habit') {
        if (!habit) startHabit('brush');
        else if (habit.confirmExit) this.action('familyplay-confirm-exit');
        else if (habit.done) goBack();
        else return false;
      } else if (phase === 'envelope') playSignal();
      else if (phase === 'empty') { signal = { sample: true }; playSignal(); }
      else if (phase === 'heard' || phase === 'record') reply();
      else if (phase === 'sent') goBack();
      else return false;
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
      if (state.mode === 'play-habit' && habit && !habit.done && !habit.paused && !habit.confirmExit) {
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
      const habitRunning = state.mode === 'play-habit' && habit && !habit.done;
      if (!habitRunning && request && Object.hasOwn(habits, request.kind) && !['envelope','playing','heard','record','request'].includes(secretMode() ? phase : '')) {
        if (state.mode !== 'play-habit') navigate('play-habit');
        if (state.mode === 'play-habit') {
          localStorage.removeItem(habitRequestKey);
          fast = request.fast === true; startHabit(request.kind);
        }
        return;
      }
      if (secretMode() && phase === 'envelope' && !signal?.sample && Date.now() - arrivedAt >= 15000) { goBack(); return; }
      if (secretMode() && phase === 'empty' && pending.some(item => item.status === 'waiting')) {
        this.enter('play-secret'); render(); return;
      }
      const arrivals = pending.filter(item => item.status === 'queued' && eligible(item));
      if (!arrivals.length) return;
      if (canAutoOpenSecret()) navigate('play-secret');
      else if (secretMode() && phase === 'empty') { this.enter('play-secret'); render(); }
      else {
        const deliveredAt = Date.now();
        for (const item of arrivals) saveSignal({ ...item, status: 'waiting', deliveredAt });
        dirty = true;
        toast('收到来自家人的秘密信号，回首页拆开吧');
      }
    },
  };
}
