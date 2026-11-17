export function createVoiceSession({ onChange, onAudio, thinkingMs, speakingMs, ttsMs = 3000, timeoutMs = 5000, schedule = setTimeout, unschedule = clearTimeout }) {
  let status = 'idle';
  let payload = {};
  let timer;
  let generation = 0;
  const clearPending = () => { generation += 1; unschedule(timer); timer = undefined; };
  const change = (next) => { status = next; onChange(next, payload); };
  const wait = (delay, effect, request = generation) => {
    if (request !== generation) return;
    timer = schedule(() => {
      // Canceled replies must stay inert even if their callbacks have already been queued.
      if (request !== generation) return;
      timer = undefined;
      effect();
    }, delay);
  };

  return {
    getStatus: () => status,
    start() {
      if (status === 'recording') return;
      clearPending();
      payload = {};
      change('recording');
    },
    release(outcome, result = {}) {
      if (status !== 'recording') return;
      payload = { ...result };
      const request = generation;
      change('thinking');
      wait(outcome === 'timeout' ? timeoutMs : thinkingMs, () => {
        if (outcome === 'audio') {
          change('results');
        } else if (['not-found', 'no-speech', 'timeout', 'offline'].includes(outcome)) {
          change(outcome);
        } else {
          change('speaking');
          // The answer remains readable after its spoken response finishes.
          wait(speakingMs, () => change('answered'), request);
        }
      }, request);
    },
    choose(selection = {}) {
      if (status !== 'results') return;
      clearPending();
      payload = { ...payload, ...selection };
      const request = generation;
      change('announcing');
      wait(ttsMs, () => {
        change('playing');
        if (request === generation) onAudio(payload);
      }, request);
    },
    browseResults() {
      if (status !== 'playing' || !payload.results?.length) return;
      clearPending();
      change('results');
    },
    cancelSelection() {
      if (status !== 'announcing' || !payload.results?.length) return;
      clearPending();
      change('results');
    },
    stopSpeaking() {
      if (status !== 'speaking') return;
      clearPending();
      payload = { ...payload, stopped: true };
      change('answered');
    },
    restorePlayback(result) {
      // A nested question must not discard the original voice search or its selected player.
      clearPending();
      payload = structuredClone(result);
      change('playing');
    },
    reset() {
      // Leaving a conversation must invalidate delayed replies and playback navigation.
      clearPending();
      payload = {};
      change('idle');
    },
  };
}
