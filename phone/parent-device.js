const $ = (selector) => document.querySelector(selector);
const embedded = window.parent !== window;
const post = (type, detail = {}) => {
  if (embedded) window.parent.postMessage({ type, ...detail }, location.origin);
};
let session = { bound: false, online: null, familyRole: null, babyName: null };
let linked = false;
let callTimer;
let callTimeout;
let callStarted = 0;
let toastTimer;
const showToast = (message) => {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.add('is-visible');
  toastTimer = setTimeout(() => $('#toast').classList.remove('is-visible'), 2200);
};

function openBinding() {
  if (embedded) post('open-setup');
  else location.href = './interaction.html#setup';
}

let callDirection = 'outgoing';
const answerLabel = () => [...$('#answer').childNodes].reverse().find((node) => node.nodeType === 3 && node.nodeValue.trim());
const setAnswerLabel = (text) => {
  const node = answerLabel();
  if (node) node.nodeValue = text;
};
function endCall(notify = true) {
  clearInterval(callTimer);
  clearTimeout(callTimeout);
  $('#call-overlay').hidden = true;
  $('#call-overlay').dataset.active = 'false';
  $('#call-overlay').setAttribute('aria-label', '呼叫设备');
  if (notify) post('device-call-end');
  post('kidbuddy-immersive', { on: false });
  callDirection = 'outgoing';
}
function acceptCall(duration = 0) {
  clearTimeout(callTimeout);
  clearInterval(callTimer);
  if (callDirection === 'incoming') $('#answer').hidden = true;
  $('#call-overlay').dataset.active = 'true';
  callStarted = Date.now() - duration * 1000;
  const tick = () => {
    const seconds = Math.floor((Date.now() - callStarted) / 1000);
    $('#call-status').textContent = `已接通 · ${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  };
  tick();
  callTimer = setInterval(tick, 1000);
}
function startCall() {
  if (!session.bound) return openBinding();
  if (session.online !== true) return showToast(session.online === false ? '设备离线，暂时无法呼叫' : '等待设备同步后再呼叫');
  clearInterval(callTimer);
  clearTimeout(callTimeout);
  callDirection = 'outgoing';
  $('#call-overlay').hidden = false;
  $('#call-overlay').dataset.active = 'false';
  $('#call-overlay').setAttribute('aria-label', '呼叫设备');
  setAnswerLabel('设备接听');
  $('#call-status').textContent = '正在呼叫 Kid Buddy…';
  $('#answer').hidden = linked;
  post('device-incoming-call', { caller: session.familyRole || '家长' });
  post('kidbuddy-immersive', { on: true });
  callTimeout = setTimeout(() => { endCall(); showToast('孩子暂时没有接听'); }, 31000);
  ($('#answer').hidden ? $('#hangup') : $('#answer')).focus({ preventScroll: true });
}
function openIncomingCall() {
  if (!$('#call-overlay').hidden) return;
  clearInterval(callTimer);
  clearTimeout(callTimeout);
  callDirection = 'incoming';
  $('#call-overlay').hidden = false;
  $('#call-overlay').dataset.active = 'false';
  $('#call-overlay').setAttribute('aria-label', `${session.babyName || '孩子'}来电`);
  $('#call-status').textContent = `${session.babyName || '孩子'}来电`;
  $('#answer').hidden = false;
  setAnswerLabel('接听');
  post('kidbuddy-immersive', { on: true });
  callTimeout = setTimeout(() => { endCall(); showToast('未接来电'); }, 30000);
  $('#answer').focus({ preventScroll: true });
}
$('#answer')?.addEventListener('click', () => {
  if (callDirection === 'incoming') {
    clearTimeout(callTimeout);
    $('#call-status').textContent = '正在接通…';
    post('device-call-answer');
    return;
  }
  acceptCall();
});
$('#hangup')?.addEventListener('click', () => endCall());

$('[data-parent-action="call"]').addEventListener('click', startCall);
window.addEventListener('message', (event) => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  if (event.data?.type === 'parent-device-state') session = { ...session, ...event.data.state };
  if (event.data?.type === 'parent-device-linked') linked = Boolean(event.data.value);
  if (event.data?.type === 'device-call-state') {
    if (event.data.state === 'outgoing' && session.bound && $('#call-overlay').hidden) openIncomingCall();
    if (!$('#call-overlay').hidden) {
      if (event.data.state === 'active') acceptCall(Number(event.data.duration) || 0);
      if (event.data.state === 'ended') { endCall(false); showToast('通话已结束'); }
    }
  }
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !$('#call-overlay').hidden) endCall(); });
window.addEventListener('pagehide', () => { if (!$('#call-overlay').hidden) endCall(); });
post('parent-device-ready');
