// Speech recognition supplies words. A separate microphone meter supplies only volume and end-of-speech timing.
export function createVoiceInput({ onWords, onFailure, onLevel, onUnavailable, onSpeech }) {
  let active;
  function cancel() {
    const turn = active;
    active = null;
    if (!turn) return;
    clearTimeout(turn.timeout);
    clearTimeout(turn.finalTimeout);
    cancelAnimationFrame(turn.frame);
    turn.recognition?.abort();
    turn.stream?.getTracks().forEach(track => track.stop());
    turn.context?.close().catch(() => {});
  }
  function complete(turn, words, error) {
    if (active !== turn) return;
    cancel();
    if (words) onWords(words);
    else onFailure(error || 'no-speech');
  }
  function finish() {
    const turn = active;
    if (!turn || turn.ending) return;
    turn.ending = true;
    clearTimeout(turn.timeout);
    if (!turn.recognition) return complete(turn, turn.words);
    turn.finalTimeout = setTimeout(() => complete(turn, turn.words), 1500);
    try { turn.recognition.stop(); } catch { complete(turn, turn.words); }
  }
  function start(lang = 'zh-CN') {
    cancel();
    const turn = active = { words: '', ending: false, lastSound: 0 };
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { onUnavailable(); return; }
    const recognition = turn.recognition = new Recognition();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onspeechstart = () => { if (active === turn) onSpeech?.(); };
    recognition.onresult = event => {
      if (active !== turn) return;
      turn.words = Array.from(event.results, result => result[0].transcript).join('').trim();
      if (turn.words) onSpeech?.();
      const last = event.results[event.results.length - 1];
      if (last.isFinal) {
        // Engines that omit confidence or report zero still provide a usable final transcript.
        const uncertain = last[0].confidence > 0 && last[0].confidence < .4;
        complete(turn, uncertain ? '' : turn.words);
      }
    };
    recognition.onerror = event => {
      if (active !== turn) return;
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) {
        cancel();
        onUnavailable();
      } else complete(turn, turn.words, event.error === 'network' ? 'offline' : 'no-speech');
    };
    recognition.onend = () => complete(turn, turn.words);
    try { recognition.start(); } catch { cancel(); onUnavailable(); return; }
    turn.timeout = setTimeout(finish, 12000);
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !navigator.mediaDevices?.getUserMedia) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(async stream => {
      if (active !== turn) { stream.getTracks().forEach(track => track.stop()); return; }
      turn.stream = stream;
      const context = turn.context = new AudioCtx();
      await context.resume();
      if (active !== turn) return;
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      function meter(now) {
        if (active !== turn || turn.ending) return;
        analyser.getByteTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((total, n) => total + ((n - 128) / 128) ** 2, 0) / samples.length);
        onLevel(Math.min(1, rms * 9));
        if (rms > .025) turn.lastSound = now;
        else if (turn.lastSound && now - turn.lastSound > 1000) return finish();
        turn.frame = requestAnimationFrame(meter);
      }
      turn.frame = requestAnimationFrame(meter);
    }).catch(() => {});
  }
  return { start, finish, cancel };
}
