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
  const value = localStorage.getItem(clipKey(id));
  return /^data:audio\//.test(value || '') ? value : null;
}
export const discardClip = id => localStorage.removeItem(clipKey(id));
export const saveClip = (id, url) => localStorage.setItem(clipKey(id), url);
export const sampleSignalUrl = './assets/family-signal.m4a';

export function createSignal({ sender, trigger, dueAt, recording }) {
  const id = makePlayId();
  if (recording) saveClip(id, recording.url);
  const signal = { id, sender, trigger, dueAt, createdAt: Date.now(), status: 'queued', recorded: Boolean(recording) };
  try { saveSignal(signal); } catch (error) { discardClip(id); throw error; }
  return signal;
}

export async function recordPlayClip(onFinish, maxSeconds = 60) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('请在支持录音的浏览器中打开并允许麦克风。');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let rec;
  try { rec = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }); }
  catch (error) { stream.getTracks().forEach(track => track.stop()); throw error; }
  const chunks = [];
  let discarded = false;
  const started = performance.now();
  const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
  let timeout;
  rec.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  rec.onstop = async () => {
    clearTimeout(timeout);
    stream.getTracks().forEach(track => track.stop());
    if (discarded) return;
    const seconds = Math.min(maxSeconds, (performance.now() - started) / 1000);
    const reader = new FileReader();
    reader.onload = () => { if (!discarded) onFinish({ seconds, url: reader.result }); };
    reader.onerror = () => { if (!discarded) onFinish(null); };
    reader.readAsDataURL(new Blob(chunks, { type: rec.mimeType || chunks[0]?.type || 'audio/webm' }));
  };
  try { rec.start(); timeout = setTimeout(stop, maxSeconds * 1000); }
  catch (error) { stream.getTracks().forEach(track => track.stop()); throw error; }
  return { stop, cancel() { discarded = true; stop(); } };
}

export const habits = {
  brush: { title: '刷牙', seconds: 120, icon: '🪥', cues: [[0, '拿好牙刷，一起画小圈！'], [30, '换一边，轻轻刷左边的大牙。'], [60, '换右边，大牙也要干净。'], [90, '张开嘴，刷刷牙齿里面。'], [105, '最后十五秒，准备漱口啦。']], done: '打败了牙齿怪兽' },
  tidy: { title: '收玩具', seconds: 180, icon: '🧸', cues: [[0, '玩具要回家啦，先找到它们的小篮子。'], [45, '积木排好队，一起回盒子。'], [90, '抱抱小动物，送它们回家。'], [135, '看看桌子下面，还有谁没回家？'], [165, '还剩十五秒，一起检查一下。']], done: '把玩具送回了家' },
};
