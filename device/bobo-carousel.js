export const boboModes = [
  { mode: 'bobo-stories', asset: 'stories', title: '啵啵讲故事' },
  { mode: 'bobo-english', asset: 'english', title: '啵啵学英语' },
  { mode: 'bobo-explore', asset: 'explore', title: '啵啵爱探索' },
  { mode: 'bobo-play', asset: 'play', title: '啵啵陪你玩' },
  { mode: 'bobo-feelings', asset: 'feelings', title: '啵啵心里话' },
];

export const isBoboMode = (mode) => boboModes.some((item) => item.mode === mode);

export function renderBoboLanding(mode, { clock, escapeHTML }) {
  const item = boboModes.find((entry) => entry.mode === mode);
  if (!item) return '';
  const image = `<img src="./assets/bobo-modes/${item.asset}.webp" alt="" draggable="false">`;
  // The existing story library keeps its entry; the other themes are visual carousel pages.
  const artwork = item.asset === 'stories'
    ? `<button class="bobo-mode-art" type="button" data-mode="world" aria-label="进入听故事">${image}</button>`
    : `<div class="bobo-mode-art">${image}</div>`;
  return `<section class="home-carousel-page bobo-mode-page" aria-label="${item.title}">
    <time class="bobo-mode-clock">${escapeHTML(clock)}</time>
    ${artwork}
    <h2 class="bobo-mode-title">${item.title}</h2>
  </section>`;
}
