const utilityModes = [
  { mode: 'bobo-family', asset: 'family', title: '家庭通讯录', destination: 'family' },
  { mode: 'bobo-settings', asset: 'settings', title: '设置', destination: 'settings' },
];

const activityModes = [
  { mode: 'bobo-stories', asset: 'stories', title: '讲故事', destination: 'world' },
  { mode: 'bobo-english', asset: 'english', title: '学英语', destination: 'english' },
  { mode: 'bobo-explore', asset: 'explore', title: '爱探索', destination: 'explore' },
  { mode: 'bobo-play', asset: 'play', title: '陪你玩', destination: 'games' },
  { mode: 'bobo-feelings', asset: 'feelings', title: '心里话', destination: 'feelings' },
];

export const boboModes = [...utilityModes, ...activityModes];
// 分页圆点从首页开始：首页 → 五个频道 → 家庭通讯录 → 设置（最后一个）。
export const boboPageOrder = ['home', ...activityModes.map(({ mode }) => mode), ...utilityModes.map(({ mode }) => mode)];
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
