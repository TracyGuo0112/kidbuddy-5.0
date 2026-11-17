import qrcode from '../shared/vendor/qrcode-generator.mjs';
import { createParentCommands, initialParentState } from './parent-commands.js?v=audit-5';
import { createCommerceStore, visibleReminders } from '../shared/commerce.js';
import { familyMemberLimit, familyMembersKey, familyRoster, readFamilyMembers, saveFamilyMembers } from '../shared/family-members.js';
import { watchCommerce } from './commerce-watch.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const embedded = window.parent !== window;
const post = (type, detail = {}) => {
  if (embedded) window.parent.postMessage({ type, ...detail }, location.origin);
};
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const clock = (time) => new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' }).format(time);
let session = { ...initialParentState(), babyName: null, familyRole: null };
let linked = false;
let callTimer;
let callTimeout;
let callStarted = 0;
let toastTimer;
let requestCount = 0;
const showToast = (message) => {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.add('is-visible');
  toastTimer = setTimeout(() => $('#toast').classList.remove('is-visible'), 2200);
};
const update = (patch) => {
  session = { ...session, ...patch };
  renderDevice();
  post('parent-device-update', { patch });
};

if (!$('#parent-device-card')) $('.kb-head, .mg-head').insertAdjacentHTML('afterend', '<section class="parent-device-card" id="parent-device-card" aria-label="设备绑定与状态" aria-live="polite"></section>');
document.body.insertAdjacentHTML('beforeend', '<dialog class="parent-dialog" id="family-dialog" aria-labelledby="family-title"></dialog>');

function renderDevice() {
  const card = $('#parent-device-card');
  const babyName = session.babyName || '宝贝';
  $$('[data-baby-name]').forEach((element) => {
    if (element.textContent !== babyName) element.textContent = babyName;
  });
  const onlineLabel = session.online === true ? '在线' : session.online === false ? '离线' : '待同步';
  const battery = session.battery === null ? '—' : `${session.battery}%`;
  const syncLabel = session.lastSync ? `${session.online === false ? '最后在线' : '最后同步'} ${clock(session.lastSync)}` : '等待设备同步';
  const playback = session.playback;
  const cardKey = JSON.stringify([session.bound, onlineLabel, battery, syncLabel, playback?.title, playback?.chapter, playback?.playing, requestCount]);
  if (card.dataset.renderKey !== cardKey) {
    card.dataset.renderKey = cardKey;
    card.innerHTML = session.bound ? `<div class="parent-device-heading"><h2>Kid Buddy</h2><span class="parent-online" data-online="${session.online}">${onlineLabel} · 电量 ${battery}</span></div>
      <p class="parent-sync">${syncLabel}</p>
      <div class="parent-playing"><span class="parent-playing-icon" aria-hidden="true">♫</span><div>${playback ? `<small>${playback.playing ? '正在播放' : '已暂停'}</small><b>${escapeHTML(playback.title)}</b>` : '<b>未播放</b>'}${playback?.chapter ? `<span>${escapeHTML(playback.chapter)}</span>` : ''}</div></div>
      <div class="parent-contact-actions"><button id="call" type="button" data-parent-action="call" aria-label="呼叫设备"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m7 3 3 4-2 2a15 15 0 0 0 7 7l2-2 4 3-2 4C9 21 3 15 3 7Z"/></svg>通话</button><button id="voice-message" type="button" data-parent-action="messages" aria-label="给孩子发语音"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/></svg>发语音</button></div>
      <div class="parent-secondary-actions"><button type="button" data-parent-action="locate" aria-label="查看位置">查看位置</button><button type="button" data-parent-action="${$('#family-control') ? 'ota' : 'manage'}" aria-label="${$('#family-control') ? '系统更新' : '设备管理'}">${$('#family-control') ? '系统更新' : '设备管理'}</button></div>
      ${requestCount ? `<button class="parent-request" type="button" data-parent-action="messages" aria-label="查看孩子的收听请求">收听请求 <b>${requestCount}</b><span aria-hidden="true">›</span></button>` : ''}`
      : '<button class="add-device" type="button" data-parent-action="bind" aria-label="添加并绑定设备">＋ 添加设备</button>';
  }
  $$('[data-toggle]').forEach((button) => {
    const on = button.dataset.toggle === 'camera' ? session.cameraEnabled : session.disabled;
    button.classList.toggle('is-on', on);
    button.setAttribute('aria-pressed', String(on));
  });
  $$('[data-range]').forEach((input) => {
    if (document.activeElement === input) return;
    input.value = session[input.dataset.range];
    $(`[data-out="${input.dataset.range}"]`).textContent = `${input.value}%`;
  });
  const scheduleSet = Boolean(session.schedule.time && session.schedule.days?.length);
  if ($('#schedule-summary')) $('#schedule-summary').innerHTML = scheduleSet
    ? `定时熏听 <b>${escapeHTML(session.schedule.time)} · ${escapeHTML(session.schedule.content)} ›</b>`
    : '定时熏听 <b>未设置 ›</b>';
  if ($('#schedule-next')) $('#schedule-next').textContent = nextScheduleLabel(session.schedule);
  if ($('#home-schedule')) $('#home-schedule').textContent = scheduleSet ? `${session.schedule.time} · ${session.schedule.content}` : '未设置';
  $$('[data-command-status]').forEach((element) => {
    const status = session.commands[element.dataset.commandStatus];
    showCommandStatus(element.dataset.commandStatus, status?.text || '未修改', status?.phase || 'idle');
  });
}

function openBinding() {
  if (embedded) post('open-setup');
  else location.href = './interaction.html#setup';
}

const commandNames = { focus: '上课禁用', camera: '拍照识物', volume: '音量', brightness: '亮度', schedule: '定时熏听' };
const commandField = { focus: 'disabled', camera: 'cameraEnabled', volume: 'volume', brightness: 'brightness', schedule: 'schedule' };
function statusFor(name) { return $(`[data-command-status="${name}"]`); }
function showCommandStatus(name, text, phase = '') {
  const status = statusFor(name);
  if (status) {
    status.innerHTML = `${escapeHTML(text)}${['unconfirmed', 'rejected'].includes(phase) ? `<button type="button" class="command-retry" data-retry-command="${name}" aria-label="重试${commandNames[name]}">重试</button>` : ''}`;
    status.dataset.phase = phase;
  }
  const control = $(`[data-toggle="${name}"]`);
  if (control) control.setAttribute('aria-busy', String(phase === 'pending'));
}

const localCommands = createParentCommands({
  getState: () => session, update, send: post, linked: () => linked,
});
function sendCommand(name, value) {
  if (!session.bound) return openBinding();
  if (embedded) post('parent-send-command', { name, value });
  else localCommands.submit(name, value);
}

$$('[data-toggle], [data-range]').forEach((control) => {
  const name = control.dataset.toggle || control.dataset.range;
  const row = control.closest('.kb-row');
  row.classList.add('command-row');
  row.insertAdjacentHTML('beforeend', `<span class="command-status" data-command-status="${name}" role="status" aria-live="polite"></span>`);
  if (control.dataset.toggle) control.addEventListener('click', () => {
    if (!session.bound) return openBinding();
    sendCommand(name, !session[commandField[name]]);
  });
  else {
    control.addEventListener('input', () => { $(`[data-out="${name}"]`).textContent = `${control.value}%`; });
    control.addEventListener('change', () => sendCommand(name, Number(control.value)));
  }
});

function requestUpdate() {
  if (!session.online) return showToast('设备离线，联网后再升级');
  post('device-ota-available');
  showToast(linked ? '更新已发送到设备' : '有新版本 v1.0.4');
}

const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
function nextScheduleLabel(schedule) {
  if (!schedule.time || !schedule.days?.length) return '还没有设置定时熏听';
  const now = new Date();
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Asia/Shanghai' }).format(now);
  const day = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[weekday];
  const currentClock = clock(now);
  for (let offset = 0; offset < 8; offset += 1) {
    if (!schedule.days.includes((day + offset) % 7) || (!offset && schedule.time <= currentClock)) continue;
    const label = offset === 0 ? '今天' : offset === 1 ? '明天' : `周${weekDays[(day + offset) % 7]}`;
    return `${label} ${schedule.time} 播放《${schedule.content}》`;
  }
  return '选择重复日期后保存';
}
if ($('#schedule-control')) {
  $('#schedule-control').innerHTML = `<button class="schedule-summary" id="schedule-summary" type="button" aria-expanded="false" aria-controls="schedule-fields" aria-label="设置定时熏听"></button><p class="schedule-next" id="schedule-next"></p><div class="schedule-fields" id="schedule-fields" hidden><label>播放时间<input id="schedule-time" type="time" value="20:30" aria-label="定时熏听时间" required></label><label>播放内容<select id="schedule-content" aria-label="定时熏听内容"><option>睡前故事</option><option>西游记</option><option>儿歌</option><option>英语故事</option></select></label><fieldset class="schedule-days"><legend>重复星期</legend>${weekDays.map((day, index) => `<label><input type="checkbox" name="schedule-day" value="${index}" checked>周${day}</label>`).join('')}</fieldset><button class="parent-button" id="save-schedule" type="button" aria-label="保存定时熏听">保存</button></div><span class="command-status" data-command-status="schedule" role="status" aria-live="polite"></span>`;
  $('#schedule-summary').addEventListener('click', () => {
    const open = $('#schedule-fields').hidden;
    $('#schedule-fields').hidden = !open;
    $('#schedule-summary').setAttribute('aria-expanded', String(open));
    if (open) {
      $('#schedule-time').value = session.schedule.time || '20:30';
      $('#schedule-content').value = session.schedule.content || '睡前故事';
      $$('[name="schedule-day"]').forEach((input) => { input.checked = session.schedule.days.includes(Number(input.value)); });
    }
  });
  $('#save-schedule').addEventListener('click', () => {
    const time = $('#schedule-time').value;
    const days = $$('[name="schedule-day"]:checked').map((input) => Number(input.value));
    if (!time || !days.length) return showToast('选好时间和重复日期再保存');
    sendCommand('schedule', { time, days, content: $('#schedule-content').value });
    $('#schedule-fields').hidden = true;
    $('#schedule-summary').setAttribute('aria-expanded', 'false');
  });
}

const familyControl = $('#family-control');
let members = embedded ? [] : readFamilyMembers();
function changeMember(action, member) {
  members = action === 'add' ? [...members, member] : members.filter((name) => name !== member);
  if (embedded) post('parent-family-change', { action, member });
  else saveFamilyMembers(members);
  renderFamily();
}
function renderFamily() {
  if (!familyControl) return;
  const family = session.bound || !embedded ? familyRoster(session.familyRole, members) : [];
  familyControl.innerHTML = `<div class="kb-card"><div class="kb-card-head"><b>家庭成员</b><span>仅家庭联系人可来电</span></div>${family.map((member) => {
    const name = escapeHTML(member);
    const admin = member === session.familyRole;
    return `<div class="family-row"><span>${name}<small>${admin ? '管理员' : '成员'}</small></span>${admin ? '' : `<details><summary aria-label="管理${name}" role="button">⋯</summary><button type="button" data-remove-member="${name}" aria-label="移除${name}">移除</button></details>`}</div>`;
  }).join('')}<button class="parent-button family-invite" type="button" data-parent-action="invite" aria-label="邀请家庭成员">邀请成员</button></div>`;
}
function inviteMember() {
  if (!session.bound) return openBinding();
  const code = qrcode(0, 'M');
  code.addData('Kid Buddy demo family KB20261113');
  code.make();
  $('#family-dialog').innerHTML = `<button class="close-dialog" type="button" data-parent-action="close-family" aria-label="关闭邀请">×</button><h2 id="family-title">邀请家庭成员</h2><div class="family-qr">${code.createSvgTag({ cellSize: 2, margin: 8, scalable: true, alt: '家庭邀请演示二维码' })}</div><p>演示二维码 · 真实产品中成员扫码后加入</p><button class="parent-button" type="button" data-parent-action="demo-join" aria-label="模拟成员扫码加入">模拟成员加入</button>`;
  $('#family-dialog').showModal();
}
function joinDemoMember() {
  if (!session.bound) return openBinding();
  if (familyRoster(session.familyRole, members).length >= familyMemberLimit) return showToast('家庭成员已满');
  const pool = ['爸爸', '妈妈', '爷爷', '奶奶', '外公', '外婆'];
  const next = pool.find((name) => name !== session.familyRole && !members.includes(name));
  if (!next) return showToast('演示成员都已加入');
  changeMember('add', next);
  $('#family-dialog').close();
  showToast(`已加入家庭成员：${next}（演示）`);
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
// 设备主动来电：家长端显示接听界面，由家长接听后再告诉设备。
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

document.addEventListener('click', (event) => {
  const retry = event.target.closest('[data-retry-command]');
  if (retry) return sendCommand(retry.dataset.retryCommand, session.commands[retry.dataset.retryCommand]?.value);
  const remove = event.target.closest('[data-remove-member]');
  if (remove) {
    if (!session.bound) return openBinding();
    changeMember('remove', remove.dataset.removeMember);
    return showToast('已移除家庭成员');
  }
  const action = event.target.closest('[data-parent-action]')?.dataset.parentAction;
  if (action === 'bind') openBinding();
  if (action === 'invite') inviteMember();
  if (action === 'demo-join') joinDemoMember();
  if (action === 'close-family') $('#family-dialog').close();
  if (action === 'call') startCall();
  if (action === 'messages') {
    if (embedded) post('open-messages');
    else location.href = './index.html#messages';
  }
  if (action === 'manage') {
    if (embedded) post('open-manage');
    else location.href = './index.html#manage';
  }
  if (action === 'locate') {
    if (embedded) post('open-location');
    else location.href = './interaction.html';
  }
  if (action === 'ota') requestUpdate();
});
window.addEventListener('message', (event) => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  if (event.data?.type === 'parent-device-state') {
    const previous = session;
    session = { ...session, ...event.data.state };
    if (familyControl) {
      const nextMembers = session.familyMembers || [];
      const membersChanged = JSON.stringify(members) !== JSON.stringify(nextMembers);
      if (membersChanged) members = nextMembers;
      if (membersChanged || session.familyRole !== previous.familyRole || session.bound !== previous.bound) renderFamily();
    }
    renderDevice();
  }
  if (event.data?.type === 'parent-device-linked') linked = Boolean(event.data.value);
  if (event.data?.type === 'device-call-state') {
    if (event.data.state === 'outgoing' && session.bound && !familyControl && $('#call-overlay').hidden) openIncomingCall();
    if (!$('#call-overlay').hidden) {
      if (event.data.state === 'active') acceptCall(Number(event.data.duration) || 0);
      if (event.data.state === 'ended') { endCall(false); showToast('通话已结束'); }
    }
  }
});
window.addEventListener('storage', (event) => {
  if (embedded || !familyControl || (event.key !== familyMembersKey && event.key !== null)) return;
  members = readFamilyMembers();
  renderFamily();
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !$('#call-overlay').hidden) endCall(); });
window.addEventListener('pagehide', () => { if (!$('#call-overlay').hidden) endCall(); });
renderFamily();
renderDevice();
const parentCommerce = createCommerceStore({ onChange: (state) => { requestCount = visibleReminders(state).length; renderDevice(); } });
requestCount = visibleReminders(parentCommerce.getState()).length;
renderDevice();
watchCommerce(parentCommerce);
post('parent-device-ready');
