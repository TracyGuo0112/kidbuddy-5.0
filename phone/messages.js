import { createCommerceStore, membershipStatus, unreadReminders, visibleReminders } from '../shared/commerce.js';
import { readVoiceThread, subscribeVoiceThread } from '../shared/voice-thread.js';
import { formatCallDuration, formatCallTime, readCallLog } from '../shared/call-log.js';
import { phoneAlbums } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';
const conversation = document.querySelector('#conversation');
const holdButton = document.querySelector('#hold-to-talk');
const recordingCard = document.querySelector('#recording-card');
const recordingLabel = document.querySelector('#recording-label');
const toast = document.querySelector('#message-toast');
const callDialog = document.querySelector('#call-dialog');
const voiceRowTemplate = conversation.querySelector('.message-row').cloneNode(true);
const emptyState = document.querySelector('#messages-empty');
const timeLabel = document.querySelector('#messages-time');
const reminderList = document.createElement('div');
reminderList.className = 'content-reminders';
reminderList.setAttribute('aria-label', '孩子的内容提醒');
conversation.append(reminderList);

// 孩子发来的语音与通话流水：都读共享的本地记录，刷新不丢。
const childVoiceList = document.createElement('div');
childVoiceList.className = 'child-voices';
childVoiceList.setAttribute('aria-label', '孩子发来的语音');
conversation.append(childVoiceList);
const callLogList = document.createElement('div');
callLogList.className = 'call-log';
callLogList.setAttribute('aria-label', '通话记录');
conversation.append(callLogList);

const shortClock = (at) => new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' }).format(at);
const renderChildVoices = () => {
  const messages = readVoiceThread().messages.filter((message) => message.from === 'child').slice(-5).reverse();
  childVoiceList.innerHTML = messages.length
    ? `<h3 class="log-title">孩子的语音</h3>${messages.map((message) => `<button class="child-voice" type="button" data-child-voice="${message.id}" aria-label="播放孩子的语音，${message.seconds}秒"><span class="cv-icon" aria-hidden="true">▶</span><span class="cv-copy"><b>孩子</b><small>${message.seconds}″ · ${shortClock(message.at)}</small></span></button>`).join('')}`
    : '';
};
const renderCallLog = () => {
  const entries = readCallLog().slice(0, 5);
  callLogList.innerHTML = entries.length
    ? `<h3 class="log-title">通话</h3><ul class="call-items">${entries.map((entry) => `<li class="call-row"><span class="call-icon${entry.missed ? ' is-missed' : ''}" aria-hidden="true">${entry.direction === 'out' ? '↗' : '↙'}</span><span class="call-copy"><b>${entry.direction === 'out' ? '孩子打给你' : '你打给孩子'}${entry.missed ? ' · 未接' : ''}</b><small>${formatCallTime(entry.at)}${entry.missed ? '' : ` · ${formatCallDuration(entry.duration)}`}</small></span></li>`).join('')}</ul>`
    : '';
};

const syncEmpty = () => {
  if (!emptyState) return;
  const hasRows = [...conversation.querySelectorAll('.message-row')].some((row) => !row.hidden);
  const hasReminders = reminderList.children.length > 0;
  const hasExtra = Boolean(childVoiceList?.children.length || callLogList?.children.length);
  emptyState.hidden = hasRows || hasReminders || hasExtra;
  if (timeLabel) timeLabel.hidden = !hasRows;
};
const albums = phoneAlbums;
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const parentMessage = (message) => {
  if (window.parent !== window) window.parent.postMessage(message, location.protocol === 'file:' ? '*' : location.origin);
};
let recording = null;
let activeVoice = null;
let playbackTimer;
let toastTimer;
let callTimer;
let callTimeout;
let remoteCallEnded = false;
let familyRole = '';
let bound = null;
let online = null;

const expiryDate = (value) => new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai' }).format(value).replaceAll('/', '-');
const reminderCover = (reminder, album) => {
  const source = escapeHTML(reminder.cover || album?.cover || '');
  const title = escapeHTML(reminder.title);
  if (!album?.crop) return `<img src="${source}" alt="${title}专辑封面" draggable="false">`;
  const [x, y, width, height] = album.crop;
  return `<span class="reminder-cover"><img src="${source}" alt="${title}专辑封面" draggable="false" style="width:${1320 / width * 100}%;left:${-x / width * 100}%;top:${-y / height * 100}%;"></span>`;
};
const renderMembership = (state) => {
  const membership = membershipStatus(state);
  document.querySelector('#message-membership').dataset.status = membership.status;
  document.querySelector('#message-member-status').textContent = membership.label;
  document.querySelector('#message-member-expiry').textContent = membership.expiresAt ? `到期：${expiryDate(membership.expiresAt)}` : '还没有开通会员';
  document.querySelector('#message-member-action').textContent = membership.active ? '续费VIP' : membership.status === 'none' ? '立即开通' : '立即续费';
};
let screenActive = false;
let reminderSignature = '';
const signatureOf = (state) => JSON.stringify(visibleReminders(state).map((reminder) => [reminder.albumId, reminder.status, reminder.readAt]));
const publishCommerceState = (state) => parentMessage({
  type: 'commerce-state',
  pendingCount: visibleReminders(state).length,
  unreadCount: unreadReminders(state).length,
});
// 打开消息页即视为已读：红点跟着消失，但卡片保留到 24 小时过期或购买。
const markRemindersRead = (albumId = null) => {
  const unread = unreadReminders(commerce.getState()).filter((reminder) => !albumId || reminder.albumId === albumId);
  if (!unread.length) return false;
  commerce.markRead(albumId === null ? null : [albumId]);
  return true;
};
const renderReminders = (state) => {
  renderMembership(state);
  reminderList.innerHTML = visibleReminders(state).reverse().map((reminder) => {
    const album = albums.find((item) => item.id === reminder.albumId);
    return `<article class="content-reminder" data-reminder-album="${escapeHTML(reminder.albumId)}" aria-label="孩子想听${escapeHTML(reminder.title)}">
      <div class="reminder-summary">${reminderCover(reminder, album)}<h2>孩子想听《${escapeHTML(reminder.title)}》</h2></div>
      <button class="reminder-action" type="button" data-purchase-album="${escapeHTML(reminder.albumId)}">查看价格与权益</button>
    </article>`;
  }).join('');
  conversation.scrollTop = conversation.scrollHeight;
  syncEmpty();
  reminderSignature = signatureOf(state);
  publishCommerceState(state);
  // 家长正看着消息页时，新到的提醒直接算已读，不再追加红点。
  if (screenActive && document.visibilityState !== 'hidden') markRemindersRead();
};

const setup = (() => { try { return JSON.parse(localStorage.getItem('kidbuddy-parent-setup-v1') || 'null'); } catch { return null; } })();
if (setup?.profile?.name) document.querySelector('#messages-baby-name').textContent = setup.profile.name;
if (typeof setup?.profile?.role === 'string') familyRole = setup.profile.role;
const commerce = createCommerceStore({ onChange: renderReminders });
syncEmpty();
// 主动握手一次，拿到当前的宝贝名与绑定状态，避免页面晚于广播加载时信息为空。
parentMessage({ type: 'parent-device-ready' });
const sosNotice = document.createElement('article');
sosNotice.className = 'content-reminder sos-notice';
sosNotice.setAttribute('aria-live', 'polite');
sosNotice.hidden = true;
conversation.prepend(sosNotice);
const renderSos = (message) => {
  const phases = { countdown: '孩子正在发起 SOS', calling: 'SOS · 正在呼叫家人', result: 'SOS · 本次联系结果', canceled: '孩子已取消 SOS' };
  if (!phases[message.phase]) return;
  const call = { connected: '通话已接通', unanswered: '通话未接听', unavailable: '当前无法呼叫' };
  const location = { sent: '位置已发送', failed: '位置发送失败', pending: '位置仍在发送' };
  let detail = '';
  if (message.phase === 'result') {
    detail = `${call[message.call] || '通话结果待确认'} · ${location[message.location] || '位置结果待确认'}`;
  } else if (message.phase === 'countdown') {
    detail = '倒计时结束后将联系家庭成员。';
  }
  sosNotice.innerHTML = `<h2>${phases[message.phase]}</h2>${detail ? `<p>${detail}</p>` : ''}`;
  sosNotice.hidden = false;
};
const openPurchase = (albumId = 'membership') => {
  stopInteractions();
  if (window.parent === window) {
    location.href = `./index.html#membership?purchase=${encodeURIComponent(albumId || 'membership')}`;
    return;
  }
  parentMessage({ type: 'open-purchase', albumId: albumId || 'membership' });
};

const showToast = (message) => {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
};
const stopPlayback = () => {
  clearTimeout(playbackTimer);
  if (activeVoice) {
    activeVoice.setAttribute('aria-pressed', 'false');
    activeVoice.setAttribute('aria-label', `播放${activeVoice.dataset.duration}秒语音`);
  }
  activeVoice = null;
};
const resetRecording = () => {
  recording = null;
  recordingCard.hidden = true;
  holdButton.textContent = '按住说话';
  holdButton.setAttribute('aria-pressed', 'false');
};
const stopInteractions = () => {
  stopPlayback();
  resetRecording();
  callDialog.close();
  clearTimeout(toastTimer);
  toast.hidden = true;
};
const startRecording = (startY = 0) => {
  if (recording || callDialog.open) return;
  stopPlayback();
  toast.hidden = true;
  recording = { started: performance.now(), startY, canceled: false };
  recordingCard.hidden = false;
  recordingLabel.textContent = '正在说话…';
  holdButton.textContent = '松开发送';
  holdButton.setAttribute('aria-pressed', 'true');
};
const finishRecording = () => {
  if (!recording) return;
  const elapsed = performance.now() - recording.started;
  const canceled = recording.canceled;
  resetRecording();
  if (canceled) return showToast('已取消录音');
  if (elapsed < 400) return showToast('按住按钮说话，松开发送');
  if (bound === false) return showToast('先绑定设备才能发语音');
  if (online === false) return showToast('设备离线，暂时发不出去');
  const seconds = Math.min(60, Math.max(1, Math.round(elapsed / 1000)));
  const row = voiceRowTemplate.cloneNode(true);
  row.hidden = false;
  const voice = row.querySelector('.voice-message');
  voice.dataset.duration = String(seconds);
  voice.setAttribute('aria-label', `${familyRole || '家长'}发送的${seconds}秒语音`);
  voice.setAttribute('aria-pressed', 'false');
  voice.lastElementChild.textContent = `${seconds}″`;
  reminderList.before(row);
  if (timeLabel) timeLabel.textContent = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' }).format(new Date());
  syncEmpty();
  conversation.scrollTop = conversation.scrollHeight;
  parentMessage({ type: 'device-voice-message', caller: familyRole || '家长', sender: familyRole || '家长', duration: seconds });
  showToast('语音消息已发送 · 演示');
};

holdButton.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  holdButton.setPointerCapture(event.pointerId);
  startRecording(event.clientY);
});
holdButton.addEventListener('pointermove', (event) => {
  if (!recording) return;
  recording.canceled = recording.startY - event.clientY > 50;
  recordingLabel.textContent = recording.canceled ? '松开取消' : '正在说话…';
});
holdButton.addEventListener('pointerup', finishRecording);
holdButton.addEventListener('pointercancel', resetRecording);
holdButton.addEventListener('lostpointercapture', resetRecording);
holdButton.addEventListener('keydown', (event) => {
  if (![' ', 'Enter'].includes(event.key)) return;
  event.preventDefault();
  if (!event.repeat) startRecording();
});
holdButton.addEventListener('keyup', (event) => {
  if (![' ', 'Enter'].includes(event.key)) return;
  event.preventDefault();
  finishRecording();
});
holdButton.addEventListener('blur', resetRecording);
conversation.addEventListener('click', (event) => {
  const childVoice = event.target.closest('[data-child-voice]');
  if (childVoice) {
    const seconds = Number(childVoice.querySelector('small')?.textContent?.match(/\d+/)?.[0]) || 4;
    const label = childVoice.querySelector('.cv-icon');
    if (label) label.textContent = '❚❚';
    childVoice.classList.add('is-playing');
    setTimeout(() => { if (label) label.textContent = '▶'; childVoice.classList.remove('is-playing'); }, seconds * 1000);
    return;
  }
  const purchaseButton = event.target.closest('[data-purchase-album]');
  if (purchaseButton) {
    markRemindersRead(purchaseButton.dataset.purchaseAlbum);
    return openPurchase(purchaseButton.dataset.purchaseAlbum);
  }
  const button = event.target.closest('.voice-message');
  if (!button) return;
  const wasPlaying = activeVoice === button;
  stopPlayback();
  if (wasPlaying) return;
  activeVoice = button;
  button.setAttribute('aria-pressed', 'true');
  button.setAttribute('aria-label', '停止播放语音');
  showToast('正在播放语音 · 演示');
  playbackTimer = setTimeout(stopPlayback, Number(button.dataset.duration) * 1000);
});
document.querySelector('#start-call').addEventListener('click', () => {
  if (bound === false) return showToast('先绑定设备才能通话');
  if (online === false) return showToast('设备离线，暂时无法呼叫');
  stopInteractions();
  remoteCallEnded = false;
  callDialog.querySelector('p').textContent = '正在呼叫…';
  callDialog.showModal();
  parentMessage({ type: 'device-incoming-call', caller: familyRole || '家长' });
  callTimeout = setTimeout(() => { callDialog.close(); showToast('孩子暂时没有接听'); }, 31000);
});
document.querySelector('#hang-up').addEventListener('click', () => callDialog.close());
callDialog.addEventListener('close', () => {
  clearInterval(callTimer);
  clearTimeout(callTimeout);
  if (!remoteCallEnded) parentMessage({ type: 'device-call-end' });
  remoteCallEnded = false;
});
document.querySelector('#message-member-action').addEventListener('click', () => openPurchase());
document.querySelector('#message-settings').addEventListener('click', () => showToast('消息设置暂未接入'));
document.querySelector('#back-home').addEventListener('click', () => {
  stopInteractions();
  if (window.parent === window) {
    location.href = './index.html#home';
    return;
  }
  window.parent.postMessage({ type: 'open-home' }, location.protocol === 'file:' ? '*' : location.origin);
});
window.addEventListener('message', (event) => {
  if (event.source !== window.parent) return;
  if (location.protocol !== 'file:' && event.origin !== location.origin) return;
  if (event.data?.type === 'parent-device-state' && typeof event.data.state?.babyName === 'string') {
    document.querySelector('#messages-baby-name').textContent = event.data.state.babyName;
  }
  if (event.data?.type === 'parent-device-state') {
    if (typeof event.data.state?.familyRole === 'string') familyRole = event.data.state.familyRole;
    if (typeof event.data.state?.bound === 'boolean') bound = event.data.state.bound;
    if (typeof event.data.state?.online === 'boolean') online = event.data.state.online;
  }
  if (event.data?.type === 'device-sos') renderSos(event.data);
  if (event.data?.type === 'device-call-state' && callDialog.open) {
    if (event.data.state === 'active') {
      clearTimeout(callTimeout);
      clearInterval(callTimer);
      const startedAt = Date.now() - (Number(event.data.duration) || 0) * 1000;
      const tick = () => {
        const seconds = Math.floor((Date.now() - startedAt) / 1000);
        callDialog.querySelector('p').textContent = `已接通 · ${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
      };
      tick();
      callTimer = setInterval(tick, 1000);
    }
    if (event.data.state === 'ended') { remoteCallEnded = true; callDialog.close(); showToast('通话已结束'); }
  }
  if (event.data?.type === 'phone-screen-active') {
    screenActive = Boolean(event.data.active);
    if (!event.data.active) stopInteractions();
    else markRemindersRead();
    // The parent's load handshake recovers an initial badge message sent before its listener was ready.
    publishCommerceState(commerce.getState());
  }
  if (event.data?.type === 'open-purchase') openPurchase(typeof event.data.albumId === 'string' ? event.data.albumId : null);
  if (event.data?.type === 'review-scenario-change') {
    stopInteractions();
    sosNotice.hidden = true;
    renderReminders(commerce.getState());
  }
});
window.addEventListener('blur', resetRecording);
window.addEventListener('pagehide', stopInteractions);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopInteractions(); });
renderReminders(commerce.getState());
renderChildVoices();
renderCallLog();
syncEmpty();
subscribeVoiceThread(() => { renderChildVoices(); syncEmpty(); });
window.addEventListener('storage', (event) => {
  if (![null, 'kidbuddy.call-log.v1', 'kidbuddy.voice-thread.v1'].includes(event.key)) return;
  renderChildVoices();
  renderCallLog();
  syncEmpty();
});
const requestedAlbum = new URLSearchParams(location.search).get('purchase');
if (requestedAlbum) openPurchase(requestedAlbum);
watchCommerce(commerce);
// 提醒 24 小时后自动失效，红点不能靠下一次业务变更才更新。
setInterval(() => {
  if (document.hidden) return;
  const state = commerce.getState();
  // 24 小时过期后卡片要真的消失，不能等下一次业务变更。
  if (signatureOf(state) !== reminderSignature) renderReminders(state);
  else publishCommerceState(state);
}, 30000);
