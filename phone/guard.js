import { boboOutfits } from '../shared/ip-friends.js';
import { mountUnreadBadge } from './unread-badge.js';
import { mountSoundBeanParent } from './sound-bean.js';
import { guardCameraKey, guardDate, guardSosKey, readCameraHistory } from '../shared/guard-activity.js';
import { beanAlbumEnabled, beanPrefix, isBeanPhoto } from '../shared/sound-bean.js';
import { initialParentState } from './parent-commands.js';
import { renderChatRecord } from './chat-record.js';
import { companionKey, readCompanion, stageProgress } from '../device/companion-progress.js';
import { renderGuardTimeline } from './guard-timeline.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const post = (type, detail = {}) => window.parent.postMessage({ type, ...detail }, location.origin);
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
  if (!session.bound || locationRequest) return;
  if (session.powered === false) return toast('波波当前未开机，暂时无法刷新位置');
  if (session.online !== true) return toast(session.online === false ? '波波流量年卡已过期，请续费后刷新位置' : '等待设备连接后再刷新位置');
  locationRequest = {
    previousReport: session.location?.updatedAt ?? 0,
    timeout: setTimeout(() => finishLocationRefresh('暂未收到设备位置，可以再试一次'), 5000),
  };
  renderLocationRefresh();
  post('device-location-request');
}
mountUnreadBadge($('[data-guard-action="messages"]'));
const beanParent = mountSoundBeanParent(document.getElementById('guard-sound-beans'), { isBound: () => session.bound });

function renderDay() {
  if (!session.bound) return;
  if (!lastCompanion || session.online === true) lastCompanion = readCompanion();
  const day = renderGuardTimeline(session, lastCompanion, { escapeHTML, clock });
  const dateNode = $('#guard-day-date');
  dateNode.dateTime = day.date;
  dateNode.textContent = day.dateLabel;
  $('#guard-listening-time').textContent = day.listened;
  const limitNote = $('#guard-limit-note');
  if (limitNote) {
    if (session.dailyLimit !== null && Number.isFinite(session.dailyLimit)) {
      const used = Math.max(0, Number(session.usedTodayMinutes) || 0);
      limitNote.textContent = session.limitReached ? `已达今日限额 ${session.dailyLimit} 分钟` : `限额已用 ${used}/${session.dailyLimit} 分钟`;
      limitNote.classList.toggle('is-reached', Boolean(session.limitReached));
      limitNote.hidden = false;
    } else {
      limitNote.hidden = true;
    }
  }
  const sp = stageProgress(lastCompanion);
  $('#guard-stage').textContent = `Lv.${sp.stage} ${day.stage}`;
  const outfit = boboOutfits.find(item => item.id === lastCompanion.activeOutfit && item.cost > 0);
  const statusTag = sp.isMax ? '永久保级' : sp.recovering ? '×2找回中' : `${sp.current}/${sp.span}`;
  $('#guard-growth').textContent = `${statusTag} · ⚡ ${lastCompanion.energy} 能量${outfit ? ' · ' + outfit.name : ''}`;
  const barFill = $('#guard-bond-fill');
  if (barFill) barFill.style.width = `${Math.round(sp.ratio * 100)}%`;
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
  $('.guard-avatar img').src = session.gender === 'boy' ? './assets/onboarding/account-avatar.webp' : './assets/onboarding/child.webp';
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
    : session.online === false ? '流量年卡已过期' : '等待设备连接';
  $('#connection-meta').textContent = [
    session.battery != null && '电量 ' + session.battery + '%',
    session.lastSync && '同步于 ' + dateTime(session.lastSync),
  ].filter(Boolean).join(' · ');
  $('#location-caption').textContent = state === 'offline' ? '最后已知位置' : '最近位置';
  $('#location-name').textContent = session.location?.name || '等待设备上报位置';
  $('#location-time').textContent = session.location?.updatedAt ? clock(session.location.updatedAt) + ' 上报' : '';
  $('#map-pin').hidden = !session.location;
  $('#map-empty').hidden = Boolean(session.location);
  refreshButton.disabled = false;
  refreshButton.classList.toggle('is-muted', state !== 'online');
  $('.guard-contact [data-parent-action="call"]').disabled = false;
  $('.guard-contact [data-parent-action="call"]').classList.toggle('is-muted', state !== 'online');
  renderLocationDetail();
  renderDay();
}
function openDialog(title, html) {
  delete $('#guard-dialog-body').dataset.cameraRecordId;
  $('#guard-dialog-body').innerHTML = `<div class="guard-dialog-head"><h2 id="guard-dialog-title">${title}</h2><button type="button" data-dialog-close aria-label="关闭">${icon('x')}</button></div>${html}`;
  if (!dialog.open) dialog.showModal();
  post('kidbuddy-immersive', { on: true });
}
function openBinding() {
  if (dialog.open) dialog.close();
  post('open-setup');
}
function syncCameraDialogPhoto() {
  const id = dialog.open && $('#guard-dialog-body').dataset.cameraRecordId;
  if (!id) return;
  const slot = $('#guard-dialog-body [data-camera-photo-slot]');
  if (!slot) return;
  const entry = readCameraHistory().find(item => item.id === id);
  slot.innerHTML = entry && beanAlbumEnabled() && isBeanPhoto(entry.photo)
    ? `<img class="guard-camera-photo" src="${entry.photo}" alt="孩子当时拍下的照片">`
    : '';
}
function openCameraRecord(id) {
  const entry = readCameraHistory().find(item => item.id === id);
  if (!session.bound || !entry) return;
  const photo = beanAlbumEnabled() && isBeanPhoto(entry.photo)
    ? `<img class="guard-camera-photo" src="${entry.photo}" alt="孩子当时拍下的照片">` : '';
  const heading = entry.mode === 'word' ? '拍照识单词' : '拍照识物';
  openDialog(heading, `<div data-camera-photo-slot>${photo}</div><div class="guard-transcript"><strong>${escapeHTML(entry.mode === 'word' ? `${entry.english} · ${entry.label}` : `${entry.label} · ${entry.english}`)}</strong>
    <p>${escapeHTML(entry.answer)}</p><small>${dateTime(entry.at)}</small></div>
    <button class="guard-primary" type="button" data-camera-album="${escapeHTML(entry.albumId)}">去投播《${escapeHTML(entry.albumTitle)}》</button>`);
  $('#guard-dialog-body').dataset.cameraRecordId = id;
}

function openRecord(kind, index) {
  const record = (kind === 'listen' ? session.listeningHistory : session.chatHistory)?.[index];
  if (!record || !session.bound) return;
  if (kind === 'chat') openDialog('和波波聊了什么', renderChatRecord(record, session.babyName));
  else openDialog(escapeHTML(record.title), `<p>${escapeHTML(record.episodeTitle || '最近收听')}</p><div class="guard-transcript"><strong>收听足迹</strong><p>${dateTime(record.playedAt)}<br>上次听到 ${Math.floor((record.progressSeconds || 0) / 60)} 分 ${(record.progressSeconds || 0) % 60} 秒</p></div><button class="guard-primary" type="button" data-guard-action="resources">去找故事${icon('arrow-right')}</button>`);
}

function renderLocationDetail() {
  const status = $('#guard-location-detail-status');
  if (!dialog.open || !status) return;
  const { bound, online } = session;
  const location = bound && session.location;
  const track = $('#guard-dialog-body').dataset.locationTab === 'track';
  for (const button of all('button[data-location-tab]')) {
    button.setAttribute('aria-pressed', String(button.dataset.locationTab === (track ? 'track' : 'live')));
  }
  const hasTrack = Boolean(location && Number.isFinite(location.updatedAt) && guardDate(location.updatedAt) === guardDate());
  $('#guard-dialog-title').textContent = location?.name || '等待位置同步';
  $('#guard-location-detail-map').hidden = track || !location;
  $('#guard-track').hidden = !track || !hasTrack;
  if (track) {
    $('#guard-dialog-title').textContent = '今日轨迹';
    status.textContent = !bound ? '绑定设备后可查看今日轨迹。' : hasTrack ? '' : '今天还没有收到设备的位置。';
    if (hasTrack) {
      $('#guard-track-time').textContent = clock(location.updatedAt);
      $('#guard-track-last').textContent = location.name + '（最近位置）';
    }
    return;
  }
  if (location) {
    const connection = online === true
      ? '设备在线'
      : session.powered === false
        ? '设备未开机，显示最后上报的位置'
        : online === false
          ? '流量年卡已过期，显示最后上报的位置'
          : '等待设备连接，显示最后上报的位置';
    status.textContent = `${connection} · ${dateTime(location.updatedAt)} 上报`;
  } else {
    status.textContent = bound ? '收到设备上报后，这里会显示位置。' : '绑定设备后可查看位置。';
  }
}

function openGrowthLedger() {
  if (!session.bound) return;
  const progress = readCompanion();
  const sp = stageProgress(progress);
  const owned = boboOutfits.filter(item => item.cost > 0 && progress.unlockedOutfits.includes(item.id));
  const active = boboOutfits.find(item => item.id === progress.activeOutfit);
  const statusDesc = sp.isMax
    ? `已达满阶「超级铁哥们」，永久保级永不生疏${sp.starRank ? `（星光纪念 ★${sp.starRank}）` : ''}`
    : sp.recovering
      ? `久别重逢 · 互动与喂能量双倍找回中（${sp.current}/${sp.span}，历史最高 ${sp.peakPoints}）`
      : `当前进度 ${sp.current}/${sp.span}，再攒 ${sp.remaining} 升至「${sp.nextInfo.name}」（连续 3 天未用后开始缓慢生疏）`;
  const redeemRows = progress.redemptions.length
    ? progress.redemptions.slice(0, 10).map(item =>
        `<li><span>${escapeHTML(item.outfitName)}</span><b>-⚡${item.cost}</b><time>${dateTime(item.at)}</time></li>`
      ).join('')
    : '<li class="is-empty">还没有兑换过装扮</li>';
  const logRows = progress.energyLog.length
    ? progress.energyLog.slice(0, 15).map(item =>
        `<li><span>${escapeHTML(item.label)}</span><b class="${item.delta > 0 ? 'is-plus' : 'is-minus'}">${item.delta > 0 ? '+' : ''}${item.delta}⚡</b><time>${dateTime(item.at)}</time></li>`
      ).join('')
    : '<li class="is-empty">暂无能量变动记录</li>';
  openDialog('成长与能量记录', `
    <div class="guard-transcript">
      <strong>Lv.${sp.stage} ${sp.info.name} · ⚡ ${progress.energy} 能量</strong>
      <div class="guard-bond-bar is-dialog"><i style="width:${Math.round(sp.ratio * 100)}%"></i></div>
      <p>${statusDesc}</p>
      <p>当前穿戴：${escapeHTML(active?.name || '经典波波')}（已拥有 ${owned.length}/${boboOutfits.length - 1} 款装扮）</p>
    </div>
    <h3>装扮兑换记录</h3>
    <ul class="guard-ledger-list">${redeemRows}</ul>
    <h3>最近能量明细</h3>
    <ul class="guard-ledger-list">${logRows}</ul>
  `);
}

function openLocation() {
  openDialog('位置详情', `
    <div class="guard-location-tabs" role="group" aria-label="位置视图"><button type="button" data-location-tab="live">实时位置</button><button type="button" data-location-tab="track">今日轨迹</button></div>
    <img class="guard-dialog-map" id="guard-location-detail-map" src="./assets/guard/neighborhood.webp" alt="街区示意地图" hidden>
    <div id="guard-track" hidden><div class="guard-track-map"><img src="./assets/guard/neighborhood.webp" alt="家、上学路、阳光幼儿园到最近位置的今日行程轨迹">
      <svg class="guard-track-svg" viewBox="0 0 320 180" preserveAspectRatio="none" aria-hidden="true"><path d="M44 141 Q72 119 98 121 T136 94 Q147 62 185 68 T258 39"/>
        <circle cx="44" cy="141" r="5"/><circle cx="98" cy="121" r="5"/><circle cx="185" cy="68" r="5"/><circle cx="258" cy="39" r="6"/></svg><small>4G + 北斗轨迹</small></div>
      <ol class="guard-track-list"><li><time>07:50</time> 幸福小区（家附近出发）</li><li><time>08:15</time> 到达阳光幼儿园（停留）</li>
        <li><time>16:10</time> 离开阳光幼儿园</li><li><time id="guard-track-time"></time> <span id="guard-track-last"></span></li></ol></div>
    <p id="guard-location-detail-status" role="status"></p>
    <p class="guard-detail-note">4G + 北斗融合定位 · © OpenStreetMap contributors · © OpenMapTiles</p>
  `);
  $('#guard-dialog-body').dataset.locationTab = 'live';
  renderLocationDetail();
}

document.addEventListener('click', (event) => {
  const locationTab = event.target.closest('button[data-location-tab]');
  if (locationTab) {
    $('#guard-dialog-body').dataset.locationTab = locationTab.dataset.locationTab;
    return renderLocationDetail();
  }
  if (event.target.closest('[data-dialog-close]')) return dialog.close();
  const cameraRecord = event.target.closest('[data-camera-record]');
  if (cameraRecord) return openCameraRecord(cameraRecord.dataset.cameraRecord);
  const cameraAlbum = event.target.closest('[data-camera-album]');
  if (cameraAlbum) {
    dialog.close();
    return post('open-stories', { panel: 'album', albumId: cameraAlbum.dataset.cameraAlbum });
  }
  const record = event.target.closest('[data-record-kind]');
  if (record) return openRecord(record.dataset.recordKind, Number(record.dataset.recordIndex));
  const action = event.target.closest('[data-guard-action]')?.dataset.guardAction;
  if (action === 'host-back') post('return-host-app');
  if (action === 'bind') openBinding();
  if (action === 'profile') session.bound ? post('open-mine', { panel: 'profile' }) : openBinding();
  if (action === 'messages') post('open-messages');
  if (event.target.closest('[data-parent-action="call"]')) post('phone-start-call');
  if (action === 'refresh-location') requestLocation();
  if (action === 'location') openLocation();
  if (action === 'growth-ledger') openGrowthLedger();
  if (action === 'voice' && session.bound) post('open-messages', { action: 'voice' });
  if (action === 'resources') {
    if (dialog.open) dialog.close();
    post('open-stories', { panel: 'search' });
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
    if (!session.bound || session.online === false) {
      finishLocationRefresh(session.powered === false ? '波波当前未开机，暂时无法刷新位置' : '波波流量年卡已过期，暂时无法刷新位置');
    } else if (session.location?.updatedAt > locationRequest.previousReport) finishLocationRefresh('设备位置已更新');
  }
  render();
});
render();
post('parent-device-ready');

window.addEventListener('storage', event => {
  if (event.key === companionKey || event.key === guardCameraKey || event.key === guardSosKey || event.key === null || event.key.startsWith(beanPrefix)) {
    renderDay();
    syncCameraDialogPhoto();
  }
});
window.addEventListener('sound-beans-change', () => { renderDay(); syncCameraDialogPhoto(); });
window.addEventListener('companion-award', renderDay);
window.addEventListener('camera-history-change', renderDay);
window.addEventListener('sos-history-change', renderDay);
setInterval(() => { if (!document.hidden) render(); }, 60000);
