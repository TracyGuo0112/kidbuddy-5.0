import { ageGroupFromBirthday, ageGroupLabels, ageGroups } from '../shared/age-groups.js';
import { createCommerceStore, membershipStatus } from '../shared/commerce.js';
import { readFamilySetup } from '../shared/demo-reset.js';
import { beanAlbumEnabled, beanPhotoSetting } from '../shared/sound-bean.js';
import { notifySettingsKey, readNotifySettings } from '../shared/notify-settings.js';
import { familyRoster } from '../shared/family-members.js';
import { describeSchedule, scheduleClock } from '../shared/listening-schedule.js';
import { watchCommerce } from './commerce-watch.js';
import { createMineSettings } from './mine-settings.js';
import { mountAccountSubpages, renderAccountLinks } from './onboarding-account.js';

const $ = selector => document.querySelector(selector);
const main = $('#mine-main');
const sheet = $('#mine-sheet');
const sheetBody = $('#mine-sheet-body');
const profileButton = $('[data-mine-panel="profile"]');
const post = (type, detail = {}) => window.parent.postMessage({ type, ...detail }, location.origin);
const send = (name, value) => post('parent-send-command', { name, value });
const shanghaiDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' });
const controls = [
  ['bedtime', '晚安仪式', ['schedule']],
  ['ai', 'AI 对话', ['ai']],
  ['proactive', '主动陪伴', ['proactive']],
  ['focus', '上课禁用', ['focus', 'focusPlan']],
  ['limit', '每日使用时长', ['dailyLimit']],
  ['whitelist', '内容白名单', ['whitelist']],
  ['privacy', '隐私与拍照权限', ['camera']],
  ['vipReminders', '孩子想听 VIP 提醒', []],
  ['family', '家庭通讯录', ['family']],
  ['preferences', '设备播放偏好', []],
];
const isToggle = key => ['ai', 'proactive', 'vipReminders'].includes(key);
let session = {};
let ready = false;
let requestedPanel = '';
let helpOpener;
let inSubpage = false;

$('#mine-help').innerHTML = renderAccountLinks();
$('#mine-controls').innerHTML = controls.map(([key, label, commands]) => `<div class="mine-control">
  <button class="setup-account-row" type="button" data-mine-panel="${key}" disabled ${isToggle(key) ? 'role="switch" aria-checked="false"' : ''}>
    <span>${label}</span><small data-mine-summary="${key}"></small>${isToggle(key) ? '<i class="mine-toggle" aria-hidden="true"></i>' : '<i aria-hidden="true">›</i>'}
  </button>
  ${commands.map(name => `<div id="${name}-receipt" class="mine-receipt" role="status" hidden></div>`).join('')}
</div>`).join('');

function immersive() {
  post('kidbuddy-immersive', { on: inSubpage || sheet.open });
}

const help = mountAccountSubpages($('#account-root'), {
  onDelete: () => post('account-delete'),
  onSubpageChange(on) {
    inSubpage = on;
    main.hidden = on;
    if (!on) helpOpener?.focus({ preventScroll: true });
    immersive();
  },
});

function openSheet(title, html) {
  $('#mine-sheet-title').textContent = title;
  sheetBody.innerHTML = html;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  immersive();
}

function closeSheet() {
  if (sheet.open) sheet.close();
}

const settings = createMineSettings({ getSession: () => session, openSheet, closeSheet, send, refresh: () => render() });

function profile() {
  const saved = readFamilySetup().profile || {};
  return {
    name: session.babyName ?? saved.name ?? '',
    gender: session.gender ?? saved.gender ?? '',
    birthday: session.birthday ?? saved.birthday ?? '',
    ageGroup: session.ageGroup || saved.ageGroup || ageGroupFromBirthday(saved.birthday) || '3-6',
  };
}

function openProfile() {
  const child = profile();
  openSheet('儿童档案', `<form id="profile-form">
    <label class="settings-field">昵称<input name="nickname" maxlength="16" required autocomplete="off"></label>
    <fieldset><legend>性别</legend><div class="age-choices"><label><input name="gender" value="boy" type="radio" required>男</label><label><input name="gender" value="girl" type="radio">女</label></div></fieldset>
    <label class="settings-field">出生日期<input type="date" name="birthday" required max="${shanghaiDate.format(new Date())}"></label>
    <fieldset><legend>年龄段</legend><div class="age-choices">${ageGroups.map(age => `<label><input name="age" value="${age}" type="radio" required>${ageGroupLabels[age]}</label>`).join('')}</div></fieldset>
    <button type="submit" class="sheet-primary">保存并同步</button></form>`);
  const form = $('#profile-form');
  form.elements.nickname.value = child.name;
  form.elements.gender.value = child.gender;
  form.elements.birthday.value = child.birthday;
  form.elements.age.value = child.ageGroup;
  form.elements.birthday.addEventListener('change', () => {
    const age = ageGroupFromBirthday(form.elements.birthday.value);
    if (age) form.elements.age.value = age;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!session.bound) return closeSheet();
    const name = form.elements.nickname.value.trim();
    if (!name) {
      form.elements.nickname.setCustomValidity('请输入昵称');
      form.elements.nickname.reportValidity();
      form.elements.nickname.addEventListener('input', () => form.elements.nickname.setCustomValidity(''), { once: true });
      return;
    }
    const gender = form.elements.gender.value;
    const birthday = form.elements.birthday.value;
    const ageGroup = form.elements.age.value;
    post('update-child-profile', { name, gender, birthday, ageGroup });
    send('ageGroup', ageGroup);
    closeSheet();
  });
}

function openPanel(panel) {
  if (!ready) { requestedPanel = panel; return; }
  if (!session.bound) {
    $('[data-mine-connect]').focus();
    return;
  }
  if (inSubpage) help.reset();
  if (panel === 'profile') openProfile();
  else settings.open(panel);
}

function displayReceipt(name) {
  const node = $('#' + name + '-receipt');
  const status = session.commands?.[name];
  node.hidden = !session.bound || !status;
  if (node.hidden) return;
  const text = status.text || (status.phase === 'applied' ? '设备已生效' : '');
  if (node.dataset.phase === status.phase && node.firstChild?.textContent === text) return;
  node.dataset.phase = status.phase;
  node.replaceChildren(document.createTextNode(text));
  if (['rejected', 'unconfirmed'].includes(status.phase)) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.dataset.retry = name;
    retry.textContent = '重试';
    node.append(retry);
  }
}

function render(state = commerce.getState()) {
  const child = profile();
  $('#mine-name').textContent = session.bound ? child.name : '尚未绑定波波';
  $('#mine-profile-meta').hidden = !session.bound;
  $('#mine-gender').textContent = { boy: '♂ 男', girl: '♀ 女' }[child.gender] || '';
  $('#mine-age').textContent = ageGroupLabels[child.ageGroup] || '';
  const avatar = session.bound && child.gender === 'boy' ? './assets/onboarding/account-avatar.webp' : './assets/onboarding/child.webp';
  if ($('#mine-avatar').getAttribute('src') !== avatar) $('#mine-avatar').src = avatar;
  profileButton.hidden = !session.bound;
  $('[data-mine-connect]').hidden = Boolean(session.bound);
  const vip = membershipStatus(state);
  $('#mine-member-state').textContent = vip.active ? `VIP 在期 · 有效期至 ${shanghaiDate.format(vip.expiresAt)}` : vip.label;
  $('[data-mine-purchase]').textContent = vip.status === 'none' ? '立即开通' : '续费 VIP';
  $('#mine-bound-hint').hidden = Boolean(session.bound);
  const focusPlan = session.focusPlan;
  const toggles = { ai: session.aiEnabled !== false, proactive: session.proactiveEnabled !== false, vipReminders: readNotifySettings().remindersEnabled !== false };
  const summaries = {
    bedtime: session.schedule?.enabled ? describeSchedule(session.schedule) : '未开启',
    ai: toggles.ai ? '已开启' : '已关闭',
    proactive: toggles.proactive ? '已开启' : '已关闭',
    focus: session.manualDisabled ? '立即禁用中' : focusPlan?.enabled && focusPlan.slots.length ? `${focusPlan.slots.length} 个作息时段` : '未开启',
    limit: session.dailyLimit ? `${session.dailyLimit} 分钟` : '不限',
    whitelist: session.whitelist?.enabled ? `已开启 · 仅允许 ${session.whitelist.categories.length} 个分类` : '未开启（全部内容）',
    privacy: session.cameraEnabled === false ? '拍照已关闭' : (beanAlbumEnabled() ? '拍照已开 · 视角相册已开' : '拍照已开 · 相册已关'),
    vipReminders: toggles.vipReminders ? '已开启 · 22:00–07:00 静默' : '已关闭',
    family: `${familyRoster(session.familyRole, session.familyMembers || []).length} 位联系人`,
  };
  for (const [key, , commands] of controls) {
    const button = $(`[data-mine-panel="${key}"]`);
    button.disabled = !session.bound;
    if (isToggle(key)) button.setAttribute('aria-checked', String(Boolean(session.bound) && toggles[key]));
    $(`[data-mine-summary="${key}"]`).textContent = session.bound ? summaries[key] || '' : '';
    commands.forEach(displayReceipt);
  }
  displayReceipt('ageGroup');
}

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-mine-host-back')) post('return-host-app');
  else if (button.hasAttribute('data-mine-connect')) post('open-setup');
  else if (button.hasAttribute('data-mine-purchase')) post('open-purchase', { albumId: 'membership' });
  else if (button.dataset.minePanel) openPanel(button.dataset.minePanel);
  else if (button.dataset.accountRoute) { helpOpener = button; help.open(button.dataset.accountRoute); }
  else if (button.dataset.retry) {
    const name = button.dataset.retry;
    const command = session.commands?.[name];
    if (command && session.bound) send(name, command.value);
  }
});

sheet.querySelector('.sheet-close').addEventListener('click', closeSheet);
sheet.addEventListener('close', immersive);
sheet.addEventListener('click', event => {
  if (event.target !== sheet) return;
  const { top, left, bottom, right } = sheet.getBoundingClientRect();
  if (event.clientY < top || event.clientY > bottom || event.clientX < left || event.clientX > right) closeSheet();
});

window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  const message = event.data;
  if (message?.type === 'mine-open') openPanel(message.panel || 'profile');
  if (message?.type === 'parent-device-state' && message.state) {
    session = message.state;
    ready = true;
    if (!session.bound) closeSheet();
    render();
    if (requestedPanel) { const panel = requestedPanel; requestedPanel = ''; openPanel(panel); }
  }
  if (message?.type === 'phone-screen-active') {
    if (message.active) { post('parent-device-ready'); render(); immersive(); }
    else { requestedPanel = ''; closeSheet(); help.reset(); }
  }
});

const commerce = createCommerceStore({ onChange: render });
window.addEventListener('storage', e => {
  if (e.key === null || [beanPhotoSetting, notifySettingsKey].includes(e.key)) render();
});
for (const event of ['notify-settings-change', 'sound-beans-change']) window.addEventListener(event, () => render());
watchCommerce(commerce);
const updateClock = () => { $('#mine-clock').textContent = scheduleClock(); };
setInterval(updateClock, 15000);
updateClock();
render();
post('parent-device-ready');
