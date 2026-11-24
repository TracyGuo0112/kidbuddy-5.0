import { readFamilySetup } from '../shared/demo-reset.js';
import { createCommerceStore, unreadReminders, visibleReminders } from '../shared/commerce.js';
import { appendVoiceMessage, markVoicePlayed, readVoiceThread, subscribeVoiceThread } from '../shared/voice-thread.js';
import { clipSource } from '../shared/family-play.js';
import { callLogKey, formatCallDuration, formatCallTime, readCallLog } from '../shared/call-log.js';
import { phoneAlbums } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';

const conversation = document.querySelector('#conversation');
const holdButton = document.querySelector('#hold-to-talk');
const recordingCard = document.querySelector('#recording-card');
const recordingLabel = document.querySelector('#recording-label');
const toast = document.querySelector('#message-toast');
const stream = document.querySelector('#conversation-stream');
const reminderList = document.querySelector('#content-reminders');
const sosNotice = document.querySelector('#sos-notice');
const emptyState = document.querySelector('#messages-empty');
const albums = phoneAlbums;
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const voiceClock = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
function renderVoice(message) {
  const child = message.from === 'child';
  const sender = child ? document.querySelector('#messages-baby-name').textContent : message.sender || '家长';
  const label = `播放${sender}的${message.seconds}秒语音`;
  const avatar = child ? '<span class="avatar"><img src="./assets/children-mascot-transparent.png" alt=""></span>' : '';
  const secret = child && message.clipId ? ' · 秘密回信' : '';
  return `<div class="from-${message.from}" data-at="${message.at}">
    <p class="timestamp">${escapeHTML(sender)} · ${voiceClock.format(message.at)}${secret}</p>
    <div class="message-row">${avatar}<button type="button" class="voice-message" data-id="${escapeHTML(message.id)}" data-from="${message.from}" data-duration="${message.seconds}"
      data-label="${escapeHTML(label)}" aria-label="${escapeHTML(label)}" aria-pressed="false" data-unread="${child && !message.played}" ${message.clipId ? `data-clip-id="${escapeHTML(message.clipId)}"` : ''}>
      <span class="voice-play" aria-hidden="true"><span class="play-symbol">▶</span><span class="pause-symbol">Ⅱ</span></span>${message.seconds}″</button></div></div>`;
}
function renderTimeline() {
  const entries = bound ? [
    ...readVoiceThread().messages.map(message => ({ ...message, kind: 'voice' })),
    ...readCallLog().map(call => ({ ...call, kind: 'call' })),
  ].sort((a, b) => a.at - b.at) : [];
  const playingId = activeVoice?.dataset.id;
  const focusId = document.activeElement?.dataset.id;
  stream.innerHTML = entries.map(entry => entry.kind === 'voice' ? renderVoice(entry) :
    `<p class="call-row" data-at="${entry.at}">${formatCallTime(entry.at)} · ${entry.direction === 'out' ? '孩子打给你' : '你打给孩子'} · ${entry.missed ? '未接' : formatCallDuration(entry.duration)}</p>`).join('');
  if (playingId) {
    activeVoice = stream.querySelector(`[data-id="${CSS.escape(playingId)}"]`);
    if (activeVoice) {
      activeVoice.setAttribute('aria-pressed', 'true');
      activeVoice.setAttribute('aria-label', '停止播放语音');
    } else stopPlayback();
  }
  if (focusId) stream.querySelector(`[data-id="${CSS.escape(focusId)}"]`)?.focus({ preventScroll: true });
  conversation.scrollTop = conversation.scrollHeight;
  syncEmpty();
}
function syncEmpty() {
  emptyState.hidden = !sosNotice.hidden || Boolean(stream.childElementCount || reminderList.childElementCount);
}
const parentMessage = (message) => {
  window.parent.postMessage(message, location.origin);
};
let recording = null;
let activeVoice = null;
let replyAudio = null;
let playbackTimer;
let toastTimer;
let familyRole = '';
let bound = null;
let online = null;

const reminderCover = (reminder, album) => {
  const source = escapeHTML(reminder.cover || album?.cover || '');
  const title = escapeHTML(reminder.title);
  if (!album?.crop) return `<img src="${source}" alt="${title}专辑封面" draggable="false">`;
  const [x, y, width, height] = album.crop;
  return `<span class="reminder-cover"><img src="${source}" alt="${title}专辑封面" draggable="false" style="width:${1320 / width * 100}%;left:${-x / width * 100}%;top:${-y / height * 100}%;"></span>`;
};
let screenActive = false;
let reminderSignature = '';
const signatureOf = (state) => JSON.stringify(visibleReminders(state).map((reminder) => [reminder.albumId, reminder.status, reminder.readAt]));
const markRemindersRead = (albumId = null) => {
  const unread = unreadReminders(commerce.getState()).filter((reminder) => !albumId || reminder.albumId === albumId);
  if (!unread.length) return false;
  commerce.markRead(albumId === null ? null : [albumId]);
  return true;
};
const renderReminders = (state) => {
  reminderList.innerHTML = visibleReminders(state).reverse().map((reminder) => {
    const album = albums.find((item) => item.id === reminder.albumId);
    return `<article class="content-reminder" data-reminder-album="${escapeHTML(reminder.albumId)}" aria-label="孩子想听${escapeHTML(reminder.title)}">
      <div class="reminder-summary">${reminderCover(reminder, album)}<h2>孩子想听《${escapeHTML(reminder.title)}》</h2></div>
      <button class="reminder-action" type="button" data-purchase-album="${escapeHTML(reminder.albumId)}">查看价格与权益</button>
    </article>`;
  }).join('');
  syncEmpty();
  reminderSignature = signatureOf(state);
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
  if (['result', 'canceled'].includes(message.phase)) {
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'reminder-action';
    dismiss.textContent = '知道了';
    dismiss.onclick = () => { sosNotice.hidden = true; syncEmpty(); };
    sosNotice.append(dismiss);
  }
  sosNotice.hidden = false;
  syncEmpty();
};
const openPurchase = (albumId = 'membership') => {
  stopInteractions();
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
  clearTimeout(toastTimer);
  toast.hidden = true;
};
const startRecording = (startY = 0) => {
  if (recording) return;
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
reminderList.addEventListener('click', event => {
  const purchaseButton = event.target.closest('[data-purchase-album]');
  if (purchaseButton) {
    markRemindersRead(purchaseButton.dataset.purchaseAlbum);
    return openPurchase(purchaseButton.dataset.purchaseAlbum);
  }
});
stream.addEventListener('click', event => {
  const button = event.target.closest('.voice-message');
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
    player.play().then(() => {
      if (button.dataset.from === 'child') markVoicePlayed(button.dataset.id);
    }).catch(() => player.onerror?.());
    return;
  }
  if (button.dataset.from === 'child') markVoicePlayed(button.dataset.id);
  showToast('正在播放语音 · 演示');
  playbackTimer = setTimeout(stopPlayback, Number(button.dataset.duration) * 1000);
});
document.querySelector('#start-call').addEventListener('click', () => {
  stopInteractions();
  parentMessage({ type: 'phone-start-call' });
});
document.querySelector('#back-home').addEventListener('click', () => {
  stopInteractions();
  parentMessage({ type: 'open-home' });
});
window.addEventListener('message', (event) => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  if (event.data?.type === 'parent-device-state' && typeof event.data.state?.babyName === 'string') {
    document.querySelector('#messages-baby-name').textContent = event.data.state.babyName;
  }
  if (event.data?.type === 'parent-device-state') {
    if (typeof event.data.state?.familyRole === 'string') familyRole = event.data.state.familyRole;
    if (bound !== event.data.state?.bound && typeof event.data.state?.bound === 'boolean') {
      bound = event.data.state.bound;
      renderTimeline();
    }
    if (typeof event.data.state?.online === 'boolean') online = event.data.state.online;
  }
  if (event.data?.type === 'device-sos') renderSos(event.data);
  if (event.data?.type === 'device-call-state' && event.data.state !== 'ended') stopInteractions();
  if (event.data?.type === 'phone-screen-active') {
    screenActive = Boolean(event.data.active);
    if (!event.data.active) stopInteractions();
    else { renderTimeline(); markRemindersRead(); }
  }
  if (event.data?.type === 'contact-open' && screenActive) {
    if (event.data.action === 'voice') {
      holdButton.focus();
      showToast('按住说话，松开发送');
    }
  }
});
window.addEventListener('blur', resetRecording);
window.addEventListener('pagehide', stopInteractions);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopInteractions(); });
renderReminders(commerce.getState());
renderTimeline();
subscribeVoiceThread(renderTimeline);
window.addEventListener('storage', event => {
  if (event.key === null || event.key === callLogKey) renderTimeline();
});
watchCommerce(commerce);
// An expired reminder must disappear even when no new storage event arrives.
setInterval(() => {
  if (document.hidden) return;
  const state = commerce.getState();
  if (signatureOf(state) !== reminderSignature) renderReminders(state);
}, 30000);
