import { renderScreenHeader } from './utility-view.js';
import { childPages } from './navigation.js';
import { appendVoiceMessage, markVoicePlayed, readVoiceThread } from '../shared/voice-thread.js';
import { discardClip, familySignalPrefix, listSignals, makePlayId, recordPlayClip, saveClip, saveSignal, signalSource } from '../shared/family-play.js';

const button = (action, text, minor = false) => `<button type="button" class="fp-button${minor ? ' minor' : ''}" data-action="familyplay-${action}">${text}</button>`;
const who = value => String(value || '家长').replace(/[<>&"']/g, '');
const stamp = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function createFamilyPlay({ state, render, navigate, goBack, toast, speak, stopSpeech, tone }) {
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
    view: () => secretView(),
    enter(mode) {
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
      if (mode !== 'play-secret') return;
      cleanup();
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
      if (state.mode !== 'play-secret') return false;
      if (phaseName !== 'press' || !allowed()) return false;
      if (key !== 'A') return false;
      if (phase === 'envelope') playSignal();
      else if (phase === 'empty') { signal = { sample: true }; playSignal(); }
      else if (phase === 'heard' || phase === 'record') reply();
      else if (phase === 'sent') goBack();
      else return false;
      return true;
    },
    tick() {
      if (state.device.powered && !wasOn) bootAt = Date.now();
      wasOn = state.device.powered;
      if (secretMode() && !online() && (['playing','record','request'].includes(phase) || (phase === 'envelope' && signal))) {
        cleanup(); phase = 'empty'; signal = null; render();
      }
      if (!allowed() || !online()) return;
      refreshInbox();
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
