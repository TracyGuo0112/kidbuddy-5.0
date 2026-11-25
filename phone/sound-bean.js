import {
  beanAlbumEnabled,
  beanColors,
  beanPhotoSetting,
  beanPhotos,
  beanPrefix,
  beanRecipes,
  readBeanEvents,
} from '../shared/sound-bean.js';
import { guardDate } from '../shared/guard-activity.js';
import { companionKey, readCompanion } from '../shared/growth-ledger.js';
import { ipFriends } from '../shared/ip-friends.js';
import { endings } from '../device/play-theatre-story.js';
import { soundCards } from '../device/sound-cards.js';
import { createNarrator } from '../device/narration.js';

const badge = (r) =>
  r.id === 'red-blue' ? '<img class="sb-truck" src="./assets/sound-beans/fire-engine.webp" alt="">' : r.icon;
const nameColors = (colors) =>
  colors
    .filter((k) => Object.hasOwn(beanColors, k))
    .map((k) => beanColors[k][0] + '色')
    .join('和');
const colorsOf = (e) => (Array.isArray(e.colors) ? e.colors : []);
const post = (type, detail = {}) => window.parent.postMessage({ type, ...detail }, location.origin);
const tile = (id, title, icon, unlocked) =>
  `<button type="button" data-atlas-item="${id}" ${unlocked ? '' : 'disabled'} aria-label="${title}，${unlocked ? '查看与回放' : '未解锁'}"><span>${unlocked ? icon : '·'}</span><small>${title}</small></button>`;

export function mountSoundBeanParent(host, { isBound }) {
  if (!host) return { refresh() {}, hasToday: () => false };
  let hasToday = false;
  const narrator = createNarrator(() => 100);
  let tab = 'cards';
  let fingerprint = '',
    detail = null,
    dialog = null;
  function events() {
    return readBeanEvents(true);
  }
  function close() {
    if (dialog) {
      dialog.querySelector('audio')?.pause();
      narrator.stopSpeech();
      if (dialog.open) dialog.close();
      dialog.remove();
      dialog = null;
      post('kidbuddy-immersive', { on: false });
    }
    detail = null;
  }
  function showDetail(id, title, content) {
    close();
    detail = id;
    dialog = document.createElement('dialog');
    dialog.className = 'sb-detail-dialog';
    dialog.innerHTML = `<div class="sb-dialog-top"><h3>${title}</h3><button type="button" data-sb-close aria-label="关闭详情">×</button></div>${content}`;
    host.append(dialog);
    dialog.querySelector('[data-sb-close]').onclick = close;
    dialog.addEventListener(
      'close',
      () => {
        if (dialog && !dialog.open) close();
      },
      { once: true },
    );
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
    });
    dialog.showModal();
    post('kidbuddy-immersive', { on: true });
  }
  function showItem(id) {
    const recipe = beanRecipes.find(r => r.id === id);
    if (recipe) {
      const images = events().filter(e => e.recipe === id).map(event => ({ event, photos: beanPhotos(event.id) })).filter(row => row.photos.length);
      showDetail(id, recipe.name, `<div class="sb-featured"><span>${badge(recipe)}</span><div><strong>${recipe.story}</strong><small>声音故事 · 本地试听</small></div></div>
        <audio controls preload="metadata" src="${recipe.audio}" aria-label="${recipe.story}"></audio>
        ${images.length ? `<h4>孩子的视角</h4><div class="sb-shots">${images.map(({ event, photos }) => `<figure><div>${photos.map((src, i) => `<img loading="lazy" src="${src}" alt="孩子拍下的第${i + 1}种颜色">`).join('')}</div><figcaption>${new Date(event.at).toLocaleDateString('zh-CN')} · ${nameColors(colorsOf(event))}</figcaption></figure>`).join('')}</div>` : ''}`);
      dialog.querySelector('audio').play().catch(() => {});
      return;
    }
    const card = soundCards.find(c => c.id === id);
    const friend = ipFriends.find(f => f.id === id);
    const ending = endings[id];
    const title = card?.title || friend?.name || ending.title;
    const audioText = card ? `${card.narration} ${card.english}` : friend?.greeting || ending.narration;
    const albumId = card?.albumId || friend?.albumId || 'play-theatre';
    showDetail(id, title, `<div class="sb-featured"><span>${card?.symbol || friend?.icon || ending.icon}</span>
      <div><strong>${card?.english || friend?.homeland || '互动剧场结局'}</strong><p>${card?.narration || friend?.greeting || ending.caption}</p></div></div>
      ${ending ? `<audio controls preload="metadata" src="./assets/play-theatre/${id}.m4a" aria-label="重听结局"></audio>` : `<button type="button" class="sb-detail-action" data-atlas-speak>${card ? '🔊 试听讲解' : '♫ 重听回信'}</button>`}
      <button type="button" class="sb-detail-action" data-atlas-album="${albumId}">${friend ? '听关联故事 · ' + friend.albumTitle : ending ? '再探恐龙岛' : '去选集投播'}</button>`);
    const replay = dialog.querySelector('[data-atlas-speak]');
    if (replay) replay.onclick = () => narrator.speak(audioText, null, friend || {});
  }
  function refresh() {
    const bound = Boolean(isBound());
    if (!bound) {
      fingerprint = '';
      hasToday = false;
      host.hidden = true;
      close();
      return;
    }
    host.hidden = false;
    const records = events(),
      enabled = beanAlbumEnabled(),
      today = guardDate();
    const progress = readCompanion();
    const { cards, theatreEndings, seedTravels, energyBeans } = progress;
    const key = JSON.stringify([tab, enabled, today, cards, theatreEndings, seedTravels, energyBeans, records.map((e) => [e.id, e.listened])]);
    if (fingerprint === key) return;
    fingerprint = key;
    const known = new Set(records.map((e) => e.recipe)),
      amount = [...known].filter((id) => id !== 'dark').length;
    const todayRows = records.filter((e) => guardDate(new Date(e.at)) === today);
    const todayUnlocks = [progress.cardUnlockedAt, progress.theatreUnlockedAt, progress.seedTravelUnlockedAt]
      .flatMap(times => Object.values(times)).filter(at => Number.isFinite(at) && guardDate(at) === today).length;
    hasToday = todayRows.length > 0 || todayUnlocks > 0;
    const latest = todayRows[0],
      r = latest && beanRecipes.find((r) => r.id === latest.recipe);
    const listened = Number(latest?.listened) || 0;
    const duration = listened >= 60 ? Math.floor(listened / 60) + ' 分钟' : Math.floor(listened) + ' 秒';
    const summary = r
      ? `今天，宝贝用${nameColors(colorsOf(latest))}收集了「${r.name}」${listened > 0 ? '，还听了 ' + duration + '《' + r.story + '》' : ''}。`
      : todayUnlocks ? `今天新点亮了 ${todayUnlocks} 张卡。` : '今天还没有新收集。';
    const item = r => tile(r.id, r.name, badge(r), known.has(r.id));
    const allKnown = new Set([...cards, ...known, ...theatreEndings, ...seedTravels]);
    const tabs = [['cards', `声音/知识卡 (${cards.length}/${soundCards.length})`], ['beans', `声音豆 (${amount}/15)`], ['adventures', `冒险与 IP 旅行 (${theatreEndings.length}/4 · ${seedTravels.length}/6)`]];
    let grid;
    if (tab === 'cards') {
      grid = `<div class="sb-tiles">${soundCards.map(c => tile(c.id, c.title, c.symbol, cards.includes(c.id))).join('')}</div>`;
    } else if (tab === 'beans') {
      grid = `<div class="sb-tiles">${beanRecipes.slice(0, 15).map(item).join('')}</div>
        ${known.has('dark') ? `<div class="sb-secret">隐藏彩蛋 ${item(beanRecipes.at(-1))}</div>` : ''}`;
    } else {
      grid = `<h4>互动剧场结局</h4><div class="sb-tiles">${Object.entries(endings).map(([id, e]) => tile(id, e.title, e.icon, theatreEndings.includes(id))).join('')}</div>
        <h4>种子旅行 · IP 家园</h4><div class="sb-tiles">${ipFriends.map(f => tile(f.id, f.name, f.icon, seedTravels.includes(f.id))).join('')}</div>`;
    }
    const oldPanel = host.querySelector('.sb-parent');
    const expanded = oldPanel?.open ?? false;
    const panel = document.createElement('details');
    panel.className = 'sb-parent';
    panel.open = expanded;
    panel.innerHTML = `<summary><span>🗺️ 探索图鉴</span><b>已收集 ${allKnown.size} 项</b><small class="sb-summary">⚡ 能量豆 ${energyBeans} 颗 · ${summary}</small></summary>
      <div class="sb-tabs" role="group" aria-label="探索图鉴分类">${tabs.map(([id, label]) => `<button type="button" data-atlas-tab="${id}" aria-pressed="${tab === id}">${label}</button>`).join('')}</div>${grid}
      <button type="button" class="sb-album" data-atlas-privacy>孩子的视角照片：${enabled ? '已开启留存' : '已关闭'} · 前往隐私设置 ›</button>`;
    if (oldPanel) oldPanel.replaceWith(panel);
    else host.prepend(panel);
    if (detail && !allKnown.has(detail)) close();
  }
  host.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled || !isBound()) return;
    if (btn.dataset.atlasTab) {
      tab = btn.dataset.atlasTab;
      refresh();
      host.querySelector(`[data-atlas-tab="${tab}"]`)?.focus({ preventScroll: true });
    } else if (btn.dataset.atlasItem) showItem(btn.dataset.atlasItem);
    else if (btn.hasAttribute('data-atlas-privacy')) post('open-mine', { panel: 'privacy' });
    else if (btn.dataset.atlasAlbum) {
      close();
      post('open-stories', { panel: 'album', albumId: btn.dataset.atlasAlbum });
    }
  });
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key === companionKey || e.key === beanPhotoSetting || e.key.startsWith(beanPrefix)) refresh();
  });
  window.addEventListener('sound-beans-change', refresh);
  window.addEventListener('companion-award', refresh);
  window.addEventListener('message', e => {
    if (e.source === window.parent && e.origin === location.origin && e.data?.type === 'phone-screen-active' && !e.data.active) close();
  });
  refresh();
  return { refresh, hasToday: () => hasToday };
}
