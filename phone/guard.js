import { initialParentState } from './parent-commands.js';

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
let activeHistory = 'listen';
let locationRequest = null;
let toastTimer;
let historyKey = '';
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
const locationTimeFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Shanghai' });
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
function historyRows(kind, limit = Infinity) {
  const listening = kind === 'listen';
  const items = session.bound ? (listening ? session.listeningHistory : session.chatHistory) || [] : [];
  if (!items.length) {
    const label = listening ? '收听记录' : '聊天记录';
    return `<div class="guard-empty">${icon(listening ? 'headphones' : 'message-circle')}<strong>${session.bound ? '暂无' : '连接后查看'}${label}</strong></div>`;
  }
  return items.slice(0, limit).map((item, index) => {
    const details = listening
      ? [item.episodeTitle, item.playedAt && clock(item.playedAt)].filter(Boolean).join(' · ')
      : [item.tags?.join(' · '), item.askedAt && clock(item.askedAt)].filter(Boolean).join(' · ');
    const artwork = listening
      ? `<img src="${escapeHTML(item.cover || './assets/bobo-modes/stories.webp')}" alt="">`
      : `<span class="guard-chat-icon">${icon('message-circle')}</span>`;
    return `<button class="guard-history-item" type="button" data-record-kind="${kind}" data-record-index="${index}">${artwork}<span><strong>${escapeHTML(listening ? item.title : item.summary)}</strong>${details ? `<small>${escapeHTML(details)}</small>` : ''}</span>${icon('chevron-right')}</button>`;
  }).join('');
}
function renderHistory() {
  const nextKey = JSON.stringify([activeHistory, session.bound, session.listeningHistory, session.chatHistory]);
  if (nextKey === historyKey) return;
  historyKey = nextKey;
  all('[data-history]').forEach((button) => { const selected = button.dataset.history === activeHistory; button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1; });
  $('#guard-history-list').setAttribute('aria-labelledby', `${activeHistory === 'listen' ? 'listen' : 'chat'}-history-tab`);
  $('#guard-history-list').innerHTML = historyRows(activeHistory, 2);
  $('.guard-all-history').innerHTML = `查看${activeHistory === 'listen' ? '收听' : '聊天'}记录${icon('arrow-right')}`;
}
function render() {
  const poweredOff = session.bound && session.powered === false;
  const state = !session.bound ? 'unbound' : session.online === true ? 'online' : 'offline';
  page.dataset.state = state;
  mapSection.inert = state !== 'online';
  if (state !== 'online') mapSection.classList.remove('is-revealing');
  $('.guard-story').inert = state === 'online';
  $('.guard-story').setAttribute('aria-hidden', String(state === 'online'));
  const babyName = session.babyName || '';
  all('[data-baby-name]').forEach((node) => node.textContent = babyName || '宝贝');
  // 还没有宝贝资料时，不显示默认昵称和头像。
  $('.guard-child [data-baby-name]').textContent = babyName || '没有宝贝信息';
  $('#child-initial').textContent = babyName.slice(0, 1);
  $('.guard-avatar').hidden = !babyName;
  // 未绑定前没有家庭通讯录，先收起消息入口。
  const messageBubble = $('.guard-icon');
  if (messageBubble) messageBubble.hidden = !session.bound;
  $('#connection-label').textContent = state === 'unbound' ? '尚未绑定设备'
    : poweredOff ? '设备未开机'
    : state === 'online' ? '设备在线'
    : session.online === false ? '设备离线' : '等待设备连接';
  $('#connection-meta').textContent = state === 'online' && session.battery != null ? `电量 ${session.battery}%`
    : state === 'offline' && session.lastSync ? `最后同步 ${dateTime(session.lastSync)}` : '';
  $('#guard-bind').hidden = session.bound;
  // 还没完成设备绑定前，只留扫码连接入口，隐藏使用时长和活动记录。
  $('.guard-usage').hidden = !session.bound;
  $('.guard-discover').hidden = !session.bound;
  $('.guard-resources').hidden = !session.bound;
  $('#guard-location').hidden = !session.bound;
  const locationCaption = state === 'offline' ? '最后已知位置' : '最近位置';
  $('#location-caption').textContent = state === 'offline' && session.location ? `${locationCaption} · 演示` : locationCaption;
  $('#location-name').textContent = session.location?.name || '等待设备上报位置';
  const locationTime = state === 'online' ? locationTimeFormat : dateTimeFormat;
  $('#location-time').textContent = session.location?.updatedAt ? `${locationTime.format(session.location.updatedAt)} 上报` : '';
  $('#map-pin').hidden = !session.location;
  $('#map-empty').hidden = Boolean(session.location);
  renderLocationDetail();
  $('.guard-contact [data-parent-action="call"]').disabled = state !== 'online';
  $('#used-minutes').textContent = session.bound ? Math.floor(session.usedTodayMinutes || 0) : '—';
  $('#limit-summary').textContent = session.bound ? session.dailyLimit == null ? '未设置每日限额' : `每日限额 ${session.dailyLimit} 分钟` : '连接后查看';
  const used = session.bound ? session.usedTodayMinutes || 0 : 0;
  const max = session.dailyLimit || Math.max(used, 60);
  $('.guard-progress').setAttribute('aria-valuemax', max);
  $('.guard-progress').setAttribute('aria-valuenow', Math.min(used, max));
  $('.guard-progress span').style.width = `${Math.min(100, used / max * 100)}%`;
  // 限额回执同样只在需要处理时提示（离线待生效 / 未收到回执），成功不挂小字。
  const limitCommand = session.commands?.dailyLimit;
  const usageCaption = ['saved', 'offline', 'unconfirmed', 'rejected'].includes(limitCommand?.phase)
    ? limitCommand.text
    : (session.limitReached ? '已达今日限额' : '');
  if ($('#usage-caption').textContent !== usageCaption) $('#usage-caption').textContent = usageCaption;
  renderHistory();
}
function openDialog(title, html) {
  $('#guard-dialog-body').innerHTML = `<div class="guard-dialog-head"><h2 id="guard-dialog-title">${title}</h2><button type="button" data-dialog-close aria-label="关闭">${icon('x')}</button></div>${html}`;
  if (!dialog.open) dialog.showModal();
  post('kidbuddy-immersive', { on: true });
}
function openLimit() {
  if (!session.bound) return openBinding();
  const value = session.dailyLimit || 60;
  openDialog('每日使用限额', `<p>适用于收听和 AI 对话。通话和 SOS 不受限。</p><form id="guard-limit-form"><div class="guard-limit-value"><output id="limit-output">${value}</output><small>分钟 / 天</small></div><input class="guard-limit-slider" name="limit" aria-label="每日使用时长" type="range" min="${Math.min(15,value)}" max="${Math.max(180,value)}" step="1" value="${value}"><div class="guard-presets">${[30,60,90,120].map((n) => `<button type="button" data-limit-preset="${n}" aria-pressed="${n === value}">${n} 分钟</button>`).join('')}</div><label class="guard-limit-unlimited"><input name="unlimited" type="checkbox" ${session.dailyLimit == null ? 'checked' : ''}>暂不限制使用时长</label>${session.online === true ? '' : '<p>联网后下发。</p>'}<button class="guard-primary" type="submit">保存设置${icon('arrow-right')}</button></form>`);
  const form = $('#guard-limit-form');
  const updateValue = () => { $('#limit-output').textContent = form.elements.limit.value; form.elements.unlimited.checked = false; all('[data-limit-preset]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.limitPreset === form.elements.limit.value))); };
  form.elements.limit.addEventListener('input', updateValue);
  all('[data-limit-preset]').forEach((b) => b.onclick = () => { form.elements.limit.value = b.dataset.limitPreset; updateValue(); });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = form.elements.unlimited.checked ? null : Number(form.elements.limit.value);
    post('parent-send-command', { name: 'dailyLimit', value });
    dialog.close();
  });
}
function openBinding() {
  if (dialog.open) dialog.close();
  if (embedded) post('open-setup');
  else location.href = './interaction.html';
}
function openRecord(kind, index) {
  const record = (kind === 'listen' ? session.listeningHistory : session.chatHistory)?.[index];
  if (!record || !session.bound) return;
  if (kind === 'chat') openDialog('和啵啵聊了什么', `
    <div class="guard-chat-summary">
      <strong>${escapeHTML(record.summary)}</strong>
      <div class="guard-tags">${(record.tags || []).map((tag) => `<span>${escapeHTML(tag)}</span>`).join('')}</div>
      <small>${dateTime(record.askedAt)} · 原始对话</small>
    </div>
    <div class="guard-chat-thread" role="log" aria-label="和啵啵的原始对话">
      <div class="chat-bubble is-child"><span>${escapeHTML(session.babyName || '宝贝')}</span><p>${escapeHTML(record.question)}</p></div>
      <div class="chat-bubble is-bobo"><span>啵啵</span><p>${escapeHTML(record.answer)}</p></div>
    </div>`);
  else openDialog(escapeHTML(record.title), `<p>${escapeHTML(record.episodeTitle || '最近收听')}</p><div class="guard-transcript"><strong>收听足迹</strong><p>${dateTime(record.playedAt)}<br>上次听到 ${Math.floor((record.progressSeconds || 0) / 60)} 分 ${(record.progressSeconds || 0) % 60} 秒</p></div><button class="guard-primary" type="button" data-guard-action="resources">去资源页找故事${icon('arrow-right')}</button>`);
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
  const history = event.target.closest('[data-history]');
  if (history) { activeHistory = history.dataset.history; renderHistory(); return; }
  const record = event.target.closest('[data-record-kind]');
  if (record) return openRecord(record.dataset.recordKind, Number(record.dataset.recordIndex));
  const action = event.target.closest('[data-guard-action]')?.dataset.guardAction;
  if (action === 'bind') openBinding();
  if (action === 'limit') openLimit();
  if (action === 'profile') openDialog('宝贝信息', `<div class="guard-transcript"><strong>${escapeHTML(session.babyName || '没有宝贝信息')}</strong><p>${session.bound ? `家庭身份：${escapeHTML(session.familyRole || '家长')}<br>已绑定 Kid Buddy` : '还没有绑定设备，连接后完善宝贝资料。'}</p></div><button class="guard-primary" type="button" data-guard-action="${session.bound ? 'manage' : 'bind'}">${session.bound ? '前往我的' : '连接设备'}${icon('arrow-right')}</button>`);
  if (action === 'refresh-location') requestLocation();
  if (action === 'location') openLocation();
  if (action === 'history') openDialog(activeHistory === 'listen' ? '收听记录' : '聊天记录', historyRows(activeHistory));
  if (action === 'resources' || action === 'manage') {
    if (dialog.open) dialog.close();
    if (embedded) post(action === 'resources' ? 'open-resources' : 'open-manage');
    else location.href = `./interaction.html?phoneScreen=${action}`;
  }
});
$('.guard-history-tabs').addEventListener('keydown', (event) => { if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); activeHistory = activeHistory === 'listen' ? 'chat' : 'listen'; renderHistory(); $(`[data-history="${activeHistory}"]`).focus(); } });
dialog.addEventListener('close', () => post('kidbuddy-immersive', { on: false }));
dialog.addEventListener('click', (event) => { if (event.target === dialog && event.clientY < dialog.getBoundingClientRect().top) dialog.close(); });
mapSection.addEventListener('animationend', (event) => {
  if (event.animationName === 'guard-map-reveal') mapSection.classList.remove('is-revealing');
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== window.parent) return;
  if (event.data?.type === 'open-guard-location') return openLocation();
  if (event.data?.type === 'guard-enter') {
    page.scrollTop = 0;
    if (page.dataset.state === 'online' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mapSection.classList.add('is-revealing');
    }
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
