export function createNarrator(getVolume) {
  let utterance;
  function stopSpeech() {
    if (!utterance) return;
    utterance.onend = utterance.onerror = null;
    window.speechSynthesis?.cancel();
    utterance = null;
  }
  function speak(text, onEnd) {
    stopSpeech();
    if (!window.speechSynthesis || !getVolume()) return queueMicrotask(() => onEnd?.());
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.volume = getVolume() / 100;
    utterance.rate = 1;
    utterance.onend = utterance.onerror = () => { utterance = null; onEnd?.(); };
    window.speechSynthesis.speak(utterance);
  }
  return { speak, stopSpeech };
}
