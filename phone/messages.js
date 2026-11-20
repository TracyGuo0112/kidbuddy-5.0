import { readFamilySetup } from '../shared/demo-reset.js';
import { createCommerceStore, membershipStatus, unreadReminders, visibleReminders } from '../shared/commerce.js';
import { appendVoiceMessage, readVoiceThread, subscribeVoiceThread } from '../shared/voice-thread.js';
import { clipSource } from '../shared/family-play.js';
import { callLogKey, formatCallDuration, formatCallTime, readCallLog } from '../shared/call-log.js';
import { guardChatKey, readChatHistory } from '../shared/guard-activity.js';
import { phoneAlbums } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';
import { chatTags, renderChatRecord } from './chat-record.js';

const conversation = document.querySelector('#conversation');
const holdButton = document.querySelector('#hold-to-talk');
const recordingCard = document.querySelector('#recording-card');
const recordingLabel = document.querySelector('#recording-label');
const toast = document.querySelector('#message-toast');
const callDialog = document.querySelector('#call-dialog');
const voiceRowTemplate = document.querySelector('#parent-voice-template');
const parentVoiceList = document.querySelector('#parent-voices');
const emptyState = document.querySelector('#messages-empty');
const chatRows = document.querySelector('#chat-history-rows');
const chatDialog = document.querySelector('#chat-record-dialog');
const reminderList = document.createElement('div');
reminderList.className = 'content-reminders';
reminderList.setAttribute('aria-label', '孩子的内容提醒');
conversation.prepend(reminderList);
const sosNotice = document.createElement('article');
sosNotice.className = 'content-reminder sos-notice';
sosNotice.setAttribute('aria-live', 'polite');
sosNotice.hidden = true;
conversation.prepend(sosNotice);
let chatHistory = [];

// 孩子发来的语音与通话流水：都读共享的本地记录，刷新不丢。
const childVoiceList = document.createElement('div');
childVoiceList.className = 'child-voices';
childVoiceList.setAttribute('aria-label', '孩子发来的语音');
conversation.append(childVoiceList);
const callLogList = document.createElement('div');
callLogList.className = 'call-log';
callLogList.setAttribute('aria-label', '通话记录');
conversation.append(callLogList);

const voiceClock = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
const renderVoices = ({ messages }) => {
  stopPlayback();
  parentVoiceList.replaceChildren(...messages.filter((message) => message.from === 'parent').map((message) => {
    const row = voiceRowTemplate.content.cloneNode(true);
    const sender = message.sender || '家长';
    const voice = row.querySelector('.voice-message');
    row.querySelector('.timestamp').textContent = `${sender} · ${voiceClock.format(message.at)}`;
    voice.dataset.duration = String(message.seconds);
    voice.dataset.label = `播放${sender}发送的${message.seconds}秒语音`;
    voice.setAttribute('aria-label', voice.dataset.label);
    voice.lastElementChild.textContent = `${message.seconds}″`;
    return row;
  }));
  const childMessages = messages.filter((message) => message.from === 'child').reverse();
  childVoiceList.innerHTML = childMessages.length
    ? `<h3 class="log-title">孩子的语音</h3>${childMessages.map((message) => {
      const label = `播放孩子的${message.seconds}秒语音`;
      return `<button class="child-voice" type="button" data-duration="${message.seconds}" ${message.clipId ? `data-clip-id="${message.clipId}"` : ''} data-label="${label}" aria-label="${label}" aria-pressed="false"><span class="cv-icon" aria-hidden="true"></span><span class="cv-copy"><b>${message.clipId === 'sample-signal-reply' ? '孩子 · 示例回信' : '孩子'}</b><small>${message.seconds}″ · ${voiceClock.format(message.at)}</small></span></button>`;
    }).join('')}`
    : '';
  syncEmpty();
};
const renderCallLog = () => {
  const entries = readCallLog().slice(0, 5);
  callLogList.innerHTML = entries.length
    ? `<h3 class="log-title">通话</h3><ul class="call-items">${entries.map((entry) => `<li class="call-row"><span class="call-icon${entry.missed ? ' is-missed' : ''}" aria-hidden="true">${entry.direction === 'out' ? '↗' : '↙'}</span><span class="call-copy"><b>${entry.direction === 'out' ? '孩子打给你' : '你打给孩子'}${entry.missed ? ' · 未接' : ''}</b><small>${formatCallTime(entry.at)}${entry.missed ? '' : ` · ${formatCallDuration(entry.duration)}`}</small></span></li>`).join('')}</ul>`
    : '';
};

const syncEmpty = () => {
  if (!emptyState) return;
  emptyState.hidden = !sosNotice.hidden || chatHistory.length > 0 ||
    [parentVoiceList, reminderList, childVoiceList, callLogList].some((list) => list.children.length > 0);
};
const albums = phoneAlbums;
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const renderChats = () => {
  chatHistory = readChatHistory();
  chatRows.innerHTML = chatHistory.length ? chatHistory.map((record, index) =>
    `<button type="button" data-chat-index="${index}">${escapeHTML(record.summary)}${chatTags(record.tags)}</button>`
  ).join('') : '<p>还没有聊天记录。孩子和啵啵聊过后，这里会显示摘要。</p>';
  if (!chatHistory.length) chatDialog.close();
  syncEmpty();
};
const parentMessage = (message) => {
  if (window.parent !== window) window.parent.postMessage(message, location.protocol === 'file:' ? '*' : location.origin);
};
let recording = null;
let activeVoice = null;
let replyAudio = null;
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
  syncEmpty();
  reminderSignature = signatureOf(state);
  publishCommerceState(state);
  // 家长正看着消息页时，新到的提醒直接算已读，不再追加红点。
  if (screenActive && document.visibilityState !== 'hidden') markRemindersRead();
};

const setup = readFamilySetup();
if (setup?.profile?.name) document.querySelector('#messages-baby-name').textContent = setup.profile.name;
if (typeof setup?.profile?.role === 'string') familyRole = setup.profile.role;
const commerce = createCommerceStore({ onChange: renderReminders });
syncEmpty();
// 主动握手一次，拿到当前的宝贝名与绑定状态，避免页面晚于广播加载时信息为空。
parentMessage({ type: 'parent-device-ready' });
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
  syncEmpty();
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
  if (replyAudio) { replyAudio.onended = null; replyAudio.onerror = null; replyAudio.pause(); replyAudio = null; }
  if (activeVoice) {
    activeVoice.setAttribute('aria-pressed', 'false');
    activeVoice.setAttribute('aria-label', activeVoice.dataset.label);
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
  chatDialog.close();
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
  const sender = familyRole || '家长';
  const { message } = appendVoiceMessage({ from: 'parent', sender, seconds });
  parentVoiceList.lastElementChild?.scrollIntoView({ block: 'nearest' });
  parentMessage({ type: 'device-voice-message', id: message.id, caller: sender, sender, duration: seconds });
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
  const chat = event.target.closest('[data-chat-index]');
  if (chat) {
    const record = chatHistory[Number(chat.dataset.chatIndex)];
    if (!record) return;
    const babyName = document.querySelector('#messages-baby-name').textContent;
    document.querySelector('#chat-record-body').innerHTML = renderChatRecord(record, babyName);
    chatDialog.showModal();
    return;
  }
  const purchaseButton = event.target.closest('[data-purchase-album]');
  if (purchaseButton) {
    markRemindersRead(purchaseButton.dataset.purchaseAlbum);
    return openPurchase(purchaseButton.dataset.purchaseAlbum);
  }
  const button = event.target.closest('.voice-message, .child-voice');
  if (!button) return;
  const wasPlaying = activeVoice === button;
  stopPlayback();
  if (wasPlaying) return;
  activeVoice = button;
  button.setAttribute('aria-pressed', 'true');
  button.setAttribute('aria-label', '停止播放语音');
  if (button.dataset.clipId) {
    const source = clipSource(button.dataset.clipId);
    if (!source) { stopPlayback(); showToast('这段录音暂时不可用'); return; }
    const player = new Audio(source);
    replyAudio = player;
    player.onended = stopPlayback;
    player.onerror = () => { if (replyAudio === player) { stopPlayback(); showToast('播放失败，点一下重试'); } };
    player.play().catch(() => player.onerror?.());
    return;
  }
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
  if (event.data?.type === 'contact-open' && screenActive) {
    if (event.data.action === 'call') document.querySelector('#start-call').click();
    if (event.data.action === 'voice') {
      holdButton.focus();
      showToast('按住说话，松开发送');
    }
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
renderVoices(readVoiceThread());
renderCallLog();
renderChats();
syncEmpty();
subscribeVoiceThread(renderVoices);
window.addEventListener('storage', (event) => {
  if (event.key === null || event.key === callLogKey) {
    renderCallLog();
    syncEmpty();
  }
  if (event.key === null || event.key === guardChatKey) renderChats();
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
