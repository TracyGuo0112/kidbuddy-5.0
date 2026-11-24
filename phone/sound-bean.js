import {
  beanAlbumEnabled,
  beanColors,
  beanPhotoSetting,
  beanPhotos,
  beanPrefix,
  beanRecipes,
  enableBeanAlbum,
  readBeanEvents,
} from '../shared/sound-bean.js';
import { guardDate } from '../shared/guard-activity.js';

const badge = (r) =>
  r.id === 'red-blue' ? '<img class="sb-truck" src="./assets/sound-beans/fire-engine.webp" alt="">' : r.icon;
const nameColors = (colors) =>
  colors
    .filter((k) => Object.hasOwn(beanColors, k))
    .map((k) => beanColors[k][0] + '色')
    .join('和');
const colorsOf = (e) => (Array.isArray(e.colors) ? e.colors : []);
export function mountSoundBeanParent(host, { isBound }) {
  if (!host) return { refresh() {}, hasToday: () => false };
  let hasToday = false;
  let fingerprint = '',
    detail = null,
    dialog = null;
  function events() {
    return readBeanEvents(true);
  }
  function close() {
    if (dialog) {
      dialog.querySelector('audio')?.pause();
      if (dialog.open) dialog.close();
      dialog.remove();
      dialog = null;
      window.parent.postMessage({ type: 'kidbuddy-immersive', on: false }, location.origin);
    }
    detail = null;
  }
  function show(recipe, records) {
    close();
    detail = recipe.id;
    dialog = document.createElement('dialog');
    dialog.className = 'sb-detail-dialog';
    const images = records.map((e) => ({ event: e, photos: beanPhotos(e.id) })).filter((row) => row.photos.length);
    dialog.innerHTML = `<div class="sb-dialog-top"><h3>${recipe.name}</h3><button type="button" data-sb-close aria-label="关闭详情">×</button></div>
      <div class="sb-featured"><span>${badge(recipe)}</span><div><strong>${recipe.story}</strong><small>声音故事 · 本地试听</small></div></div>
      <audio controls preload="metadata" src="${recipe.audio}" aria-label="${recipe.story}"></audio>
      ${images.length ? `<h4>孩子的视角</h4><div class="sb-shots">${images.map(({ event, photos }) => `<figure><div>${photos.map((src, i) => `<img loading="lazy" src="${src}" alt="孩子拍下的第${i + 1}种颜色">`).join('')}</div><figcaption>${new Date(event.at).toLocaleDateString('zh-CN')} · ${nameColors(colorsOf(event))}</figcaption></figure>`).join('')}</div>` : ''}`;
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
    window.parent.postMessage({ type: 'kidbuddy-immersive', on: true }, location.origin);
    dialog.querySelector('audio').play().catch(() => {});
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
    const key = JSON.stringify([enabled, today, records.map((e) => [e.id, e.listened])]);
    if (fingerprint === key) return;
    fingerprint = key;
    const known = new Set(records.map((e) => e.recipe)),
      amount = [...known].filter((id) => id !== 'dark').length;
    const todayRows = records.filter((e) => guardDate(new Date(e.at)) === today);
    hasToday = todayRows.length > 0;
    const latest = todayRows[0],
      r = latest && beanRecipes.find((r) => r.id === latest.recipe);
    const listened = Number(latest?.listened) || 0;
    const duration = listened >= 60 ? Math.floor(listened / 60) + ' 分钟' : Math.floor(listened) + ' 秒';
    const summary = r
      ? `今天，宝贝用${nameColors(colorsOf(latest))}收集了「${r.name}」${listened > 0 ? '，还听了 ' + duration + '《' + r.story + '》' : ''}。`
      : '今天还没有新声音。';
    const item = (r) =>
      `<button type="button" data-sb-recipe="${r.id}" ${known.has(r.id) ? '' : 'disabled'} aria-label="${r.name}${known.has(r.id) ? '，查看与回放' : '，未解锁'}"><span>${known.has(r.id) ? badge(r) : '·'}</span><small>${r.name}</small></button>`;
    const oldPanel = host.querySelector('.sb-parent');
    const expanded = oldPanel?.open ?? false;
    const panel = document.createElement('details');
    panel.className = 'sb-parent';
    panel.open = expanded;
    panel.innerHTML = `<summary><span>🌈 声音豆图鉴</span><b>${amount} / 15</b><small class="sb-summary">${summary}</small></summary>
      <div class="sb-tiles">${beanRecipes.slice(0, 15).map(item).join('')}</div>
      ${known.has('dark') ? `<div class="sb-secret">隐藏彩蛋 ${item(beanRecipes.at(-1))}</div>` : ''}
      <label class="sb-album"><span><strong>视角相册</strong><small>只在本机保存之后拍下的照片</small></span><input type="checkbox" data-sb-album ${enabled ? 'checked' : ''}></label>`;
    if (oldPanel) oldPanel.replaceWith(panel);
    else host.prepend(panel);
    if (detail && !known.has(detail)) close();
  }
  host.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-sb-recipe]');
    if (!btn || btn.disabled || !isBound()) return;
    const r = beanRecipes.find((r) => r.id === btn.dataset.sbRecipe),
      rows = events().filter((e) => e.recipe === r?.id);
    if (rows.length) show(r, rows);
  });
  host.addEventListener('change', (e) => {
    if (e.target.matches('[data-sb-album]')) {
      enableBeanAlbum(e.target.checked);
      refresh();
    }
  });
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key === beanPhotoSetting || e.key.startsWith(beanPrefix)) refresh();
  });
  window.addEventListener('sound-beans-change', refresh);
  refresh();
  return { refresh, hasToday: () => hasToday };
}
