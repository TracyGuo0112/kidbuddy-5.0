const utilityModes = [
  { mode: 'bobo-family', asset: 'family', title: '家庭通讯录', destination: 'family' },
  { mode: 'bobo-settings', asset: 'settings', title: '设置', destination: 'settings' },
];

const activityModes = [
  { mode: 'bobo-stories', asset: 'stories', title: '讲故事', destination: 'world' },
  { mode: 'bobo-english', asset: 'english', title: '学英语', destination: 'english' },
  { mode: 'bobo-explore', asset: 'explore', title: '爱探索', destination: 'explore' },
  { mode: 'bobo-play', asset: 'play', title: '陪你玩', destination: 'games' },
  { mode: 'bobo-study', asset: 'study', title: '陪你学', destination: 'study' },
];

export const boboModes = [...utilityModes, ...activityModes];
// 分页圆点从首页开始：首页 → 五个频道 → 家庭通讯录 → 设置（最后一个）。
export const boboPageOrder = ['home', ...activityModes.map(({ mode }) => mode), ...utilityModes.map(({ mode }) => mode)];
export const isBoboMode = (mode) => boboModes.some((item) => item.mode === mode);

// 陪你学暂时没有插画素材，用一张临时的书 + 时钟示意图，等设计出图再换。
const studyArt = `<svg viewBox="0 0 160 130" aria-hidden="true">
  <path d="M20 48c13-6 28-6 41 0v44c-13-6-28-6-41 0z" fill="#ffe14d"/>
  <path d="M61 48c13-6 28-6 41 0v44c-13-6-28-6-41 0z" fill="#f2c93c"/>
  <path d="M61 50v42" stroke="#ff8a3d" stroke-width="4" stroke-linecap="round"/>
  <path d="M30 61c8-2 16-2 23 0M30 72c8-2 16-2 23 0" stroke="#a98a1e" stroke-width="3" stroke-linecap="round" fill="none"/>
  <circle cx="121" cy="35" r="21" fill="#f5f5ef"/>
  <circle cx="121" cy="35" r="21" fill="none" stroke="#ffe14d" stroke-width="3"/>
  <path d="M121 35V24M121 35l8 6" stroke="#20201c" stroke-width="3.4" stroke-linecap="round"/>
</svg>`;

export function renderBoboLanding(mode, { clock, escapeHTML }) {
  const item = boboModes.find((entry) => entry.mode === mode);
  if (!item) return '';
  const image = item.mode === 'bobo-study' ? studyArt : `<img src="./assets/bobo-modes/${item.asset}.webp" alt="" draggable="false">`;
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
