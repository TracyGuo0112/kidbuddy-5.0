const prefix = 'kidbuddy.family-play.';
export const familySignalPrefix = prefix + 'signal.';
export const habitRequestKey = prefix + 'habit-request';
export const habitResultKey = prefix + 'habit-result';
const clipKey = (id) => prefix + 'audio.' + id;

const listKeys = () => Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter(Boolean);

export function clearFamilyPlay() {
  try { listKeys().filter(key => key.startsWith(prefix)).forEach(key => localStorage.removeItem(key)); } catch {}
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
  if (id === 'sample-signal-reply') return './assets/family-play/signal-reply.m4a';
  if (typeof id === 'string' && id.startsWith('sample-family-')) return sampleSignalUrl;
  const value = localStorage.getItem(clipKey(id));
  return /^data:audio\//.test(value || '') ? value : null;
}
export const discardClip = id => localStorage.removeItem(clipKey(id));
export const saveClip = (id, url) => localStorage.setItem(clipKey(id), url);
export const sampleSignalUrl = './assets/family-signal.m4a';
export const signalSource = signal => signal?.recorded ? clipSource(signal.id) : sampleSignalUrl;

export function createSignal({ sender, trigger, dueAt, recording }) {
  if (recording && (!Number.isFinite(recording.seconds) || recording.seconds < 5 ||
      recording.seconds > 60 || typeof recording.url !== 'string' || !recording.url.startsWith('data:audio/'))) {
    throw new TypeError('录音应为 5–60 秒的音频。');
  }
  const id = makePlayId();
  if (recording) saveClip(id, recording.url);
  const signal = { id, sender, trigger, dueAt, createdAt: Date.now(), status: 'queued',
    recorded: Boolean(recording), seconds: recording?.seconds ?? 11 };
  try { saveSignal(signal); } catch (error) { discardClip(id); throw error; }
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

export const habits = {
  brush: { title: '刷牙', seconds: 120, icon: '🪥', cues: [[0, '拿好牙刷，一起画小圈！'], [30, '换一边，轻轻刷左边的大牙。'], [60, '换右边，大牙也要干净。'], [90, '张开嘴，刷刷牙齿里面。'], [105, '最后十五秒，准备漱口啦。']], done: '打败了牙齿怪兽' },
  tidy: { title: '收玩具', seconds: 180, icon: '🧸', cues: [[0, '玩具要回家啦，先找到它们的小篮子。'], [45, '积木排好队，一起回盒子。'], [90, '抱抱小动物，送它们回家。'], [135, '看看桌子下面，还有谁没回家？'], [165, '还剩十五秒，一起检查一下。']], done: '把玩具送回了家' },
};

export function requestHabit(kind, fast = false) {
  if (!Object.hasOwn(habits, kind)) return null;
  const pending = readFamilyItem(habitRequestKey);
  if (Object.hasOwn(habits, pending?.kind)) return pending;
  const request = { id: makePlayId(), kind, at: Date.now(), fast: fast === true };
  saveFamilyItem(habitRequestKey, request);
  return request;
}

export function readHabitResults() {
  const latest = readFamilyItem(habitResultKey);
  const records = Array.isArray(latest?.history) ? [...latest.history, latest] : [latest];
  return records.filter(item => Number.isFinite(item?.at) && Object.hasOwn(habits, item.kind))
    .map(({ history, ...item }) => item);
}

export function recordHabitResult(kind, elapsed, early = false) {
  const result = { kind, elapsed, early, at: Date.now() };
  saveFamilyItem(habitResultKey, { ...result, history: readHabitResults().slice(-59) });
  return result;
}

export function habitReceipt({ kind, early }) {
  if (kind === 'brush') return '宝宝刚刚打败了牙齿怪兽，完成了今日刷牙！';
  return '宝宝把玩具送回了家，' + (early ? '提前完成了收玩具挑战！' : '完成了收玩具挑战！');
}
