import { worldCollections } from './catalog.js';
import { createCommerceStore, contentAccess, membershipPlans, membershipStatus } from '../shared/commerce.js';
import { watchCommerce } from './commerce-watch.js';

const albums = worldCollections.flatMap((collection) => collection.albums.map((album) => ({ ...album, collectionId: collection.id, collectionTitle: collection.title })));
const queryInput = document.querySelector('#resource-query');
const clearButton = document.querySelector('#resource-clear');
const categories = document.querySelector('#resource-categories');
const grid = document.querySelector('#resource-grid');
const sort = document.querySelector('#resource-sort');
const empty = document.querySelector('#resource-empty');
const state = { category: 'all', query: '', sort: 'recommended' };
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const send = (message, standalone) => {
  if (window.parent !== window) window.parent.postMessage(message, location.protocol === 'file:' ? '*' : location.origin);
  else location.href = standalone;
};
const purchase = (albumId = 'membership') => send({ type: 'open-purchase', albumId }, `./index.html#membership?purchase=${encodeURIComponent(albumId)}`);
const card = (album, commerceState) => {
  const access = contentAccess(album, commerceState);
  const badge = access.kind === 'vip' && access.allowed ? '会员可听' : access.label;
  return `<button class="resource-card" type="button" data-album="${escape(album.id)}" aria-label="${escape(album.title)}，${access.allowed ? '在啵啵播放' : '查看会员权益'}"><div class="resource-card-cover"><img src="${escape(album.cover)}" alt="${escape(album.title)}封面" loading="lazy"><span class="resource-card-badge ${access.kind !== 'vip' ? 'is-free' : ''}">${badge}</span></div><strong class="resource-card-title">${escape(album.title)}</strong><span class="resource-card-footer ${access.allowed ? '' : 'is-locked'}"><svg aria-hidden="true"><use href="#${access.allowed ? 'resource-play' : 'resource-arrow'}"/></svg>${access.allowed ? '在啵啵播放' : '解锁收听'}</span></button>`;
};
const render = (commerceState = commerce.getState()) => {
  const membership = membershipStatus(commerceState);
  const monthly = membershipPlans.find((plan) => plan.id === 'monthly');
  document.querySelector('#resource-member-title').textContent = membership.active ? '会员权益' : '开通会员';
  document.querySelector('#resource-member-detail').textContent = membership.active
    ? `会员有效期至 ${new Date(membership.expiresAt).toLocaleDateString('zh-CN')}`
    : `¥${monthly.price} / ${monthly.period}`;
  const filtered = albums.filter((album) => (state.category === 'all' || album.collectionId === state.category) && `${album.title} ${album.collectionTitle}`.toLocaleLowerCase().includes(state.query));
  if (state.sort === 'free') filtered.sort((first, second) => Number(contentAccess(second, commerceState).kind !== 'vip') - Number(contentAccess(first, commerceState).kind !== 'vip'));
  if (state.sort === 'name') filtered.sort((first, second) => first.title.localeCompare(second.title, 'zh-CN'));
  const columns = [[], []];
  filtered.forEach((album, index) => columns[index % 2].push(card(album, commerceState)));
  grid.innerHTML = columns.map((column) => `<div class="resource-column">${column.join('')}</div>`).join('');
  grid.hidden = filtered.length === 0;
  empty.hidden = filtered.length > 0;
  document.querySelector('#resource-count').textContent = `${filtered.length} 部`;
  clearButton.hidden = !queryInput.value;
  categories.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.category === state.category)));
};
const commerce = createCommerceStore({ onChange: render });
categories.innerHTML = [{ id: 'all', title: '全部' }, ...worldCollections].map((collection) => `<button type="button" data-category="${escape(collection.id)}" aria-pressed="${collection.id === 'all'}">${escape(collection.title)}</button>`).join('');
categories.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  state.category = button.dataset.category;
  button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  render();
});
queryInput.addEventListener('input', () => { state.query = queryInput.value.trim().toLocaleLowerCase(); render(); });
clearButton.addEventListener('click', () => { queryInput.value = ''; state.query = ''; render(); queryInput.focus(); });
sort.addEventListener('change', () => { state.sort = sort.value; render(); });
document.querySelector('#resource-reset').addEventListener('click', () => {
  queryInput.value = ''; state.query = ''; state.category = 'all'; state.sort = 'recommended'; sort.value = 'recommended'; render();
  categories.scrollTo({ left: 0, behavior: 'smooth' });
});
document.querySelector('#resource-member').addEventListener('click', () => purchase());
document.querySelector('#resource-history').addEventListener('click', () => send({ type: 'open-children' }, './index.html#children'));
grid.addEventListener('click', (event) => {
  const album = albums.find((item) => item.id === event.target.closest('[data-album]')?.dataset.album);
  if (!album) return;
  if (!contentAccess(album, commerce.getState()).allowed) return purchase(album.id);
  send({ type: 'cast-album', albumId: album.id }, `./interaction.html?cast=${encodeURIComponent(album.id)}&phoneScreen=resources`);
});

render();
watchCommerce(commerce);
