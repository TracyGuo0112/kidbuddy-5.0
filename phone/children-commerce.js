import { createCommerceStore, contentAccess, membershipStatus } from '../shared/commerce.js';
import { createPersonalLibraryStore } from '../shared/personal-library-store.js';
import { playableAlbums, worldCollections } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';

const expiryDate = (value) => new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai' }).format(value).replaceAll('/', '-');
const calendarDay = (value) => Date.parse(`${expiryDate(value)}T00:00:00+08:00`);
const parentMessage = (message) => window.parent.postMessage(message, location.protocol === 'file:' ? '*' : location.origin);
const albumFor = (element) => playableAlbums.find((album) => album.id === element.dataset.albumId);
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const formatTime = (elapsed) => `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`;

const renderMembership = (state) => {
  const membership = membershipStatus(state);
  const card = document.querySelector('.membership-card');
  card.dataset.status = membership.status;
  const expiredDays = membership.expiresAt ? Math.max(1, Math.round((calendarDay(Date.now()) - calendarDay(membership.expiresAt)) / 86400000)) : 0;
  document.querySelector('.vip-badge').hidden = !membership.active;
  document.querySelector('.member-expiry').textContent = membership.active
    ? `会员将于 ${expiryDate(membership.expiresAt)} 到期`
    : membership.status === 'none' ? '还没有开通会员' : `会员已过期${expiredDays}天`;
  document.querySelector('.renew-button').textContent = membership.active ? '续费VIP' : membership.status === 'none' ? '立即开通' : '立即续费';
};

// 统计全部来自本机的收听与收藏记录，不再展示预置数字。
const renderStats = (state) => {
  const albumIds = new Set(state.recent.map((entry) => entry.albumId));
  const days = new Set(state.recent.map((entry) => new Date(entry.playedAt || Date.now()).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })));
  const values = { albums: `${albumIds.size}个`, subscribed: `${state.subscriptions.length}个`, records: `${state.recent.length}条`, days: `${days.size}天` };
  Object.entries(values).forEach(([key, text]) => {
    const node = document.querySelector(`[data-stat="${key}"]`);
    if (node) node.textContent = text;
  });
};

const renderProfile = (state) => {
  const name = typeof state?.babyName === 'string' ? state.babyName : '';
  const label = document.querySelector('[data-member-name]');
  const avatar = document.querySelector('[data-member-avatar]');
  if (label) label.textContent = name || '我的宝贝';
  if (avatar) {
    avatar.hidden = !name;
    avatar.textContent = name.slice(0, 1) || '';
  }
};

const albumCard = (album, progress, commerceState) => {
  const access = contentAccess(album, commerceState);
  const episode = album.episodes.find((item) => item.id === progress?.episodeId);
  const subtitle = episode ? `第${String(episode.number).padStart(2, '0')}集 · ${formatTime(progress.elapsed)}` : `共 ${album.episodes.length} 集`;
  return `<article class="album-item">
    <button class="album" type="button" data-title="${escapeHTML(album.title)}" data-album-id="${escapeHTML(album.id)}" data-access="${escapeHTML(album.access)}" aria-label="${escapeHTML(album.title)}${access.kind === 'vip' ? '，VIP' : ''}，${subtitle}">
      <span class="album-cover catalog-cover" aria-hidden="true"><img src="${escapeHTML(album.cover)}" alt="" draggable="false">${access.kind === 'vip' ? '<span class="album-access">VIP</span>' : ''}</span>
      <span class="album-title">${escapeHTML(album.title)}</span>
      <span class="album-subtitle">${subtitle}</span>
    </button>
  </article>`;
};
const renderLibrary = (state, commerceState) => {
  const query = document.querySelector('#story-search').value.trim().toLocaleLowerCase();
  const renderPanel = (kind, entries) => {
    const matches = entries.map((entry) => ({ album: playableAlbums.find((album) => album.id === entry.albumId), progress: state.recent.find((recent) => recent.albumId === entry.albumId) }))
      .filter(({ album }) => album && album.title.toLocaleLowerCase().includes(query));
    const panel = document.querySelector(`#${kind}-albums`);
    const scrollLeft = panel.scrollLeft;
    const focused = document.activeElement;
    const focusId = panel.contains(focused) ? focused.dataset.albumId : null;
    panel.innerHTML = matches.map(({ album, progress }) => albumCard(album, progress, commerceState)).join('');
    // Playback updates must preserve the parent's browsing position and keyboard focus.
    if (focusId) [...panel.querySelectorAll('button')].find((button) => button.dataset.albumId === focusId)?.focus({ preventScroll: true });
    panel.scrollLeft = scrollLeft;
    const empty = document.querySelector(`#${kind}-empty`);
    empty.hidden = matches.length > 0;
    empty.textContent = query ? '未找到专辑' : kind === 'recent' ? '暂无收听记录' : '可在设备播放器中收藏专辑';
  };
  renderPanel('recent', state.recent);
  renderPanel('subscribed', state.subscriptions.map((albumId) => ({ albumId })));
  renderStats(state);
};
const commerce = createCommerceStore({ onChange: (state) => { renderMembership(state); renderLibrary(library.getState(), state); } });
const library = createPersonalLibraryStore({ collections: worldCollections, onChange: (state) => renderLibrary(state, commerce.getState()) });
const openPurchase = (albumId = 'membership') => {
  if (window.parent === window) {
    location.href = `./index.html#membership?purchase=${encodeURIComponent(albumId)}`;
    return;
  }
  parentMessage({ type: 'open-purchase', albumId });
};

document.addEventListener('click', (event) => {
  const membership = event.target.closest('.renew-button');
  const element = event.target.closest('.album[data-album-id]');
  if (!membership && !element) return;
  const album = element && albumFor(element);
  const access = album && contentAccess(album, commerce.getState());
  event.preventDefault();
  event.stopImmediatePropagation();
  if (membership) return openPurchase();
  if (!album) return;
  // Phone purchases are direct; only a child's blocked device selection creates a reminder.
  if (!access.allowed) return openPurchase(album.id);
  if (window.parent !== window) parentMessage({ type: 'cast-album', albumId: album.id });
  else location.href = `./interaction.html?cast=${encodeURIComponent(album.id)}&phoneScreen=children`;
}, true);

window.addEventListener('message', (event) => {
  if (event.source !== window.parent) return;
  if (location.protocol !== 'file:' && event.origin !== location.origin) return;
  if (event.data?.type === 'prototype-membership') openPurchase();
  if (event.data?.type === 'parent-device-state') renderProfile(event.data.state);
  if (event.data?.type === 'review-scenario-change') {
    document.querySelector('#toast').classList.remove('is-visible');
    renderMembership(commerce.getState());
  }
});

renderMembership(commerce.getState());
renderLibrary(library.getState(), commerce.getState());
renderProfile(null);
// 主动握手，拿到当前的宝贝昵称；页面晚于广播加载时也能补上。
parentMessage({ type: 'parent-device-ready' });
document.querySelector('#story-search').addEventListener('input', () => renderLibrary(library.getState(), commerce.getState()));
watchCommerce(commerce);
