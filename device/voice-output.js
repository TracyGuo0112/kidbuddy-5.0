import { voicePrompts } from './voice-prompts.js';
import { indexVoiceClips } from '../shared/voice-index.js';
import { createSpeechVoice } from '../shared/speech-voice.js';

const lookupPrompt = indexVoiceClips(Object.entries(voicePrompts).map(([text, id]) => [text, 'voice-stories/' + id]));
const offlinePrompts = new Map();
const PROMPT_PRELOAD_DELAY_MS = 3000;
const recordingPath = id => './assets/voice-stories/' + id + '.m4a';
setTimeout(() => {
  for (const id of ['offline', 'miss', 'miss-again']) preloadOfflinePrompt(id);
}, PROMPT_PRELOAD_DELAY_MS);

async function preloadOfflinePrompt(id) {
  try {
    const response = await fetch(recordingPath(id));
    if (response.ok) offlinePrompts.set(id, URL.createObjectURL(await response.blob()));
  } catch {
    console.warn('[kidbuddy] 离线提示预加载失败，播放时将直接读取音频');
  }
}

export function createVoiceOutput(volume, onBeat) {
  const player = createSpeechVoice(volume, onBeat);
  const { stop, speakSequence } = player;
  let context;
  function speak(text, done, recording, options) {
    const src = recording
      ? offlinePrompts.get(recording) || recordingPath(recording)
      : lookupPrompt(text, options);
    player.speak(text, done, { ...options, src });
  }
  function unlockCue() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    context ||= new AudioCtx();
    context.resume().catch(() => console.warn('[kidbuddy] 提示音暂时不可用'));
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
