import { playableAlbums, worldCollections } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';
import { contentAccess, createCommerceStore } from '../shared/commerce.js';
import { guardDate } from '../shared/guard-activity.js';
import { isCuriosityQuestion } from '../shared/chat-summary.js';
import { mountUnreadBadge } from './unread-badge.js';
import { isPreviewEpisode } from '../shared/membership-rules.js';
import { describeSchedule, scheduleClock } from '../shared/listening-schedule.js';
import { soundCards } from '../device/sound-cards.js';
import { voiceStories } from '../device/voice-stories.js';
import { readFamilySetup } from '../shared/demo-reset.js';
import { readCompanion } from '../shared/growth-ledger.js';
import { endings } from '../device/play-theatre-story.js';

const $ = selector => document.querySelector(selector);
const sheet = $('#settings-sheet');
const body = $('#sheet-body');
const theatreEntry = {
  id: 'play-theatre', title: '恐龙岛大冒险', cover: './assets/bobo-modes/explore.webp', access: 'free',
  isTheatre: true, benefit: '双分支有声互动剧场，4 个结局等你解锁，首版免费畅玩。', episodes: [],
};
const collections = [...worldCollections, { id: 'theatre', title: '互动剧场', albums: [theatreEntry] }];
const albums = new Map([...playableAlbums, theatreEntry].map(album => [album.id, album]));
const targetOrigin = location.origin;
const post = (type, detail = {}) => window.parent.postMessage({ type, ...detail }, targetOrigin);
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
const cover = album => `<img src="${escape(album.cover)}" alt="${escape(album.title)}专辑封面">`;
const filters = [{ id: 'all', title: '全部', albums: [...albums.values()] }, ...collections];
let session = { bound: false, babyName: '', commands: {}, listeningHistory: [], chatHistory: [] };
let ready = false;
let selectedCategory = 'all';
let sheetStack = [];
let lastSearchQuery = '';
let lastSearchScroll = 0;
let toastTimer;
let lastFeature = '';
let lastMore = '';

const topics = [
  ...soundCards.map(card => [card.title, card.albumId]),
  ...playableAlbums.flatMap(album => album.episodes.flatMap(episode =>
    (voiceStories[episode.id]?.cues || []).flatMap(cue => [cue.title, ...(cue.keywords || [])].map(word => [word, album.id])))),
  ['小象', 'science-animals'], ['恐龙', 'science-animals'], ['孙悟空', 'classics-west'], ['大闹天宫','classics-west'],
  ['月亮','science-universe'], ['星星','science-universe'], ['海底','science-ocean'],
];

function relatedAlbum(query) {
  const byTitle = playableAlbums.find(album => query.includes(album.title));
  if (byTitle) return byTitle;
  return albums.get(topics.find(([word]) => query.includes(word))?.[1]);
}

function recommendation() {
  const today = guardDate();
  const name = session.babyName || '孩子';
  for (const turn of session.chatHistory || []) {
    const question = turn.question?.trim();
    if (!isCuriosityQuestion(question) || !Number.isFinite(turn.askedAt) || guardDate(new Date(turn.askedAt)) !== today) continue;
    const album = relatedAlbum(question);
    if (album) return { album, source: name + '今天问了', heading: '“' + question + '”', label: '接着这个问题听' };
  }
  const recent = (session.listeningHistory || []).map(entry => albums.get(entry.albumId)).find(Boolean);
  if (recent) return { album: recent, source: '最近在听', heading: '接着听上次的故事', label: '最近收听的专辑' };
  return { album: albums.get('science-why'), source: '故事推荐', heading: '从一个小小的为什么开始', label: '科普百科' };
}

function avatar() {
  const { profile } = readFamilySetup();
  if (session.bound && profile?.name === session.babyName) {
    if (profile.gender === 'boy') return './assets/onboarding/account-avatar.webp';
    if (profile.gender === 'girl') return './assets/onboarding/child.webp';
  }
  return './assets/children-mascot-transparent.png';
}

function accessText(album, state) {
  if (album.isTheatre) return '互动剧场 · 免费';
  const access = contentAccess(album, state);
  if (access.kind === 'limited') return '限免 · 投播到啵啵';
  return access.allowed ? '投播到啵啵' : '选集试听';
}

function render(state = commerce.getState()) {
  const name = session.babyName;
  $('#child-name').textContent = name || '孩子';
  $('#household-name').textContent = name || (ready ? '没有宝贝信息' : '我的家庭');
  $('.settings-head').dataset.bound = String(session.bound);
  const picture = avatar();
  if ($('#child-avatar').getAttribute('src') !== picture) $('#child-avatar').src = picture;
  $('#connect-panel').hidden = !ready || session.bound;
  $('#stories-bedtime-summary').textContent = !session.bound ? '连接设备后可设置睡前定时故事'
    : session.schedule?.enabled ? describeSchedule(session.schedule) : '未开启 · 点此安排睡前故事';
  const { album, source, heading, label } = recommendation();
  $('#feature-source').textContent = source;
  $('#feature-heading').textContent = heading;
  $('#feature-label').textContent = label;
  if (lastFeature !== album.id) {
    $('#feature-cover').src = album.cover;
    $('#feature-cover').alt = album.title + '专辑封面';
    $('#feature-title').textContent = album.title;
    $('#feature-cast').dataset.album = album.id;
    lastFeature = album.id;
  }
  $('#feature-cast').textContent = accessText(album, state);
  const category = filters.find(item => item.id === selectedCategory);
  const more = category.albums.map(item => {
    const badge = item.isTheatre ? '互动剧场 · 免费' : contentAccess(item, state).kind === 'limited' ? '限免' : '';
    return `<button class="sb-tile" type="button" data-album="${item.id}" aria-label="${escape(item.title)}，${accessText(item, state)}"><span class="sb-art">${cover(item)}${badge ? `<small class="sb-access">${badge}</small>` : ''}<i class="sb-play"></i></span><strong>${escape(item.title)}</strong></button>`;
  }).join('');
  if (more !== lastMore) { $('#more-stories').innerHTML = more; lastMore = more; }
  for (const filter of document.querySelectorAll('[data-category]')) {
    filter.setAttribute('aria-pressed', String(filter.dataset.category === selectedCategory));
  }
  if (sheetStack.at(-1) === 'episodes') updateCastLabel();
}

function notice(message) {
  const toast = $('#settings-notice');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2400);
}

function selectAlbum(id, { fromSearch = false } = {}) {
  const album = albums.get(id);
  if (!album) return;
  if (fromSearch) {
    lastSearchQuery = $('#album-query').value;
    lastSearchScroll = sheet.scrollTop;
    sheetStack.push('episodes');
  } else sheetStack = ['episodes'];
  const access = contentAccess(album, commerce.getState());
  const options = album.episodes.map((episode, index) => {
    const label = access.kind === 'limited' ? ' · 限免' : access.allowed ? '' : isPreviewEpisode(index) ? ' · 免费试听' : ' · 会员';
    return `<option value="${escape(episode.id)}">${escape(episode.title + label)}</option>`;
  }).join('');
  const details = album.isTheatre
    ? `<p>${album.benefit}</p><small id="ending-count"></small>`
    : `<label class="settings-field">选择分集<select name="episode" required>${options}</select></label>`;
  openSheet(album.isTheatre ? '互动剧场' : '选集投播', `<form id="cast-form" data-selected-album="${escape(id)}">
    <div class="selected-album">${cover(album)}<strong>${escape(album.title)}</strong></div>
    ${details}
    <p class="form-error" role="alert" hidden></p><button class="sheet-primary" type="submit">确认投播到啵啵</button></form>`);
  $('#cast-form').elements.episode?.addEventListener('change', updateCastLabel);
  updateCastLabel();
  if (fromSearch) $('.sheet-back').focus({ preventScroll: true });
}

function updateCastLabel() {
  const form = $('#cast-form');
  if (!form) return;
  const album = albums.get(form.dataset.selectedAlbum);
  if (album.isTheatre) {
    const count = readCompanion().theatreEndings.length;
    $('#ending-count').textContent = `已解锁结局 ${count} / ${Object.keys(endings).length}`;
    form.querySelector('.sheet-primary').textContent = session.bound ? '投播互动剧场到啵啵' : '连接设备后投播';
    return;
  }
  const unlocked = contentAccess(album, commerce.getState()).allowed || isPreviewEpisode(form.elements.episode.selectedIndex);
  form.querySelector('.sheet-primary').textContent = session.bound ? (unlocked ? '确认投播到啵啵' : '解锁本集') : '连接设备后投播';
}

function openSheet(title, html) {
  $('.sheet-back').hidden = sheetStack.length < 2;
  $('#sheet-title').textContent = title;
  body.innerHTML = html;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  post('kidbuddy-immersive', { on: true });
}

function searchResults() {
  const query = $('#album-query').value.trim().toLocaleLowerCase();
  const related = query && relatedAlbum(query);
  const matches = collections.flatMap(collection => collection.albums.filter(album =>
    album.id === related?.id || (album.title + ' ' + collection.title).toLocaleLowerCase().includes(query)));
  const state = commerce.getState();
  $('#cast-results').innerHTML = matches.length ? matches.map(album =>
    `<li><button type="button" data-album="${album.id}" class="cast-result">${cover(album)}<strong>${escape(album.title)}</strong><small>${accessText(album, state)}</small></button></li>`).join('')
    : '<li class="empty-results">没有找到匹配的专辑，可以换个关键词。</li>';
}

function openSearch({ restoreFocus = '' } = {}) {
  if (restoreFocus) sheetStack.pop();
  else {
    sheetStack = ['search'];
    lastSearchQuery = '';
    lastSearchScroll = 0;
  }
  openSheet('选故事投播', '<label class="sheet-search"><input type="search" id="album-query" placeholder="搜索专辑或故事" aria-label="搜索专辑或故事" autocomplete="off"></label><ul class="cast-results" id="cast-results"></ul>');
  const input = $('#album-query');
  input.value = lastSearchQuery;
  searchResults();
  input.addEventListener('input', searchResults);
  const focusTarget = restoreFocus && $('#cast-results').querySelector(`[data-album="${CSS.escape(restoreFocus)}"]`);
  (focusTarget || input).focus({ preventScroll: true });
  sheet.scrollTop = lastSearchScroll;
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.classList.contains('sheet-close')) return sheet.close();
  if (button.classList.contains('sheet-back')) return openSearch({ restoreFocus: $('#cast-form').dataset.selectedAlbum });
  if (button.dataset.album) return selectAlbum(button.dataset.album, { fromSearch: Boolean(button.closest('#cast-results')) });
  if (button.dataset.category) {
    selectedCategory = button.dataset.category;
    render();
    return;
  }
  switch (button.dataset.action) {
    case 'bedtime': session.bound ? post('open-mine', { panel: 'bedtime' }) : post('open-setup'); break;
    case 'connect': post('open-setup'); break;
    case 'messages': post('open-messages'); break;
    case 'profile': session.bound ? post('open-mine', { panel: 'profile' }) : post('open-setup'); break;
    case 'search': openSearch(); break;
  }
});

sheet.addEventListener('submit', event => {
  event.preventDefault();
  if (!ready) return notice('正在同步设备状态');
  if (!session.bound) { sheet.close(); post('open-setup'); return; }
  const form = event.target;
  const album = albums.get(form.dataset.selectedAlbum);
  const episodeId = form.elements.episode?.value;
  const index = album?.episodes.findIndex(episode => episode.id === episodeId);
  if (!album || (!album.isTheatre && index < 0)) return;
  if (!contentAccess(album, commerce.getState()).allowed && !isPreviewEpisode(index)) {
    sheet.close();
    return post('open-purchase', { albumId: album.id });
  }
  if (session.online !== true || session.powered === false) {
    const error = form.querySelector('.form-error');
    error.textContent = '啵啵当前离线，开机联网后可重新确认投播。';
    error.hidden = false;
    return;
  }
  post('cast-album', album.isTheatre ? { albumId: album.id } : { albumId: album.id, episodeId });
  sheet.close();
  notice('已发起投播');
});

sheet.addEventListener('close', () => {
  if (sheet.open) return;
  sheetStack = [];
  post('kidbuddy-immersive', { on: false });
});
sheet.addEventListener('click', event => {
  if (event.target !== sheet) return;
  const { top, left, bottom, right } = sheet.getBoundingClientRect();
  if (event.clientY < top || event.clientY > bottom || event.clientX < left || event.clientX > right) sheet.close();
});

window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== targetOrigin) return;
  const message = event.data;
  if (message?.type === 'phone-screen-active') {
    if (!message.active && sheet.open) sheet.close();
    if (message.active) { post('parent-device-ready'); render(); }
  } else if (['stories-open', 'content-open'].includes(message?.type)) {
    if (['search', 'cast'].includes(message.panel)) openSearch();
    if (message.panel === 'album') selectAlbum(message.albumId);
    if (message.panel === 'profile') post('open-mine', { panel: 'profile' });
  } else if (message?.type === 'parent-device-state' && message.state) {
    session = message.state;
    ready = true;
    render();
  }
});
$('.story-filters').innerHTML = filters.map(({ id, title }) => `<button type="button" data-category="${id}">${escape(title)}</button>`).join('');
mountUnreadBadge($('.messages-entry'));
const commerce = createCommerceStore({ onChange: state => { render(state); if (sheet.open && sheetStack.at(-1) === 'search') searchResults(); } });
watchCommerce(commerce);
let displayedDate = guardDate();
function updateClock() {
  $('#settings-clock').textContent = scheduleClock();
  const today = guardDate();
  if (today !== displayedDate) { displayedDate = today; render(); }
}
setInterval(updateClock,15000);
updateClock();
render();
post('parent-device-ready');
