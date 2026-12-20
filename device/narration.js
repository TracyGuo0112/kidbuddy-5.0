import { createSpeechVoice } from '../shared/speech-voice.js';

export function createNarrator(getVolume) {
  const { speak, speakSequence, stop } = createSpeechVoice(getVolume);
  return { speak, speakSequence, stopSpeech: stop };
}
