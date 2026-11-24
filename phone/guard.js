import './family-play.js';
import { mountSoundBeanParent } from './sound-bean.js';
import { habitResultKey } from '../shared/family-play.js';
import { beanPrefix } from '../shared/sound-bean.js';
import { initialParentState } from './parent-commands.js';
import { renderChatRecord } from './chat-record.js';
import { companionKey, readCompanion } from '../device/companion-progress.js';
import { renderGuardTimeline } from './guard-timeline.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const embedded = window.parent !== window;
const post = (type, detail = {}) => { if (embedded) window.parent.postMessage({ type, ...detail }, location.origin); };
const page = $('.guard-page');
const dialog = $('#guard-dialog');
const mapSection = $('.guard-map-expand');
const refreshButton = $('.guard-map-refresh');
let session = { ...initialParentState(), bound: false, babyName: null, familyRole: null };
let locationRequest = null;
let toastTimer;
let lastTimeline = '';
let lastCompanion;
const paths = {
  'signal': '<path d="M4 18v2m5-7v7m5-12v12m5-18v18"/>',
  'wifi': '<path d="M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-8 4a3 3 0 0 1 4 0"/><circle cx="12" cy="20" r=".7" fill="currentColor"/>',
  'battery': '<rect x="2" y="6" width="18" height="12" rx="3"/><path d="M23 10v4M6 10v4m4-4v4m4-4v4"/>',
  'chevron-down': '<path d="m7 10 5 5 5-5"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  'message-circle': '<path d="M21 11.5a9 9 0 0 1-9 9c-1.4 0-2.7-.3-3.9-.9L3 21l1.4-5.1A9 9 0 1 1 21 11.5Z"/>',
  'arrow-right': '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  'arrow-up-right': '<path d="M6 18 18 6M6 6h12v12"/>',
  'refresh-cw': '<path d="M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5m-4 8a8 8 0 0 0 14 3l3-3m-5 0h5v5"/>',
  'map-pin': '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  'locate': '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  'phone': '<path d="m7 3 3 4-2 2a15 15 0 0 0 7 7l2-2 4 3-2 4C9 21 3 15 3 7Z"/>',
  'mic': '<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>',
  'headphones': '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="12" width="4" height="9" rx="2"/><rect x="17" y="12" width="4" height="9" rx="2"/>',
  'x': '<path d="m6 6 12 12M6 18 18 6"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths['chevron-right']}</svg>`;
all('[data-icon]').forEach((node) => node.outerHTML = icon(node.dataset.icon));
const clockFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
const dateTimeFormat = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
const clock = (value) => value ? clockFormat.format(value) : '时间待同步';
const dateTime = (value) => value ? dateTimeFormat.format(value) : '尚未同步';
const toast = (text) => {
  $('#toast').textContent = text;
  $('#toast').classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('is-visible'), 2600);
};
function renderLocationRefresh() {
  refreshButton.setAttribute('aria-disabled', String(Boolean(locationRequest)));
  $('#map-refresh-copy').textContent = locationRequest ? '正在获取位置…' : '刷新位置';
}

function finishLocationRefresh(message) {
  clearTimeout(locationRequest.timeout);
  locationRequest = null;
  renderLocationRefresh();
  toast(message);
}

function requestLocation() {
  if (!session.bound || session.online !== true || locationRequest) return;
  locationRequest = {
    previousReport: session.location?.updatedAt ?? 0,
    timeout: setTimeout(() => finishLocationRefresh('暂未收到设备位置，可以再试一次'), 5000),
  };
  renderLocationRefresh();
  post('device-location-request');
}
const beanParent = mountSoundBeanParent(document.getElementById('guard-sound-beans'), { isBound: () => session.bound });

function renderDay() {
  if (!session.bound) return;
  if (!lastCompanion || session.online === true) lastCompanion = readCompanion();
  const day = renderGuardTimeline(session, lastCompanion, { escapeHTML, clock });
  const dateNode = $('#guard-day-date');
  dateNode.dateTime = day.date;
  dateNode.textContent = day.dateLabel;
  $('#guard-listening-time').textContent = day.listened;
  $('#guard-stage').textContent = day.stage;
  if (lastTimeline !== day.list) {
    $('#guard-timeline').innerHTML = day.list;
    lastTimeline = day.list;
  }
  $('#guard-timeline-empty').hidden = Boolean(day.list) || beanParent.hasToday();
}

function render() {
  beanParent.refresh();
  $('#guard-clock').textContent = clock(Date.now());
  const state = !session.bound ? 'unbound' : session.online === true ? 'online' : 'offline';
  const becameOnline = state === 'online' && page.dataset.state !== 'online';
  page.dataset.state = state;
  if (becameOnline) mapSection.open = true;
  if (state === 'offline' && !session.location) mapSection.open = false;
  $('.guard-story').inert = session.bound;
  $('.guard-story').setAttribute('aria-hidden', String(session.bound));
  const babyName = session.babyName || '';
  all('[data-baby-name]').forEach(node => node.textContent = babyName || '宝贝');
  $('.guard-child [data-baby-name]').textContent = babyName || '没有宝贝信息';
  $('.guard-avatar').hidden = !babyName;
  $('#guard-bind').hidden = session.bound;
  $('#guard-device-card').hidden = !session.bound;
  $('#guard-day').hidden = !session.bound;
  if (!session.bound) {
    lastTimeline = '';
    lastCompanion = null;
    $('#guard-timeline').replaceChildren();
    return;
  }
  $('#connection-label').textContent = state === 'online' ? '设备在线' : session.powered === false ? '设备未开机'
    : session.online === false ? '设备离线' : '等待设备连接';
  $('#connection-meta').textContent = [
    session.battery != null && '电量 ' + session.battery + '%',
    session.lastSync && '同步于 ' + dateTime(session.lastSync),
  ].filter(Boolean).join(' · ');
  $('#location-caption').textContent = state === 'offline' ? '最后已知位置' : '最近位置';
  $('#location-name').textContent = session.location?.name || '等待设备上报位置';
  $('#location-time').textContent = session.location?.updatedAt ? clock(session.location.updatedAt) + ' 上报' : '';
  $('#map-pin').hidden = !session.location;
  $('#map-empty').hidden = Boolean(session.location);
  refreshButton.disabled = state !== 'online';
  $('.guard-contact [data-parent-action="call"]').disabled = state !== 'online';
  renderLocationDetail();
  renderDay();
}
function openDialog(title, html) {
  $('#guard-dialog-body').innerHTML = `<div class="guard-dialog-head"><h2 id="guard-dialog-title">${title}</h2><button type="button" data-dialog-close aria-label="关闭">${icon('x')}</button></div>${html}`;
  if (!dialog.open) dialog.showModal();
  post('kidbuddy-immersive', { on: true });
}
function openBinding() {
  if (dialog.open) dialog.close();
  if (embedded) post('open-setup');
  else location.href = './interaction.html';
}
function openRecord(kind, index) {
  const record = (kind === 'listen' ? session.listeningHistory : session.chatHistory)?.[index];
  if (!record || !session.bound) return;
  if (kind === 'chat') openDialog('和啵啵聊了什么', renderChatRecord(record, session.babyName));
  else openDialog(escapeHTML(record.title), `<p>${escapeHTML(record.episodeTitle || '最近收听')}</p><div class="guard-transcript"><strong>收听足迹</strong><p>${dateTime(record.playedAt)}<br>上次听到 ${Math.floor((record.progressSeconds || 0) / 60)} 分 ${(record.progressSeconds || 0) % 60} 秒</p></div><button class="guard-primary" type="button" data-guard-action="resources">去找故事${icon('arrow-right')}</button>`);
}

function renderLocationDetail() {
  const status = $('#guard-location-detail-status');
  if (!dialog.open || !status) return;
  const { bound, online, location } = session;
  $('#guard-dialog-title').textContent = location?.name || '等待位置同步';
  $('#guard-location-detail-map').hidden = !location;
  if (location) {
    const connection = online === true ? '设备在线' : online === false ? '设备离线，显示最后上报的位置' : '等待设备连接，显示最后上报的位置';
    status.textContent = `${connection} · ${dateTime(location.updatedAt)} 上报`;
  } else {
    status.textContent = bound ? '收到设备上报后，这里会显示位置。' : '绑定设备后可查看位置。';
  }
}

function openLocation() {
  openDialog('位置详情', `
    <img class="guard-dialog-map" id="guard-location-detail-map" src="./assets/guard/neighborhood.png" alt="街区示意地图" hidden>
    <p id="guard-location-detail-status" role="status"></p>
    <p class="guard-detail-note">演示位置 · © OpenStreetMap contributors · © OpenMapTiles</p>
  `);
  renderLocationDetail();
}

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-dialog-close]')) return dialog.close();
  const record = event.target.closest('[data-record-kind]');
  if (record) return openRecord(record.dataset.recordKind, Number(record.dataset.recordIndex));
  const action = event.target.closest('[data-guard-action]')?.dataset.guardAction;
  if (action === 'bind') openBinding();
  if (action === 'profile') openDialog('宝贝信息', `<div class="guard-transcript"><strong>${escapeHTML(session.babyName || '没有宝贝信息')}</strong><p>${session.bound ? `家庭身份：${escapeHTML(session.familyRole || '家长')}<br>已绑定 Kid Buddy` : '还没有绑定设备，连接后完善宝贝资料。'}</p></div><button class="guard-primary" type="button" data-guard-action="${session.bound ? 'manage' : 'bind'}">${session.bound ? '查看儿童档案' : '连接设备'}${icon('arrow-right')}</button>`);
  if (action === 'refresh-location') requestLocation();
  if (action === 'location') openLocation();
  if (action === 'voice' && session.bound) {
    if (embedded) post('open-messages', { action: 'voice' });
    else location.href = './index.html#messages';
  }
  if (action === 'resources' || action === 'manage') {
    if (dialog.open) dialog.close();
    if (embedded) post(action === 'resources' ? 'open-resources' : 'open-manage');
    else location.href = `./interaction.html?phoneScreen=${action}`;
  }
});
dialog.addEventListener('close', () => post('kidbuddy-immersive', { on: false }));
dialog.addEventListener('click', (event) => { if (event.target === dialog && event.clientY < dialog.getBoundingClientRect().top) dialog.close(); });
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== window.parent) return;
  if (event.data?.type === 'open-guard-location') return openLocation();
  if (event.data?.type === 'guard-enter') {
    page.scrollTop = 0;
    renderDay();
    return;
  }
  if (event.data?.type !== 'parent-device-state') return;
  const wasBound = session.bound;
  session = { ...session, ...event.data.state };
  if (wasBound && !session.bound && dialog.open) dialog.close();
  if (locationRequest) {
    if (!session.bound || session.online === false) finishLocationRefresh('设备已断开连接，暂时无法刷新位置');
    else if (session.location?.updatedAt > locationRequest.previousReport) finishLocationRefresh('设备位置已更新');
  }
  render();
});
render();
post('parent-device-ready');

window.addEventListener('storage', event => {
  if (event.key === companionKey || event.key === habitResultKey || event.key === null || event.key.startsWith(beanPrefix)) renderDay();
});
setInterval(() => { if (!document.hidden) render(); }, 60000);
