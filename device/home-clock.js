const timeZone = 'Asia/Shanghai';
const clockFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone, month: 'numeric', day: 'numeric', weekday: 'short',
});

export function formatHomeClock(now = new Date()) {
  return clockFormatter.format(now);
}

export function formatHomeDate(now = new Date()) {
  const parts = Object.fromEntries(dateFormatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.month}/${parts.day} ${parts.weekday}`;
}

export function renderHomeInfo({ battery = 0, charging = false } = {}, now = new Date()) {
  const value = Number(battery);
  const level = Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0;
  const tone = level <= 10 ? ' is-critical' : level <= 20 ? ' is-low' : '';
  const label = `电量 ${level}%${charging ? '，正在充电' : ''}${level <= 20 ? '，低电量' : ''}`;
  return `<div class="home-info">
    <time class="home-clock" datetime="${now.toISOString()}">${formatHomeClock(now)}</time>
    <p class="home-date">${formatHomeDate(now)}</p>
    <div class="home-battery${tone}${charging ? ' is-charging' : ''}" role="status" aria-label="${label}">
      <svg class="home-battery-icon" viewBox="0 0 28 16" fill="none" aria-hidden="true"><rect x="1" y="1" width="23" height="14" rx="3" stroke="currentColor" stroke-width="2"/><path d="M27 5v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect class="home-battery-fill" x="4" y="4" width="${17 * level / 100}" height="8" rx="1" fill="currentColor"/></svg>
      ${charging ? '<span class="home-battery-charging" aria-hidden="true">ϟ</span>' : ''}
      <span class="home-battery-value" aria-hidden="true">${level}%</span>
    </div>
  </div>`;
}
