const utilityModes = [
  { mode: 'bobo-settings', asset: 'settings', title: '设置', destination: 'settings' },
  { mode: 'bobo-family', asset: 'family', title: '家庭通讯录', destination: 'family' },
];

const activityModes = [
  { mode: 'bobo-stories', asset: 'stories', title: '啵啵讲故事', destination: 'world' },
  { mode: 'bobo-english', asset: 'english', title: '啵啵学英语', destination: 'english' },
  { mode: 'bobo-explore', asset: 'explore', title: '啵啵爱探索', destination: 'explore' },
  { mode: 'bobo-play', asset: 'play', title: '啵啵陪你玩', destination: 'games' },
  { mode: 'bobo-feelings', asset: 'feelings', title: '啵啵心里话', destination: 'feelings' },
];

export const boboModes = [...utilityModes, ...activityModes];
export const boboPageOrder = [...utilityModes.map(({ mode }) => mode), 'home', ...activityModes.map(({ mode }) => mode)];
export const isBoboMode = (mode) => boboModes.some((item) => item.mode === mode);

export function renderBoboLanding(mode, { clock, escapeHTML }) {
  const item = boboModes.find((entry) => entry.mode === mode);
  if (!item) return '';
  const image = `<img src="./assets/bobo-modes/${item.asset}.webp" alt="" draggable="false">`;
  const content = item.destination
    ? `<button class="bobo-mode-open" type="button" data-mode="${item.destination}" aria-label="进入${item.title}">
        <span class="bobo-mode-art">${image}</span><span class="bobo-mode-title">${item.title}</span>
      </button>`
    : `<div class="bobo-mode-art">${image}</div><h2 class="bobo-mode-title">${item.title}</h2>`;
  return `<section class="home-carousel-page bobo-mode-page" aria-label="${item.title}">
    <time class="bobo-mode-clock">${escapeHTML(clock)}</time>
    ${content}
  </section>`;
}
