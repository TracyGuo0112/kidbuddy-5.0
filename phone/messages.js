import { readFamilySetup } from '../shared/demo-reset.js';
import { scheduleClock } from '../shared/listening-schedule.js';
import { createCommerceStore, unreadReminders, visibleReminders } from '../shared/commerce.js';
import { appendVoiceMessage, markVoicePlayed, readVoiceThread, subscribeVoiceThread } from '../shared/voice-thread.js';
import { clipSource, discardClip, makePlayId, recordPlayClip, replySample, saveClip } from '../shared/family-play.js';
import { callLogKey, formatCallDuration, formatCallTime, readCallLog } from '../shared/call-log.js';
import { guardSosKey, readSosHistory, sosNoticeDismissedKey } from '../shared/guard-activity.js';
import { phoneAlbums } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';

const REFRESH_INTERVAL_MS = 30_000;
const messagesClock = document.querySelector('#messages-clock');
const updateClock = () => { messagesClock.textContent = scheduleClock(); };
const conversation = document.querySelector('#conversation');
const holdButton = document.querySelector('#hold-to-talk');
const recordingCard = document.querySelector('#recording-card');
const recordingLabel = document.querySelector('#recording-label');
const toast = document.querySelector('#message-toast');
const stream = document.querySelector('#conversation-stream');
const reminderList = document.querySelector('#content-reminders');
const reminderDots = document.querySelector('#reminder-dots');
const sosNotice = document.querySelector('#sos-notice');
const emptyState = document.querySelector('#messages-empty');
const albums = phoneAlbums;
const defaultAlbumBenefit = '用生动的故事陪孩子拓展知识，养成每天听一听的习惯。';
const familyAvatarMap = new Map([
  ['妈妈', './assets/onboarding/mother.webp'],
  ['爸爸', './assets/onboarding/father.webp'],
  ['奶奶', './assets/onboarding/paternal-grandmother.webp'],
  ['爷爷', './assets/onboarding/paternal-grandfather.webp'],
  ['外婆', './assets/onboarding/maternal-grandmother.webp'],
  ['姥姥', './assets/onboarding/maternal-grandmother.webp'],
  ['外公', './assets/onboarding/maternal-grandfather.webp'],
  ['姥爷', './assets/onboarding/maternal-grandfather.webp'],
]);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const voiceClock = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
let babyGender = '';

function readDismissedSosId() {
  try { return localStorage.getItem(sosNoticeDismissedKey) || ''; }
  catch { return ''; }
}
function saveDismissedSosId(id) {
  if (!id) return;
  try { localStorage.setItem(sosNoticeDismissedKey, id); }
  catch { /* ignore */ }
}

function renderAvatar(kind, name) {
  if (kind === 'child') {
    const src = babyGender === 'boy' ? './assets/onboarding/account-avatar.webp' : './assets/onboarding/child.webp';
    return `<span class="avatar"><img src="${src}" alt=""></span>`;
  }
  if (kind === 'friend') {
    return `<span class="avatar avatar-friend" aria-hidden="true">${escapeHTML((name || '友').slice(0, 1))}</span>`;
  }
  const src = familyAvatarMap.get(name);
  if (src) return `<span class="avatar"><img src="${src}" alt=""></span>`;
  return `<span class="avatar avatar-family" aria-hidden="true">${escapeHTML((name || '家').slice(0, 1))}</span>`;
}

function renderVoice(message) {
  const babyName = document.querySelector('#messages-baby-name').textContent || '宝贝';
  const currentParent = familyRole || '家长';
  const child = message.from === 'child';
  const isFriend = !child && message.role === 'friend';
  const sender = child ? babyName : (message.sender || currentParent);
  const isSelf = !child && !isFriend && sender === currentParent;
  const groupClass = child ? 'from-child' : isSelf ? 'from-self' : `from-other ${isFriend ? 'role-friend' : 'role-family'}`;
  const badge = isFriend
    ? '<span class="sender-badge badge-friend">朋友</span>'
    : (!child && !isSelf ? '<span class="sender-badge badge-family">家人</span>' : '');
  const toTag = child && message.to && message.to !== currentParent
    ? `<span class="reply-target">→ ${escapeHTML(message.to)}</span>`
    : '';
  const selfSuffix = isSelf ? '（我）' : '';
  const secret = child && (message.secret === true || message.clipId === replySample.clipId) ? ' · 秘密回信' : '';
  const label = `播放${isFriend ? '朋友' : ''}${sender}的${message.seconds}秒语音`;
  const avatar = renderAvatar(child ? 'child' : isFriend ? 'friend' : 'family', sender);
  const bubble = `<button type="button" class="voice-message" data-id="${escapeHTML(message.id)}" data-from="${message.from}" data-sender="${escapeHTML(sender)}" data-role="${isFriend ? 'friend' : child ? 'child' : 'family'}" data-duration="${message.seconds}"
      data-label="${escapeHTML(label)}" aria-label="${escapeHTML(label)}" aria-pressed="false" data-unread="${child && !message.played}" ${message.clipId ? `data-clip-id="${escapeHTML(message.clipId)}"` : ''}>
      <span class="voice-play" aria-hidden="true"><span class="play-symbol">▶</span><span class="pause-symbol">Ⅱ</span></span>${message.seconds}″</button>`;
  return `<div class="${groupClass}" data-at="${message.at}">
    <p class="timestamp"><span class="sender-name">${escapeHTML(sender)}${selfSuffix}</span>${badge}${toTag}<span>· ${voiceClock.format(message.at)}${secret}</span></p>
    <div class="message-row">${isSelf ? `${bubble}${avatar}` : `${avatar}${bubble}`}</div></div>`;
}
function renderCallRow(entry) {
  const babyName = document.querySelector('#messages-baby-name').textContent || '孩子';
  const currentParent = familyRole || '家长';
  const peer = entry.name && entry.name !== currentParent ? entry.name : '你';
  const relation = entry.direction === 'out' ? `${babyName}打给${peer}` : `${peer}打给${babyName}`;
  const callbackAction = entry.name === '紧急 SOS' && entry.missed
    ? '<button type="button" class="call-row-action" data-call-callback>一键回拨</button>'
    : '';
  return `<p class="call-row" data-at="${entry.at}"><span>${formatCallTime(entry.at)} · ${escapeHTML(relation)} · ${entry.missed ? '未接' : formatCallDuration(entry.duration)}</span>${callbackAction}</p>`;
}
function renderTimeline() {
  const entries = bound ? [
    ...readVoiceThread().messages.map(message => ({ ...message, kind: 'voice' })),
    ...readCallLog().map(call => ({ ...call, kind: 'call' })),
  ].sort((a, b) => a.at - b.at) : [];
  const playingId = activeVoice?.dataset.id;
  const focusId = document.activeElement?.dataset.id;
  stream.innerHTML = entries.map(entry => entry.kind === 'voice' ? renderVoice(entry) : renderCallRow(entry)).join('');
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
let recordToken = 0;
let activeVoice = null;
let replyAudio = null;
let playbackTimer;
let toastTimer;
let familyRole = '';
let bound = null;
let online = null;
let powered = null;
let liveSosPhase = null;

const reminderCover = (reminder, album) => {
  // Saved reminders may predate a catalog artwork update.
  const source = escapeHTML(album?.cover || reminder.cover || '');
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
const syncReminderDots = () => {
  const cards = [...reminderList.querySelectorAll('.content-reminder')];
  if (cards.length <= 1) return;
  const left = reminderList.scrollLeft;
  let active = 0;
  let best = Infinity;
  cards.forEach((card, index) => {
    const dist = Math.abs(card.offsetLeft - reminderList.offsetLeft - left);
    if (dist < best) { best = dist; active = index; }
  });
  reminderDots.querySelectorAll('.reminder-dot').forEach((dot, index) => {
    dot.setAttribute('aria-current', String(index === active));
  });
};
const renderReminders = (state) => {
  const list = visibleReminders(state).reverse();
  reminderList.classList.toggle('is-multi', list.length > 1);
  reminderList.classList.toggle('is-single', list.length === 1);
  reminderList.hidden = list.length === 0;
  reminderList.innerHTML = list.map((reminder, index) => {
    const album = albums.find((item) => item.id === reminder.albumId);
    const benefit = (reminder.benefit || album?.benefit || defaultAlbumBenefit).trim();
    const indexBadge = list.length > 1 ? `<span class="reminder-index">${index + 1} / ${list.length} · 左右滑</span>` : '';
    return `<article class="content-reminder" data-reminder-album="${escapeHTML(reminder.albumId)}" aria-label="孩子想听${escapeHTML(reminder.title)}">
      <div class="reminder-head"><span class="reminder-badge">孩子想听</span>${indexBadge}</div>
      <div class="reminder-summary">
        ${reminderCover(reminder, album)}
        <div class="reminder-copy">
          <h2>《${escapeHTML(reminder.title)}》</h2>
          <p class="reminder-benefit"><span class="benefit-pill">对孩子帮助</span>${escapeHTML(benefit)}</p>
        </div>
      </div>
      <button class="reminder-action" type="button" data-purchase-album="${escapeHTML(reminder.albumId)}">查看价格与权益</button>
    </article>`;
  }).join('');
  reminderDots.hidden = list.length <= 1;
  reminderDots.innerHTML = list.length > 1
    ? list.map((reminder, index) => `<button type="button" class="reminder-dot" data-slide-index="${index}" aria-label="查看第 ${index + 1} 张提醒：${escapeHTML(reminder.title)}" aria-current="${index === 0 ? 'true' : 'false'}"></button>`).join('')
    : '';
  reminderList.scrollLeft = 0;
  syncEmpty();
  reminderSignature = signatureOf(state);
  if (screenActive && document.visibilityState !== 'hidden') markRemindersRead();
};

const setup = readFamilySetup();
if (setup?.profile?.name) document.querySelector('#messages-baby-name').textContent = setup.profile.name;
if (typeof setup?.profile?.role === 'string') familyRole = setup.profile.role;
if (typeof setup?.profile?.gender === 'string') babyGender = setup.profile.gender;
const commerce = createCommerceStore({ onChange: renderReminders });
syncEmpty();
// 主动握手一次，拿到当前的宝贝名与绑定状态，避免页面晚于广播加载时信息为空。
parentMessage({ type: 'parent-device-ready' });
const renderSos = (message) => {
  const phases = {
    countdown: '孩子正在发起 SOS',
    calling: 'SOS · 正在紧急呼叫家人',
    connected: 'SOS · 紧急通话中',
    result: 'SOS · 本次紧急联系结果',
    canceled: '孩子已取消 SOS',
  };
  if (!phases[message.phase]) return;
  liveSosPhase = ['countdown', 'calling', 'connected'].includes(message.phase) ? message.phase : null;
  const call = { connected: '紧急通话已接通', unanswered: '暂未接听', unavailable: '流量年卡已过期无法呼叫' };
  const location = { sent: '位置已发送', failed: '位置发送失败', pending: '位置仍在发送' };
  const place = message.locationName ? `（${escapeHTML(message.locationName)}）` : '';
  let detail = '';
  if (message.phase === 'result') {
    detail = `${call[message.call] || '通话结果待确认'} · ${location[message.location] || '位置结果待确认'}${message.location === 'sent' ? place : ''}`;
  } else if (message.phase === 'countdown') {
    detail = '5 秒倒计时结束后将自动上报位置并紧急呼叫家人。';
  } else if (message.phase === 'calling' || message.phase === 'connected') {
    detail = `已同步当前位置${place}，请及时关注孩子安全。`;
  }
  sosNotice.innerHTML = `<h2>${phases[message.phase]}</h2>${detail ? `<p>${detail}</p>` : ''}`;
  const actions = document.createElement('div');
  actions.className = 'sos-notice-actions';
  const addAction = (label, onClick, extraClass = '') => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `reminder-action${extraClass ? ` ${extraClass}` : ''}`;
    btn.textContent = label;
    btn.onclick = onClick;
    actions.append(btn);
  };
  if (message.phase === 'calling') {
    addAction('接听', () => parentMessage({ type: 'phone-sos-answer' }), 'sos-action-primary');
    addAction('返回来电', () => parentMessage({ type: 'phone-reopen-sos' }));
    if (message.location !== 'failed') addAction('查看位置', () => parentMessage({ type: 'open-guard-location' }));
    addAction('挂断', () => parentMessage({ type: 'phone-sos-decline' }), 'sos-action-danger');
  } else if (message.phase === 'connected') {
    addAction('返回通话', () => parentMessage({ type: 'phone-reopen-sos' }), 'sos-action-primary');
    if (message.location !== 'failed') addAction('查看位置', () => parentMessage({ type: 'open-guard-location' }));
    addAction('挂断', () => parentMessage({ type: 'phone-sos-decline' }), 'sos-action-danger');
  } else if (message.phase === 'result' && message.location !== 'failed') {
    addAction('查看位置', () => parentMessage({ type: 'open-guard-location' }));
  }
  if (message.phase === 'result' && message.call === 'unanswered') {
    addAction('一键回拨', () => parentMessage({ type: 'phone-start-call' }));
  }
  if (['result', 'canceled'].includes(message.phase)) {
    const sosId = message.id || (message.phase === 'result' ? readSosHistory()[0]?.id : '');
    addAction('知道了', () => {
      if (sosId) saveDismissedSosId(sosId);
      sosNotice.hidden = true;
      syncEmpty();
    });
  }
  if (actions.childElementCount) sosNotice.append(actions);
  sosNotice.hidden = false;
  syncEmpty();
};
const restoreSosNotice = () => {
  if (!bound) {
    liveSosPhase = null;
    sosNotice.hidden = true;
    syncEmpty();
    return;
  }
  if (liveSosPhase) return;
  const latest = readSosHistory()[0];
  if (latest && latest.call === 'unanswered' && readDismissedSosId() !== latest.id) {
    renderSos({
      id: latest.id,
      phase: 'result',
      call: latest.call,
      location: latest.location,
      locationName: latest.locationName,
      duration: latest.duration,
    });
  } else if (sosNotice.hidden === false && readDismissedSosId() === latest?.id) {
    sosNotice.hidden = true;
    syncEmpty();
  }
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
const resetRecording = ({ cancelRecorder = true } = {}) => {
  recordToken++;
  const current = recording;
  recording = null;
  if (cancelRecorder) current?.controller?.cancel();
  recordingCard.hidden = true;
  holdButton.textContent = '按住说话';
  holdButton.setAttribute('aria-pressed', 'false');
};
const cancelActiveRecording = () => {
  if (!recording || recording.pendingStop || recording.released) return;
  resetRecording();
};
const stopInteractions = () => {
  stopPlayback();
  resetRecording();
  clearTimeout(toastTimer);
  toast.hidden = true;
};
const handleRecordedClip = (token, clip) => {
  if (!recording || recording.token !== token) return;
  const canceled = recording.canceled;
  const elapsed = (recording.releasedAt || performance.now()) - recording.started;
  resetRecording({ cancelRecorder: false });
  if (canceled) return showToast('已取消录音');
  if (elapsed < 400) return showToast('按住按钮说话，松开发送');
  if (!clip?.url) return showToast('录音失败，请重试');
  if (bound === false) return showToast('先绑定设备才能发语音');
  if (powered === false) return showToast('波波当前未开机，暂时发不出去');
  if (online === false) return showToast('波波流量年卡已过期，请先续费流量年卡');
  const clipId = makePlayId();
  try {
    saveClip(clipId, clip.url);
  } catch {
    return showToast('本机存储空间不足，语音未能发送');
  }
  const seconds = Math.min(60, Math.max(1, Math.round(clip.seconds || elapsed / 1000)));
  const sender = familyRole || '家长';
  try {
    const { message } = appendVoiceMessage({ from: 'parent', sender, role: 'family', seconds, clipId });
    parentMessage({ type: 'device-voice-message', id: message.id, caller: sender, sender, duration: seconds, clipId });
    showToast('语音消息已发送');
  } catch {
    discardClip(clipId);
    showToast('语音消息发送失败，请重试');
  }
};
const startRecording = (startY = 0) => {
  if (recording) return;
  stopPlayback();
  toast.hidden = true;
  if (bound === false) return showToast('先绑定设备才能发语音');
  if (powered === false) return showToast('波波当前未开机，暂时发不出去');
  if (online === false) return showToast('波波流量年卡已过期，请先续费流量年卡');
  const token = ++recordToken;
  const current = { token, started: performance.now(), startY, canceled: false, released: false, releasedAt: 0, controller: null, pendingStop: false };
  recording = current;
  recordingCard.hidden = false;
  recordingLabel.textContent = '正在说话…';
  holdButton.textContent = '松开发送';
  holdButton.setAttribute('aria-pressed', 'true');
  recordPlayClip((clip) => handleRecordedClip(token, clip), 60).then((controller) => {
    if (!recording || recording.token !== token) {
      controller.cancel();
      return;
    }
    current.controller = controller;
    if (current.canceled) {
      resetRecording();
      showToast('已取消录音');
      return;
    }
    if (current.released) {
      const elapsed = current.releasedAt - current.started;
      if (elapsed < 400) {
        resetRecording();
        showToast('按住按钮说话，松开发送');
      } else {
        current.pendingStop = true;
        controller.stop();
      }
    }
  }).catch(() => {
    if (!recording || recording.token !== token) return;
    resetRecording({ cancelRecorder: false });
    showToast('麦克风未开启，请允许麦克风权限后重试');
  });
};
const finishRecording = () => {
  if (!recording || recording.pendingStop || recording.released) return;
  const elapsed = performance.now() - recording.started;
  if (recording.canceled) {
    resetRecording();
    return showToast('已取消录音');
  }
  if (elapsed < 400) {
    resetRecording();
    return showToast('按住按钮说话，松开发送');
  }
  recording.released = true;
  recording.releasedAt = performance.now();
  recordingLabel.textContent = '正在发送…';
  if (recording.controller) {
    recording.pendingStop = true;
    recording.controller.stop();
  }
};

holdButton.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  try { holdButton.setPointerCapture(event.pointerId); } catch { /* ignore */ }
  startRecording(event.clientY);
});
holdButton.addEventListener('pointermove', (event) => {
  if (!recording || recording.pendingStop || recording.released) return;
  recording.canceled = recording.startY - event.clientY > 50;
  recordingLabel.textContent = recording.canceled ? '松开取消' : '正在说话…';
});
holdButton.addEventListener('pointerup', finishRecording);
holdButton.addEventListener('pointercancel', cancelActiveRecording);
holdButton.addEventListener('lostpointercapture', cancelActiveRecording);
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
holdButton.addEventListener('blur', cancelActiveRecording);
reminderList.addEventListener('click', event => {
  const purchaseButton = event.target.closest('[data-purchase-album]');
  if (purchaseButton) {
    markRemindersRead(purchaseButton.dataset.purchaseAlbum);
    return openPurchase(purchaseButton.dataset.purchaseAlbum);
  }
});
let dragCarousel = null;
reminderList.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button')) return;
  if (reminderList.scrollWidth <= reminderList.clientWidth) return;
  dragCarousel = { startX: event.clientX, startLeft: reminderList.scrollLeft, moved: false };
  reminderList.setPointerCapture(event.pointerId);
});
reminderList.addEventListener('pointermove', event => {
  if (!dragCarousel) return;
  const dx = event.clientX - dragCarousel.startX;
  if (Math.abs(dx) > 4) dragCarousel.moved = true;
  reminderList.scrollLeft = dragCarousel.startLeft - dx;
});
const endDragCarousel = () => { dragCarousel = null; };
reminderList.addEventListener('pointerup', endDragCarousel);
reminderList.addEventListener('pointercancel', endDragCarousel);
reminderList.addEventListener('scroll', syncReminderDots, { passive: true });
reminderList.addEventListener('wheel', event => {
  if (reminderList.scrollWidth <= reminderList.clientWidth) return;
  if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
    event.preventDefault();
    reminderList.scrollBy({ left: event.deltaY, behavior: 'auto' });
  }
}, { passive: false });
reminderDots.addEventListener('click', event => {
  const dot = event.target.closest('[data-slide-index]');
  if (!dot) return;
  const card = reminderList.querySelectorAll('.content-reminder')[Number(dot.dataset.slideIndex)];
  card?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
});
stream.addEventListener('click', event => {
  if (event.target.closest('[data-call-callback]')) {
    stopInteractions();
    parentMessage({ type: 'phone-start-call' });
    return;
  }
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
      if (replyAudio === player && button.dataset.from === 'child') markVoicePlayed(button.dataset.id);
    }).catch(() => player.onerror?.());
    return;
  }
  if (button.dataset.from === 'child') markVoicePlayed(button.dataset.id);
  const who = button.dataset.role === 'friend' ? `朋友${button.dataset.sender || ''}` : (button.dataset.sender || '语音');
  showToast(`正在播放${who}的语音`);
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
    let needsRender = false;
    if (typeof event.data.state?.familyRole === 'string' && event.data.state.familyRole !== familyRole) {
      familyRole = event.data.state.familyRole;
      needsRender = true;
    }
    if (typeof event.data.state?.gender === 'string' && event.data.state.gender !== babyGender) {
      babyGender = event.data.state.gender;
      needsRender = true;
    }
    if (bound !== event.data.state?.bound && typeof event.data.state?.bound === 'boolean') {
      bound = event.data.state.bound;
      needsRender = true;
    }
    if (needsRender) {
      renderTimeline();
      restoreSosNotice();
    }
    if (typeof event.data.state?.online === 'boolean') online = event.data.state.online;
    if (typeof event.data.state?.powered === 'boolean') powered = event.data.state.powered;
  }
  if (event.data?.type === 'device-sos') renderSos(event.data);
  if (event.data?.type === 'device-call-state' && event.data.state !== 'ended') stopInteractions();
  if (event.data?.type === 'phone-screen-active') {
    screenActive = Boolean(event.data.active);
    if (!event.data.active) stopInteractions();
    else { renderTimeline(); restoreSosNotice(); markRemindersRead(); }
  }
  if (event.data?.type === 'contact-open' && screenActive) {
    if (event.data.action === 'voice') {
      holdButton.focus();
      showToast('按住说话，松开发送');
    }
  }
});
window.addEventListener('blur', cancelActiveRecording);
window.addEventListener('pagehide', stopInteractions);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopInteractions(); });
renderReminders(commerce.getState());
renderTimeline();
subscribeVoiceThread(renderTimeline);
window.addEventListener('storage', event => {
  if (event.key === null || event.key === callLogKey) renderTimeline();
  if (event.key === null || event.key === guardSosKey || event.key === sosNoticeDismissedKey) restoreSosNotice();
});
watchCommerce(commerce);
updateClock();
// An expired reminder must disappear even when no new storage event arrives.
setInterval(() => {
  updateClock();
  if (document.hidden) return;
  const state = commerce.getState();
  if (signatureOf(state) !== reminderSignature) renderReminders(state);
}, REFRESH_INTERVAL_MS);
