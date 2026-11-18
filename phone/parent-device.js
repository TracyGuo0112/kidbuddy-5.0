import qrcode from '../shared/vendor/qrcode-generator.mjs';
import { createParentCommands, initialParentState } from './parent-commands.js';
import { createCommerceStore, membershipStatus, visibleReminders } from '../shared/commerce.js';
import { familyMemberLimit, familyMembersKey, familyRoster, readFamilyMembers, saveFamilyMembers } from '../shared/family-members.js';
import { watchCommerce } from './commerce-watch.js';
import { readNotifySettings, saveNotifySettings } from '../shared/notify-settings.js';
import { worldCollections } from '../device/world-library.js';
import { durationOptions, normalizeSchedule } from '../shared/listening-schedule.js';
import { defaultFocusPlan, focusPlanSummary, maxFocusSlots, normalizeFocusPlan, parentFocusKey, readFocusPlan } from '../shared/focus-plan.js';
import { ageGroupLabels, ageGroups, normalizeAgeGroup } from '../shared/age-groups.js';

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
  if (card && card.dataset.renderKey !== cardKey) {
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
    const name = button.dataset.toggle;
    const on = name === 'camera' ? session.cameraEnabled
      : name === 'ai' ? session.aiEnabled !== false
      : name === 'focus' ? currentFocusPlan().enabled
      : name === 'schedule' ? scheduleOn()
      : session.disabled;
    button.classList.toggle('is-on', on);
    button.setAttribute('aria-pressed', String(on));
  });
  $$('[data-range]').forEach((input) => {
    if (document.activeElement === input) return;
    input.value = session[input.dataset.range];
    const out = $(`[data-out="${input.dataset.range}"]`);
    if (out) out.textContent = `${input.value}%`;
  });
  const schedule = scheduleOf();
  if ($('#schedule-content')) {
    $('#schedule-content').innerHTML = schedule
      ? `${escapeHTML(scheduleLabel(schedule))} ›`
      : '选择熏听时间和内容 ›';
    $('#schedule-content').dataset.state = schedule ? (schedule.enabled ? 'on' : 'off') : 'empty';
  }
  renderDeviceCard();
  const controls = $('#parent-controls');
  if (controls) controls.hidden = !session.bound;
  if ($('#age-group')) renderAgeGroup();
  if ($('#focus-plan')) renderFocusPlan();
  $$('[data-command-status]').forEach((element) => {
    const status = session.commands[element.dataset.commandStatus];
    showCommandStatus(element.dataset.commandStatus, status?.text || '未修改', status?.phase || 'idle');
  });
}

function renderAgeGroup() {
  const host = $('#age-group');
  if (!host) return;
  const current = normalizeAgeGroup(session.ageGroup);
  host.innerHTML = ageGroups.map((group) => `<button type="button" data-age-group="${group}" aria-pressed="${group === current}">${ageGroupLabels[group]}</button>`).join('');
}

$('#age-group')?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-age-group]');
  if (!button) return;
  if (!session.bound) return openBinding();
  sendCommand('ageGroup', button.dataset.ageGroup);
});

function renderDeviceCard() {
  const card = $('#device-card');
  const bound = Boolean(session.bound);
  // 绑定前后是两套「我的」：未绑定只剩账号与帮助，绑定后才是设备、家庭与开关。
  ['#my-profile', '#device-card', '#identity-card', '#device-prefs', '#traffic-card', '#parent-controls', '#family-control']
    .forEach((selector) => { const section = $(selector); if (section) section.hidden = !bound; });
  ['#my-empty', '#account-entry']
    .forEach((selector) => { const section = $(selector); if (section) section.hidden = bound; });
  const role = $('[data-family-role]');
  if (role) role.textContent = session.familyRole || '家长';
  if (!card) return;
  if (!bound) return;
  const state = session.online === true ? '已连接' : session.online === false ? '离线' : '已绑定';
  card.querySelector('[data-device-state]').textContent = state;
  card.querySelector('[data-device-name]').textContent = session.babyName ? `${session.babyName}的啵啵` : '已绑定';
}

let unbindTimer;
function requestUnbind(button) {
  if (button.dataset.confirm === 'true') {
    clearTimeout(unbindTimer);
    button.dataset.confirm = 'false';
    button.textContent = '解绑设备';
    post('unbind-device');
    showToast('已解绑，设备回到待绑定');
    return;
  }
  button.dataset.confirm = 'true';
  button.textContent = '再点一次确认解绑';
  clearTimeout(unbindTimer);
  unbindTimer = setTimeout(() => {
    button.dataset.confirm = 'false';
    button.textContent = '解绑设备';
  }, 4000);
}

function openBinding() {
  if (embedded) post('open-setup');
  else location.href = './interaction.html#setup';
}

const commandNames = { focus: '上课禁用', camera: '拍照识物', volume: '音量', brightness: '亮度', schedule: '定时熏听' };
const commandField = { focus: 'disabled', ai: 'aiEnabled', camera: 'cameraEnabled', volume: 'volume', brightness: 'brightness', schedule: 'schedule' };
function statusFor(name) { return $(`[data-command-status="${name}"]`); }
// 只有需要家长处理的状态才占用一行文字：待联网下发、离线待生效、未收到回执、设备未执行。
const noticePhases = ['saved', 'offline', 'unconfirmed', 'rejected'];
function showCommandStatus(name, text, phase = '') {
  const status = statusFor(name);
  const notice = noticePhases.includes(phase) ? text : '';
  if (status) {
    status.innerHTML = `${escapeHTML(notice)}${['unconfirmed', 'rejected'].includes(phase) ? `<button type="button" class="command-retry" data-retry-command="${name}" aria-label="重试${commandNames[name]}">重试</button>` : ''}`;
    status.dataset.phase = phase;
  }
  const control = $(`[data-toggle="${name === 'focusPlan' ? 'focus' : name}"]`);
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
    if (name === 'focus') return toggleFocusPlan();
    if (name === 'schedule') return toggleSchedule();
    sendCommand(name, !session[commandField[name]]);
  });
  else {
    control.addEventListener('input', () => { $(`[data-out="${name}"]`).textContent = `${control.value}%`; });
    control.addEventListener('change', () => sendCommand(name, Number(control.value)));
  }
});

// 「内容提醒」是家长端本地设置，不经过设备命令队列：设备端在发购买请求前直接读同一个键。
const reminderToggle = $('#reminder-toggle');
function syncReminderToggle() {
  if (!reminderToggle) return;
  const on = readNotifySettings().remindersEnabled;
  reminderToggle.classList.toggle('is-on', on);
  reminderToggle.setAttribute('aria-pressed', String(on));
}
$('#unbind-device')?.addEventListener('click', (event) => requestUnbind(event.currentTarget));
reminderToggle?.addEventListener('click', () => {
  const next = !readNotifySettings().remindersEnabled;
  saveNotifySettings({ remindersEnabled: next });
  syncReminderToggle();
  showToast(next ? '已开启内容提醒' : '已关闭内容提醒，设备不会再发请求');
});
syncReminderToggle();

function requestUpdate() {
  if (!session.online) return showToast('设备离线，联网后再升级');
  post('device-ota-available');
  showToast(linked ? '更新已发送到设备' : '有新版本 v1.0.4');
}

const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
const allAlbums = worldCollections.flatMap((collection) => collection.albums);
const albumTitle = (id) => allAlbums.find((album) => album.id === id)?.title || id;
const defaultAlbumId = allAlbums.some((album) => album.id === 'stories-sleeping-beauty') ? 'stories-sleeping-beauty' : allAlbums[0].id;
const scheduleOf = () => normalizeSchedule(session.schedule);
const scheduleOn = () => Boolean(scheduleOf()?.enabled);
const scheduleLabel = (schedule) => `${schedule.time} · ${schedule.content || schedule.albumId} · ${schedule.duration} 分钟`;

function openScheduleFields() {
  const fields = $('#schedule-fields');
  if (!fields) return;
  fields.hidden = false;
  $('#schedule-content')?.setAttribute('aria-expanded', 'true');
  const schedule = scheduleOf();
  $('#schedule-time').value = schedule?.time || '20:30';
  $('#schedule-album').value = schedule?.albumId || defaultAlbumId;
  $('#schedule-duration').value = String(schedule?.duration || 30);
  const days = schedule?.days?.length ? schedule.days : [0, 1, 2, 3, 4, 5, 6];
  $$('[name="schedule-day"]').forEach((input) => { input.checked = days.includes(Number(input.value)); });
}

function toggleSchedule() {
  const schedule = scheduleOf();
  if (schedule) return sendCommand('schedule', { ...schedule, enabled: !schedule.enabled });
  openScheduleFields();
}

if ($('#schedule-control')) {
  const albumChoices = worldCollections.map((collection) => `<optgroup label="${escapeHTML(collection.title)}">${collection.albums.map((album) => `<option value="${album.id}">${escapeHTML(album.title)}</option>`).join('')}</optgroup>`).join('');
  $('#schedule-control').innerHTML = `<button class="schedule-content" id="schedule-content" type="button" aria-expanded="false" aria-controls="schedule-fields" aria-label="选择熏听时间和内容">选择熏听时间和内容 ›</button><div class="schedule-fields" id="schedule-fields" hidden><label>播放时间<input id="schedule-time" type="time" value="20:30" aria-label="定时熏听时间" required></label><label>播放内容<select id="schedule-album" aria-label="定时熏听内容">${albumChoices}</select></label><label>播放时长<select id="schedule-duration" aria-label="定时熏听时长">${durationOptions.map((minutes) => `<option value="${minutes}">${minutes} 分钟</option>`).join('')}</select></label><fieldset class="schedule-days"><legend>重复星期</legend>${weekDays.map((day, index) => `<label><input type="checkbox" name="schedule-day" value="${index}">周${day}</label>`).join('')}</fieldset><button class="parent-button" id="save-schedule" type="button" aria-label="保存定时熏听">保存</button></div>`;
  $('#schedule-content').addEventListener('click', () => {
    const fields = $('#schedule-fields');
    if (fields.hidden) return openScheduleFields();
    fields.hidden = true;
    $('#schedule-content').setAttribute('aria-expanded', 'false');
  });
  $('#save-schedule').addEventListener('click', () => {
    const time = $('#schedule-time').value;
    const days = $$('[name="schedule-day"]:checked').map((input) => Number(input.value));
    const albumId = $('#schedule-album').value;
    const value = normalizeSchedule({ time, days, albumId, content: albumTitle(albumId), duration: Number($('#schedule-duration').value), enabled: true });
    if (!value) return showToast('选好时间和重复日期再保存');
    sendCommand('schedule', value);
    $('#schedule-fields').hidden = true;
    $('#schedule-content').setAttribute('aria-expanded', 'false');
  });
}

// 上课禁用：总开关 + 多时段（行内编辑）。保存后整份计划下发给设备。
let focusDraft = null;
let focusOpen = false;
let focusSignature = '';

const currentFocusPlan = () => (session.focusPlan
  ? normalizeFocusPlan(session.focusPlan)
  : { enabled: false, slots: defaultFocusPlan().slots });

function focusPlanForEdit() {
  if (focusDraft) return focusDraft;
  return currentFocusPlan();
}

function readFocusDraft() {
  return [...document.querySelectorAll('[data-focus-start]')].map((input) => {
    const index = input.dataset.focusStart;
    return {
      start: input.value,
      end: document.querySelector(`[data-focus-end="${index}"]`)?.value || '',
      days: [...document.querySelectorAll(`[data-focus-day="${index}"]:checked`)].map((box) => Number(box.value)),
    };
  });
}

function submitFocusPlan(plan) {
  const value = normalizeFocusPlan(plan);
  if (value.enabled && !value.slots.length) return showToast('至少保留一个时段再开启');
  sendCommand('focusPlan', value);
  focusDraft = null;
  focusSignature = '';
}

function toggleFocusPlan() {
  const plan = currentFocusPlan();
  const slots = focusDraft?.slots?.length ? focusDraft.slots : plan.slots;
  submitFocusPlan({ enabled: !plan.enabled, slots });
}

function renderFocusPlan(force = false) {
  const plan = focusPlanForEdit();
  const enabled = currentFocusPlan().enabled;
  const signature = JSON.stringify([plan, enabled, focusOpen]);
  if (!force && signature === focusSignature) return;
  focusSignature = signature;
  const slots = plan.slots.length ? plan.slots : defaultFocusPlan().slots;
  $('#focus-plan').innerHTML = `
    <div class="focus-plan${enabled ? '' : ' is-off'}">
      <button class="focus-plan-summary" type="button" aria-expanded="${focusOpen}">${escapeHTML(focusPlanSummary({ enabled, slots }))} ›</button>
      <div class="focus-slots" ${focusOpen ? '' : 'hidden'}>
        ${slots.map((slot, index) => `
          <div class="focus-slot">
            <div class="focus-slot-head">
              <input type="time" data-focus-start="${index}" value="${slot.start}" aria-label="禁用开始时间">
              <span>–</span>
              <input type="time" data-focus-end="${index}" value="${slot.end}" aria-label="禁用结束时间">
              <button type="button" class="focus-remove" data-remove-focus="${index}" aria-label="删除这个时段">删除</button>
            </div>
            <div class="focus-slot-days">${weekDays.map((day, dayIndex) => `<label><input type="checkbox" data-focus-day="${index}" value="${dayIndex}" ${slot.days.includes(dayIndex) ? 'checked' : ''}>周${day}</label>`).join('')}</div>
          </div>`).join('')}
        <div class="focus-actions">
          <button type="button" class="focus-add" id="add-focus-slot" ${slots.length >= maxFocusSlots ? 'disabled' : ''}>＋ 新增时段</button>
          <button class="parent-button" type="button" id="save-focus-plan">保存</button>
        </div>
      </div>
    </div>
    <span class="command-status" data-command-status="focusPlan" role="status" aria-live="polite"></span>`;
}

$('#focus-plan')?.addEventListener('click', (event) => {
  if (event.target.closest('.focus-plan-summary')) {
    focusOpen = !focusOpen;
    const slots = $('#focus-plan .focus-slots');
    slots.hidden = !focusOpen;
    $('#focus-plan .focus-plan-summary').setAttribute('aria-expanded', String(focusOpen));
    return;
  }
  const remove = event.target.closest('[data-remove-focus]');
  if (remove) {
    const slots = readFocusDraft().filter((_, index) => index !== Number(remove.dataset.removeFocus));
    focusDraft = { ...currentFocusPlan(), slots };
    renderFocusPlan(true);
    return;
  }
  if (event.target.closest('#add-focus-slot')) {
    focusDraft = { ...currentFocusPlan(), slots: [...readFocusDraft(), { start: '08:00', end: '12:00', days: [1, 2, 3, 4, 5] }].slice(0, maxFocusSlots) };
    renderFocusPlan(true);
    return;
  }
  if (event.target.closest('#save-focus-plan')) {
    if (!session.bound) return openBinding();
    submitFocusPlan({ enabled: true, slots: readFocusDraft() });
    return;
  }
});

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
  familyControl.innerHTML = `<div class="kb-card"><div class="kb-card-head"><b>设备好友管理</b><span>同步到设备通讯录</span></div>${family.map((member) => {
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
const parentCommerce = createCommerceStore({ onChange: (state) => { requestCount = visibleReminders(state).length; renderDevice(); renderTraffic(); } });
requestCount = visibleReminders(parentCommerce.getState()).length;

// 流量专区承担会员入口：到期日放在副标题里，点进去是收银台。
function renderTraffic() {
  const summary = $('#traffic-summary');
  if (!summary) return;
  const { status, expiresAt } = membershipStatus(parentCommerce.getState());
  const expiry = expiresAt ? new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai' }).format(new Date(expiresAt)) : '';
  const member = status === 'active' ? `会员在期至 ${expiry}` : status === 'expired' ? '会员已到期' : '会员未开通';
  summary.textContent = `${member} · 流量套餐至 2029-09-25`;
}
renderTraffic();
renderDevice();
watchCommerce(parentCommerce);
post('parent-device-ready');
