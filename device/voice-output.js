import { voicePrompts } from './voice-prompts.js';

export function createVoiceOutput(volume, onBeat) {
  let utterance;
  let context;
  let timer;
  let prompt;
  let generation = 0;
  const localPrompts = new Map();
  for (const name of ['offline', 'miss', 'miss-again']) {
    fetch('./assets/voice-stories/' + name + '.m4a').then(response => response.ok ? response.blob() : null).then(blob => {
      if (blob) localPrompts.set(name, URL.createObjectURL(blob));
    }).catch(() => {});
  }
  function stop() {
    generation++;
    clearTimeout(timer);
    if (utterance) {
      utterance.onend = utterance.onerror = utterance.onboundary = null;
      utterance = null;
      window.speechSynthesis?.cancel();
    }
    if (prompt) { prompt.onended = prompt.onerror = prompt.ontimeupdate = prompt.onloadedmetadata = null; prompt.pause(); prompt = null; }
  }
  function speak(text, done, recording, { lang, rate } = {}) {
    stop();
    const token = generation;
    const level = volume() / 100;
    const finish = () => {
      if (generation !== token) return;
      stop();
      done?.();
    };
    if (!level) { timer = setTimeout(finish, 800); return; }
    const fallback = () => { timer = setTimeout(finish, Math.min(6000, Math.max(1100, text.length * 110))); };
    const recordedReply = recording || Object.entries(voicePrompts).find(([words]) => text.endsWith(words))?.[1];
    function playRecorded() {
      if (generation !== token) return;
      clearTimeout(timer);
      if (!recordedReply) return fallback();
      prompt = new Audio(localPrompts.get(recordedReply) || './assets/voice-stories/' + recordedReply + '.m4a');
      prompt.volume = level;
      prompt.onloadedmetadata = onBeat;
      prompt.ontimeupdate = onBeat;
      prompt.onended = finish;
      prompt.onerror = fallback;
      prompt.play().catch(() => { if (generation === token) fallback(); });
    }
    if (recording || !window.speechSynthesis || !window.SpeechSynthesisUtterance ||
        (recordedReply && !window.speechSynthesis.getVoices().some(voice => voice.lang.toLowerCase().startsWith('zh')))) return playRecorded();
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang || (/[a-z]{2,}/i.test(text) && !/[\u3400-\u9fff]/.test(text) ? 'en-US' : 'zh-CN');
    if (Number.isFinite(rate)) utterance.rate = Math.max(0.6, Math.min(1.4, rate));
    utterance.volume = level;
    utterance.onboundary = onBeat;
    utterance.onend = finish;
    utterance.onerror = playRecorded;
    // Some engines accept an utterance without ever reporting that synthesis is unavailable.
    timer = setTimeout(finish, Math.max(5000, text.length * 500));
    window.speechSynthesis.speak(utterance);
  }
  function speakSequence(segments, done) {
    const queue = (segments || []).filter(item => item && String(item.text || '').trim());
    if (!queue.length) { done?.(); return; }
    let idx = 0;
    const next = () => {
      const item = queue[idx++];
      if (!item) { done?.(); return; }
      speak(item.text, () => {
        if (idx >= queue.length) { done?.(); return; }
        const token = generation;
        timer = setTimeout(() => { if (generation === token) next(); }, 220);
      }, undefined, { lang: item.lang, rate: item.rate });
    };
    next();
  }
  function unlockCue() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    context ||= new AudioCtx();
    context.resume().catch(() => {});
  }
  function cue() {
    if (context?.state !== 'running' || !volume()) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const t = context.currentTime;
    oscillator.frequency.setValueAtTime(480, t);
    oscillator.frequency.exponentialRampToValueAtTime(660, t + .13);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(.08 * volume() / 100, t + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .16);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(t);
    oscillator.stop(t + .17);
  }
  return { speak, speakSequence, stop, unlockCue, cue };
}
