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
