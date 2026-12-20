const prefix = 'kidbuddy.family-play.';
export const familySignalPrefix = prefix + 'signal.';
const clipKey = (id) => prefix + 'audio.' + id;

export const signalSample = { sample: true, clipId: 'sample-family-stage', seconds: 11, url: './assets/family-signal.m4a' };
export const replySample = { sample: true, clipId: 'sample-signal-reply', seconds: 7, url: './assets/family-play/signal-reply.m4a' };
const SOON_MS = 5000;
function listKeys() {
  try { return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter(Boolean); }
  catch { return []; }
}

export function clearFamilyPlay() {
  try { listKeys().filter(key => key.startsWith(prefix)).forEach(key => localStorage.removeItem(key)); } catch { return false; }
}

export function readFamilyItem(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

export const saveFamilyItem = (key, value) => localStorage.setItem(key, JSON.stringify(value));

export function listSignals() {
  return listKeys().filter(key => key.startsWith(familySignalPrefix)).map(readFamilyItem)
    .filter(item => item && typeof item.id === 'string')
    .sort((a, b) => a.createdAt - b.createdAt);
}

export const saveSignal = signal => saveFamilyItem(familySignalPrefix + signal.id, signal);
export const makePlayId = () => globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
export function clipSource(id) {
  if (typeof id !== 'string' || !id) return null;
  if (id === signalSample.clipId) return signalSample.url;
  if (id === replySample.clipId) return replySample.url;
  try {
    const value = localStorage.getItem(clipKey(id));
    return /^data:audio\//.test(value || '') ? value : null;
  } catch { return null; }
}
export const discardClip = id => localStorage.removeItem(clipKey(id));
export const saveClip = (id, url) => localStorage.setItem(clipKey(id), url);
export const signalSource = signal => signal?.sample === true ? signalSample.url : signal?.recorded ? clipSource(signal.id) : null;

export function createSignal({ sender, trigger = 'time', dueAt = null, recording }) {
  const createdAt = Date.now();
  if (!['time', 'boot', 'soon'].includes(trigger) ||
      (trigger === 'time' && (!Number.isFinite(dueAt) || dueAt <= createdAt))) {
    throw new TypeError('请选择有效的送达时机。');
  }
  const sample = recording?.sample === true;
  if (!sample && (!Number.isFinite(recording?.seconds) || recording.seconds < 5 ||
      recording.seconds > 60 || typeof recording.url !== 'string' || !recording.url.startsWith('data:audio/'))) {
    throw new TypeError('录音应为 5–60 秒的真声音频。');
  }
  const id = makePlayId();
  if (!sample) saveClip(id, recording.url);
  const signal = {
    id, sender, trigger, createdAt, status: 'queued',
    dueAt: trigger === 'soon' ? createdAt + SOON_MS : trigger === 'time' ? dueAt : null,
    sample, recorded: !sample, seconds: sample ? signalSample.seconds : Math.round(recording.seconds),
  };
  try { saveSignal(signal); } catch (error) { if (!sample) discardClip(id); throw error; }
  return signal;
}

export async function recordPlayClip(onFinish, maxSeconds = 60, { stopOnSilence = false, onLevel } = {}) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('请在支持录音的浏览器中打开并允许麦克风。');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let rec;
  try {
    const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
      .find(type => MediaRecorder.isTypeSupported?.(type));
    rec = new MediaRecorder(stream, { audioBitsPerSecond: 24000, ...(mimeType ? { mimeType } : {}) });
  }
  catch (error) { stream.getTracks().forEach(track => track.stop()); throw error; }
  const chunks = [];
  let discarded = false;
  const started = performance.now();
  const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
  let timeout, meter, context;
  const release = () => {
    clearTimeout(timeout); clearInterval(meter);
    stream.getTracks().forEach(track => track.stop());
    if (context && context.state !== 'closed') context.close().catch(() => {});
  };
  rec.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  rec.onerror = () => {
    release();
    if (!discarded) onFinish(null);
    discarded = true;
  };
  rec.onstop = async () => {
    release();
    if (discarded) return;
    const seconds = Math.min(maxSeconds, (performance.now() - started) / 1000);
    const reader = new FileReader();
    reader.onload = () => { if (!discarded) onFinish({ seconds, url: reader.result }); };
    reader.onerror = () => { if (!discarded) onFinish(null); };
    if (!chunks.length) { onFinish(null); return; }
    reader.readAsDataURL(new Blob(chunks, { type: rec.mimeType || chunks[0]?.type || 'audio/webm' }));
  };
  try { rec.start(); timeout = setTimeout(stop, maxSeconds * 1000); }
  catch (error) { release(); throw error; }
  if (stopOnSilence || onLevel) {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      context = new Audio();
      context.resume().catch(() => {});
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      let lastVoice = 0, voicedFrames = 0;
      meter = setInterval(() => {
        analyser.getByteTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, value) => sum + ((value - 128) / 128) ** 2, 0) / samples.length);
        const now = performance.now();
        onLevel?.(Math.min(1, rms * 12), (now - started) / 1000);
        if (rms > .018) { lastVoice = now; voicedFrames++; }
        // A quiet room alone should never send an empty reply.
        if (stopOnSilence && voicedFrames >= 3 && now - lastVoice >= 1500) stop();
      }, 100);
    } catch { /* Manual stop and the duration limit still work without an analyser. */ }
  }
  return { stop, cancel() { discarded = true; stop(); } };
}
