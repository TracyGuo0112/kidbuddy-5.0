import { playableAlbums, worldCollections } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';
import { contentAccess, createCommerceStore } from '../shared/commerce.js';
import { guardDate } from '../shared/guard-activity.js';
import { isCuriosityQuestion } from '../shared/chat-summary.js';
import { ageGroupLabels } from '../shared/age-groups.js';
import { isPreviewEpisode } from '../shared/membership-rules.js';
import { durationOptions, normalizeSchedule, scheduleClock } from '../shared/listening-schedule.js';
import { soundCards } from '../device/sound-cards.js';
import { voiceStories } from '../device/voice-stories.js';
import { readFamilySetup } from '../shared/demo-reset.js';

const $ = selector => document.querySelector(selector);
const sheet = $('#settings-sheet');
const body = $('#sheet-body');
const albums = new Map(playableAlbums.map(album => [album.id, album]));
const hasBedtimeRecording = album => album?.episodes.some(episode => voiceStories[episode.id]?.src);
const targetOrigin = location.protocol === 'file:' ? '*' : location.origin;
const post = (type, detail = {}) => window.parent.postMessage({ type, ...detail }, targetOrigin);
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
const cover = album => `<img src="${escape(album.cover)}" alt="${escape(album.title)}专辑封面">`;
const week = ['日','一','二','三','四','五','六'];
const ageBands = ['3-6', '6-9'];
let session = { bound: false, babyName: '', commands: {}, listeningHistory: [], chatHistory: [] };
let ready = false;
let sheetMode = '';
let requestedPanel = '';
let receiptToReveal = '';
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
  return contentAccess(album, state).allowed ? '投播到啵啵' : '选集试听';
}

function displayReceipt(name) {
  const status = session.commands?.[name];
  const node = $('#' + name + '-receipt');
  const visible = session.bound && ['saved','offline','unconfirmed','rejected'].includes(status?.phase);
  const html = visible ? `<div class="receipt" role="status">${escape(status.text)}${['unconfirmed','rejected'].includes(status.phase) ? `<button type="button" data-retry="${name}">重试</button>` : ''}</div>` : '';
  if (node.innerHTML !== html) node.innerHTML = html;
  if (visible && receiptToReveal === name) {
    receiptToReveal = '';
    const page = node.closest('.settings-page');
    const clipped = node.getBoundingClientRect().bottom - page.getBoundingClientRect().bottom;
    if (clipped > 0) page.scrollTop += clipped + 8;
  }
}

function render(state = commerce.getState()) {
  const name = session.babyName;
  $('#child-name').textContent = name || '孩子';
  $('#household-name').textContent = name || (ready ? '没有宝贝信息' : '我的家庭');
  $('.settings-head').dataset.bound = String(session.bound);
  $('#child-avatar').hidden = !name;
  const picture = avatar();
  if ($('#child-avatar').getAttribute('src') !== picture) $('#child-avatar').src = picture;
  $('#connect-panel').hidden = !ready || session.bound;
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
  const suggestions = ['science-magic-school-bus','science-ocean','stories-sleeping-beauty','science-why'].filter(id => id !== album.id).slice(0,3);
  const more = suggestions.map(id => {
    const item = albums.get(id);
    const label = accessText(item, state);
    return `<button class="sb-tile" type="button" data-album="${id}" aria-label="${escape(item.title)}，${label}"><span class="sb-art">${cover(item)}<i class="sb-play"></i></span><strong>${escape(item.title)}</strong></button>`;
  }).join('');
  if (more !== lastMore) { $('#more-stories').innerHTML = more; lastMore = more; }
  const schedule = normalizeSchedule(session.schedule);
  $('#bedtime-value').textContent = !session.bound ? '连接设备后可设置' : !schedule ? '未设置' : `${schedule.enabled ? '' : '已关闭 · '}${schedule.time} · 最长 ${schedule.duration} 分钟 · ${schedule.content || albums.get(schedule.albumId)?.title || '已选专辑'}${hasBedtimeRecording(albums.get(schedule.albumId)) ? '' : '（待换选）'}`;
  $('#profile-value').textContent = session.bound ? [name, ageGroupLabels[session.ageGroup]].filter(Boolean).join(' · ') : '连接后完善宝贝资料';
  $('#ai-value').textContent = session.bound ? (session.aiEnabled === false ? '已关闭' : '已开启') : '连接设备后可设置';
  $('[data-action="ai"]').setAttribute('aria-checked', String(session.bound && session.aiEnabled !== false));
  for (const key of ['ai','schedule','ageGroup']) displayReceipt(key);
}

function notice(message) {
  const toast = $('#settings-notice');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2400);
}

function selectAlbum(id) {
  const album = albums.get(id);
  if (!album) return;
  if (!ready) return notice('正在同步设备状态');
  if (!session.bound) { sheet.close(); post('open-setup'); return; }
  const access = contentAccess(album, commerce.getState());
  const options = album.episodes.map((episode, index) => {
    const label = access.allowed ? '' : isPreviewEpisode(index) ? ' · 免费试听' : ' · 会员';
    return `<option value="${escape(episode.id)}">${escape(episode.title + label)}</option>`;
  }).join('');
  openSheet('episodes', '选集投播', `<form id="cast-form" data-selected-album="${escape(id)}">
    <div class="selected-album">${cover(album)}<strong>${escape(album.title)}</strong></div>
    <label class="settings-field">选择分集<select name="episode" required>${options}</select></label>
    <p class="form-error" role="alert" hidden></p><button class="sheet-primary" type="submit">确认投播到啵啵</button></form>`);
  const form = $('#cast-form');
  const updateLabel = () => {
    const unlocked = contentAccess(album, commerce.getState()).allowed || isPreviewEpisode(form.elements.episode.selectedIndex);
    form.querySelector('.sheet-primary').textContent = unlocked ? '确认投播到啵啵' : '解锁本集';
  };
  form.elements.episode.addEventListener('change', updateLabel);
  updateLabel();
}

function openSheet(mode, title, html) {
  sheetMode = mode;
  $('#sheet-title').textContent = title;
  body.innerHTML = html;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  post('kidbuddy-immersive', { on: true });
}

function searchResults() {
  const query = $('#album-query').value.trim().toLocaleLowerCase();
  const related = query && relatedAlbum(query);
  const matches = worldCollections.flatMap(collection => collection.albums.filter(album =>
    album.id === related?.id || (album.title + ' ' + collection.title).toLocaleLowerCase().includes(query)));
  const state = commerce.getState();
  $('#cast-results').innerHTML = matches.length ? matches.map(album =>
    `<li><button type="button" data-album="${album.id}" class="cast-result">${cover(album)}<strong>${escape(album.title)}</strong><small>${accessText(album, state)}</small></button></li>`).join('')
    : '<li class="empty-results">没有找到匹配的专辑，可以换个关键词。</li>';
}

function openSearch() {
  openSheet('search','选故事投播','<label class="sheet-search"><input type="search" id="album-query" placeholder="搜索专辑或故事" aria-label="搜索专辑或故事" autocomplete="off"></label><ul class="cast-results" id="cast-results"></ul>');
  searchResults();
  $('#album-query').addEventListener('input',searchResults);
  $('#album-query').focus();
}

function openProfile() {
  const legacy = !ageBands.includes(session.ageGroup) && ageGroupLabels[session.ageGroup];
  const choices = ageBands.map(group => `<label><input type="radio" name="age" value="${group}" ${session.ageGroup === group ? 'checked' : ''}>${ageGroupLabels[group]}</label>`).join('');
  openSheet('profile','儿童档案',`<form id="profile-form"><div class="profile-intro"><img src="${avatar()}" alt=""><p>啵啵会用昵称称呼孩子，并按年龄段调整回答的用词和长短。</p></div><label class="settings-field">孩子昵称<input name="nickname" maxlength="16" required value="${escape(session.babyName)}"></label>
    <fieldset class="settings-ages"><legend>年龄段${legacy ? ' · 当前 ' + legacy : ''}</legend><div class="age-choices">${choices}</div></fieldset>
    <button class="sheet-primary" type="submit">保存并同步</button></form>`);
}

function openBedtime() {
  const current = normalizeSchedule(session.schedule);
  const days = current?.days ?? [0,1,2,3,4,5,6];
  const currentAlbum = current?.albumId ?? 'stories-sleeping-beauty';
  const legacy = current && !hasBedtimeRecording(albums.get(currentAlbum));
  const legacyTitle = current?.content || albums.get(currentAlbum)?.title || '原选专辑';
  const legacyOption = legacy ? `<option selected value="${escape(currentAlbum)}">${escape(legacyTitle)}（暂无录音）</option>` : '';
  const albumsHtml = legacyOption + playableAlbums.filter(hasBedtimeRecording).map(album => `<option value="${album.id}" ${album.id === currentAlbum ? 'selected' : ''}>${escape(album.title)}</option>`).join('');
  const duration = current?.duration || 15;
  const durations = [...new Set([...durationOptions,duration])].sort((a,b)=>a-b).map(n => `<option value="${n}" ${n === duration ? 'selected' : ''}>${n} 分钟</option>`).join('');
  openSheet('bedtime','晚安仪式',`<form id="bedtime-form">
    <label class="settings-enabled">开启晚安仪式<input name="enabled" type="checkbox" ${current?.enabled !== false ? 'checked' : ''}></label>
    <label class="settings-field">开始时间<input required type="time" name="time" value="${current?.time || '20:30'}"></label>
    <label class="settings-field">播放时长上限<select name="duration">${durations}</select></label>
    <label class="settings-field">睡前专辑<select name="album">${albumsHtml}</select></label>
    <p>故事播完会自动停止，最长播放到设定时长。</p>
    ${legacy ? '<p role="status">原选专辑暂无录音，请换选一本有录音的睡前专辑。</p>' : ''}
    <fieldset class="settings-ages"><legend>重复星期</legend><div class="repeat-days">${week.map((day,i)=>`<label><input name="days" value="${i}" type="checkbox" ${days.includes(i) ? 'checked' : ''}>周${day}</label>`).join('')}</div></fieldset>
    <p class="form-error" role="alert" hidden></p><button class="sheet-primary" type="submit">保存晚安安排</button></form>`);
}

const submit = (name, value) => {
  receiptToReveal = name;
  post('parent-send-command', { name, value });
};
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.classList.contains('sheet-close')) return sheet.close();
  if (button.dataset.album) return selectAlbum(button.dataset.album);
  const action = button.dataset.action;
  if (action === 'account') return post('open-account');
  if (action === 'connect') return post('open-setup');
  if (action === 'search') return openSearch();
  if (!action && !button.dataset.retry) return;
  if (!ready) return notice('正在同步设备状态');
  if (!session.bound) return post('open-setup');
  const retry = button.dataset.retry;
  if (retry && session.commands?.[retry]) return submit(retry, session.commands[retry].value);
  if (action === 'profile') openProfile();
  if (action === 'bedtime') openBedtime();
  if (action === 'ai') submit('ai',session.aiEnabled === false);
});

sheet.addEventListener('submit',event => {
  event.preventDefault();
  if (!session.bound) return sheet.close();
  const form = event.target;
  const data = new FormData(form);
  if (form.id === 'cast-form') {
    const album = albums.get(form.dataset.selectedAlbum);
    const episodeId = data.get('episode');
    const index = album?.episodes.findIndex(episode => episode.id === episodeId);
    if (!album || index < 0) return;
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
    post('cast-album', { albumId: album.id, episodeId });
    notice('已发起投播');
  } else if (form.id === 'profile-form') {
    const name = String(data.get('nickname') || '').trim();
    if (!name) {
      const input = form.elements.nickname;
      input.setCustomValidity('请输入孩子昵称');
      input.reportValidity();
      input.addEventListener('input',()=>input.setCustomValidity(''),{once:true});
      return;
    }
    if (name !== session.babyName) post('update-child-name',{name});
    const age = data.get('age');
    if (ageBands.includes(age) && age !== session.ageGroup) submit('ageGroup',age);
  } else if (form.id === 'bedtime-form') {
    const album = albums.get(data.get('album'));
    const enabled = data.has('enabled');
    if (enabled && !hasBedtimeRecording(album)) {
      const error = form.querySelector('.form-error');
      error.textContent = '请先换选一本有录音的睡前专辑';
      error.hidden = false;
      return;
    }
    const schedule = normalizeSchedule({ time:data.get('time'), days:data.getAll('days'), duration:Number(data.get('duration')), albumId:album?.id || session.schedule?.albumId, content:album?.title || session.schedule?.content, enabled });
    if (!schedule) {
      const error = form.querySelector('.form-error');
      error.textContent = '请选择至少一个重复星期和有效的播放时间';
      error.hidden = false;
      return;
    }
    submit('schedule',schedule);
  }
  sheet.close();
});

sheet.addEventListener('close',()=>{
  sheetMode = '';
  post('kidbuddy-immersive',{on:false});
});
sheet.addEventListener('click', event => { if (event.target === sheet && event.clientY < sheet.getBoundingClientRect().top) sheet.close(); });

function openRequestedPanel() {
  if (!ready || !requestedPanel) return;
  const panel = requestedPanel;
  requestedPanel = '';
  if (!session.bound) {
    $('#connect-panel').scrollIntoView({block:'center'});
    return;
  }
  if (sheet.open) return;
  if (panel === 'profile') openProfile();
  if (panel === 'cast') openSearch();
}

window.addEventListener('message',event=>{
  if (event.source !== window.parent || (location.protocol !== 'file:' && event.origin !== location.origin)) return;
  if (event.data?.type === 'phone-screen-active') {
    if (!event.data.active) {
      requestedPanel = '';
      if (sheet.open) sheet.close();
    }
    if (event.data.active) { post('parent-device-ready'); render(); }
  } else if (event.data?.type === 'content-open' && ['profile','cast'].includes(event.data.panel)) {
    requestedPanel = event.data.panel;
    openRequestedPanel();
  } else if (event.data?.type === 'parent-device-state' && event.data.state) {
    session = event.data.state;
    ready = true;
    if (!session.bound && sheet.open && sheetMode !== 'search') sheet.close();
    render();
    openRequestedPanel();
  }
});
const commerce = createCommerceStore({ onChange: state => { render(state); if (sheet.open && sheetMode === 'search') searchResults(); } });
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
