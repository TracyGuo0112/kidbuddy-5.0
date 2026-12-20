import { createSignal, familySignalPrefix, listSignals, recordPlayClip, signalSample } from '../shared/family-play.js';

const $ = id => document.getElementById('family-' + id);
const dialog = $('dialog');
const preview = $('preview');
if (dialog && preview && $('open')) {
  let role = '家长', bound = false, recording = null, controller = null, requesting = false;
  let token = 0;
  let timer;
  const status = text => { $('status').textContent = text; };
  const notice = text => { $('update').textContent = text; };
  const latestEvent = item => item.reply?.at || item.openedAt || item.deliveredAt || item.createdAt;
  const refresh = () => {
    const latest = listSignals().sort((a, b) => latestEvent(b) - latestEvent(a))[0];
    if (latest) notice(latest.reply ? '宝宝给你回信啦，点击上方语音收听' : latest.status === 'opened' ? '孩子已经听完了秘密信号' : latest.status === 'waiting' ? '秘密信号已送达，等孩子拆开' : '秘密信号已埋好，等待送达');
    else notice('');
  };
  const updateControls = () => {
    $('submit').disabled = !recording || Boolean(controller) || requesting;
    $('record').disabled = requesting;
    $('sample').setAttribute('aria-pressed', String(recording === signalSample));
  };
  const localTime = date => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  function clearRecording() {
    token++;
    clearInterval(timer);
    controller?.cancel(); controller = null; requesting = false; recording = null;
    preview.pause(); preview.removeAttribute('src'); preview.load(); preview.hidden = true;
    $('record').textContent = '录一段话 · 5–60 秒';
    delete $('record').dataset.recording;
  }
  function reset() {
    clearRecording();
    $('trigger').value = 'soon';
    $('time-field').hidden = true;
    $('time').value = localTime(new Date(Date.now() + 5 * 60000));
    status('请录制 5–60 秒真声语音。'); updateControls();
  }
  function useSample() {
    clearRecording();
    recording = signalSample;
    preview.src = recording.url;
    preview.hidden = false;
    status('已选演示语音 · 11 秒，可试听。');
    updateControls();
  }
  function openDialog(sample = false) {
    if (!bound) return;
    reset();
    if (sample) useSample();
    dialog.showModal();
  }
  $('sample').onclick = useSample;
  $('open').onclick = () => openDialog();
  $('close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => { if (!dialog.open) reset(); });
  $('record').onclick = async () => {
    if (controller) { controller.stop(); return; }
    const current = ++token;
    requesting = true; recording = null; preview.pause(); preview.hidden = true;
    updateControls(); status('请允许浏览器打开麦克风。');
    try {
      const next = await recordPlayClip(clip => {
        if (current !== token) return;
        clearInterval(timer); controller = null;
        delete $('record').dataset.recording;
        $('record').textContent = '重新录音';
        if (clip && clip.seconds >= 5) {
          recording = clip;
          preview.src = clip.url; preview.hidden = false;
          status('已录好 ' + Math.round(clip.seconds) + ' 秒，可以试听。');
        } else status('请至少录 5 秒，再试一次。');
        updateControls();
      }, 60, { onLevel: level => $('record').style.setProperty('--record-level', level.toFixed(2)) });
      if (current !== token) { next.cancel(); return; }
      controller = next;
      $('record').textContent = '结束录音'; $('record').dataset.recording = 'true'; status('正在录音 · 0 秒');
      const start = Date.now();
      timer = setInterval(() => status('正在录音 · ' + Math.floor((Date.now() - start) / 1000) + ' 秒'), 500);
    } catch {
      if (current !== token) return;
      status('麦克风未开启，请允许麦克风权限后重试。');
    }
    if (current === token) { requesting = false; updateControls(); }
  };
  $('trigger').onchange = () => { $('time-field').hidden = $('trigger').value !== 'time'; };
  $('form').onsubmit = event => {
    event.preventDefault();
    if (!bound || !recording || requesting || controller) return;
    const trigger = $('trigger').value;
    const dueAt = trigger === 'time' ? new Date($('time').value).getTime() : null;
    if (trigger === 'time' && (!Number.isFinite(dueAt) || dueAt <= Date.now())) { status('请选择现在之后的送达时间。'); return; }
    try { createSignal({ sender: role, trigger, dueAt, recording }); }
    catch { status('本机存储空间不足，信号还没有寄出。'); return; }
    dialog.close(); refresh();
  };
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    if (event.data?.type === 'phone-open-secret-dialog') return openDialog(true);
    if (event.data?.type === 'phone-screen-active' && !event.data.active && dialog.open) dialog.close();
    if (event.data?.type !== 'parent-device-state') return;
    const state = event.data.state;
    bound = Boolean(state?.bound); role = state?.familyRole || '家长';
    $('card').hidden = !bound;
    if (!bound && dialog.open) dialog.close();
  });
  window.addEventListener('storage', ({ key }) => {
    if (key === null || key.startsWith(familySignalPrefix)) refresh();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && dialog.open) dialog.close(); });
  window.addEventListener('pagehide', reset);
  refresh();
  window.parent.postMessage({ type: 'parent-device-ready' }, location.origin);
}
