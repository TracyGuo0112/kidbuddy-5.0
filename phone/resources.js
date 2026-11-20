import { worldCollections } from './catalog.js';
import { createCommerceStore, contentAccess, membershipPlans, membershipStatus } from '../shared/commerce.js';
import { watchCommerce } from './commerce-watch.js';
import { addStudyItem, readStudyList, removeStudyItem, studyListKey, studyProgress } from '../shared/study-list.js';
import { createPersonalLibraryStore } from '../shared/personal-library-store.js';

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
// 学习清单：家长在资源卡片上点「＋」加进来，设备端「陪你学」按这个顺序学。
let studyList = readStudyList();
const inStudyList = (albumId) => Boolean(studyList?.items.some((item) => item.albumId === albumId));
let toastTimer;
const showToast = (text) => {
  const toast = document.querySelector('#resource-toast');
  if (!toast) return;
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 1800);
};
const albumById = (albumId) => albums.find((album) => album.id === albumId);

const card = (album, commerceState) => {
  const access = contentAccess(album, commerceState);
  const badge = access.kind === 'vip' && access.allowed ? '会员可听' : access.label;
  const added = inStudyList(album.id);
  return `<div class="resource-card-wrap"><button class="resource-card" type="button" data-album="${escape(album.id)}" aria-label="${escape(album.title)}，${access.allowed ? '在啵啵播放' : '查看会员权益'}"><div class="resource-card-cover"><img src="${escape(album.cover)}" alt="${escape(album.title)}封面" loading="lazy"><span class="resource-card-badge ${access.kind !== 'vip' ? 'is-free' : ''}">${badge}</span></div><strong class="resource-card-title">${escape(album.title)}</strong><span class="resource-card-footer ${access.allowed ? '' : 'is-locked'}"><svg aria-hidden="true"><use href="#${access.allowed ? 'resource-play' : 'resource-arrow'}"/></svg>${access.allowed ? '在啵啵播放' : '解锁收听'}</span></button><button class="resource-add${added ? ' is-added' : ''}" type="button" data-add="${escape(album.id)}" aria-label="${added ? '已在学习清单' : '加入学习清单'}" aria-pressed="${added}">${added ? '✓' : '+'}</button></div>`;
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
grid.addEventListener('click', (event) => {
  const addButton = event.target.closest('[data-add]');
  if (addButton) {
    const albumId = addButton.dataset.add;
    if (!albumId) return;
    if (inStudyList(albumId)) {
      document.querySelector('#resource-plan')?.click();
      return;
    }
    studyList = addStudyItem(studyList, albumId);
    render();
    renderPlan();
    showToast('已加入学习清单');
    return;
  }
  const album = albums.find((item) => item.id === event.target.closest('[data-album]')?.dataset.album);
  if (!album) return;
  if (!contentAccess(album, commerce.getState()).allowed) return purchase(album.id);
  send({ type: 'cast-album', albumId: album.id }, `./interaction.html?cast=${encodeURIComponent(album.id)}&phoneScreen=resources`);
});

document.querySelector('#cast-theatre').addEventListener('click', () => {
  send({ type: 'cast-album', albumId: 'play-theatre' }, './interaction.html?cast=play-theatre&phoneScreen=resources');
});

const historySheet = document.querySelector('#history-sheet');
const historyItems = document.querySelector('#history-items');
const setImmersive = (on) => {
  if (window.parent !== window) send({ type: 'kidbuddy-immersive', on });
};
const showSheet = (sheet) => {
  sheet.showModal();
  setImmersive(true);
};
const listenedAt = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai',
});
const renderHistory = ({ recent }) => {
  historyItems.innerHTML = recent.length ? recent.map((entry) => {
    const album = albumById(entry.albumId);
    const episode = album.episodes.find((item) => item.id === entry.episodeId);
    const elapsed = Math.floor(entry.elapsed);
    const details = [entry.playedAt && listenedAt.format(entry.playedAt), elapsed > 0 && `听到 ${Math.floor(elapsed / 60)} 分 ${elapsed % 60} 秒`].filter(Boolean);
    return `<li class="plan-item"><img src="${escape(album.cover)}" alt=""><span class="plan-copy"><b>${escape(album.title)}</b><small>${escape(episode.title)}</small>${details.length ? `<small>${escape(details.join(' · '))}</small>` : ''}</span></li>`;
  }).join('') : '<li class="plan-empty">还没有收听记录。<br>在啵啵上播放的专辑会出现在这里。</li>';
};
const library = createPersonalLibraryStore({
  collections: worldCollections,
  onChange(next) { if (historySheet.open) renderHistory(next); },
});
document.querySelector('#resource-history').addEventListener('click', () => {
  renderHistory(library.getState());
  showSheet(historySheet);
});
document.querySelector('#history-close').addEventListener('click', () => historySheet.close());

// 清单面板：显示已加入的内容和孩子的学习进度，可以逐项移除。
const planSheet = document.querySelector('#plan-sheet');
const planItems = document.querySelector('#plan-items');
const planCount = document.querySelector('#resource-plan-count');
const renderPlan = () => {
  const { done, total } = studyProgress(studyList);
  planCount.hidden = total === 0;
  planCount.textContent = total;
  planCount.title = total ? `共 ${total} 项，已学 ${done} 项` : '';
  if (!planItems) return;
  if (!total) {
    planItems.innerHTML = '<li class="plan-empty">还没有内容。<br>在资源卡片右上角点「＋」加进来。</li>';
    return;
  }
  planItems.innerHTML = studyList.items.map((item) => {
    const album = albumById(item.albumId);
    return `<li class="plan-item"><img src="${escape(album?.cover || '')}" alt=""><span class="plan-copy"><b>${escape(album?.title || '内容已下架')}</b><small>${item.doneAt ? '已学完' : '待学'}</small></span><button class="plan-remove" type="button" data-remove-plan="${escape(item.albumId)}" aria-label="从学习清单移除${escape(album?.title || '')}">移除</button></li>`;
  }).join('');
};
document.querySelector('#resource-plan')?.addEventListener('click', () => {
  renderPlan();
  showSheet(planSheet);
});
document.querySelector('#plan-close')?.addEventListener('click', () => planSheet?.close());
[historySheet, planSheet].forEach((sheet) => sheet.addEventListener('close', () => {
  setImmersive(false);
}));
window.addEventListener('message', (event) => {
  if (event.source !== window.parent || (location.protocol !== 'file:' && event.origin !== location.origin)) return;
  if (event.data?.type !== 'phone-screen-active') return;
  if (event.data.active) setImmersive(historySheet.open || planSheet.open);
  else [historySheet, planSheet].forEach((sheet) => sheet.close());
});
planItems?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-plan]');
  if (!button) return;
  studyList = removeStudyItem(studyList, button.dataset.removePlan);
  renderPlan();
  render();
  showToast('已从学习清单移除');
});
// 设备端学完会写回同一个键，家长端要跟着更新进度。
window.addEventListener('storage', (event) => {
  if (event.key !== studyListKey) return;
  studyList = readStudyList();
  renderPlan();
  render();
});

renderPlan();
render();
watchCommerce(commerce);
