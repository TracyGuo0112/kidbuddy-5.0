export function createNarrator(getVolume) {
  let utterance;
  let timer;
  function stopSpeech() {
    clearTimeout(timer);
    if (!utterance) return;
    utterance.onend = utterance.onerror = null;
    utterance = null;
    window.speechSynthesis?.cancel();
  }
  function speak(text, onEnd, { lang = 'zh-CN', rate = 1, pitch = 1 } = {}) {
    stopSpeech();
    const volume = getVolume() / 100;
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance || !volume) {
      timer = setTimeout(() => onEnd?.(), 1600);
      return;
    }
    const line = utterance = new SpeechSynthesisUtterance(text);
    Object.assign(line, { lang, volume, rate, pitch });
    function finish() {
      if (utterance !== line) return;
      clearTimeout(timer);
      line.onend = line.onerror = null;
      utterance = null;
      onEnd?.();
    }
    line.onend = line.onerror = finish;
    // Some browsers accept an utterance without ever reporting completion.
    timer = setTimeout(() => {
      stopSpeech();
      onEnd?.();
    }, Math.max(3500, text.length * 360));
    window.speechSynthesis.speak(line);
  }
  return { speak, stopSpeech };
}
