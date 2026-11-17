export const worldCategories = [
  { id: 'stories', label: '故事' }, { id: 'science', label: '科普' },
  { id: 'songs', label: '儿歌' }, { id: 'poetry', label: '国学' },
];

export function renderCategoryIcon(collection, id, artwork) {
  return collection.id === 'science' ? '<img src="./assets/world-science-lab.svg" alt="" draggable="false">' : artwork(collection.artwork, `${id}-${collection.artwork}`);
}

export function renderWorldHome({ listening, icon, escapeHTML }) {
  const { album, resume } = listening;
  return `<section class="world-home" aria-label="听故事">
    <h2 class="wh-title device-title page-title">听故事</h2>
    <button class="wh-listen-card" type="button" data-action="continue-listening" aria-label="${resume ? '继续听' : '播放'}${escapeHTML(album.title)}">
      <img class="wh-listen-cover" src="${escapeHTML(album.cover)}" alt="" draggable="false">
      <span class="wh-listen-copy"><strong>${resume ? '继续听' : '听一听'}</strong><span>${escapeHTML(album.title)}</span></span>
      <span class="wh-listen-play" aria-hidden="true">${icon('play')}</span>
    </button>
    <button class="wh-find" type="button" data-mode="catalog" aria-label="找故事，查看全部分类">${icon('book')}<span>找故事</span></button>
  </section>`;
}

export function renderWorldActivity({ activity, icon, escapeHTML }) {
  return `<section class="world-activity-page" aria-label="${escapeHTML(activity.title)}">
    <h3 class="device-title page-title">${escapeHTML(activity.title)}</h3>
    <button class="wa-banner" type="button" data-action="activity-details" aria-label="${escapeHTML(activity.subtitle)}，查看活动详情">
      <span class="wa-kicker">${escapeHTML(activity.banner.kicker)}</span>
      <strong>${activity.banner.headline.map((line) => `<span>${escapeHTML(line)}</span>`).join('')}</strong>
      <span class="wa-copy">${escapeHTML(activity.banner.description)}</span>
      <span class="wa-cta">查看活动 ${icon('arrow')}</span>
      <img src="${escapeHTML(activity.image)}" alt="" draggable="false">
      <span class="wa-star" aria-hidden="true">✦</span>
    </button>
    <p class="wa-footer">${escapeHTML(activity.banner.footer)}</p>
  </section>`;
}
