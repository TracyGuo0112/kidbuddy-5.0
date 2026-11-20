export const trafficDemoKey = 'kidbuddy.traffic-demo.v1';
export const trafficPlan = { name: '30 天 · 10 GB', totalGB: 10, usedGB: 3.2 };

const termMs = 30 * 24 * 60 * 60 * 1000;
const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai',
});
let previewExpiry;

function saveExpiry(until) {
  previewExpiry = until;
  try { localStorage.setItem(trafficDemoKey, String(until)); }
  catch { /* Keep the example usable when browser storage is unavailable. */ }
}

export function readTrafficDemo() {
  try {
    const raw = localStorage.getItem(trafficDemoKey);
    const until = Number(raw);
    if (raw && until > 0 && until <= 8.64e15) return until;
    saveExpiry(Date.now() + termMs);
  } catch {
    previewExpiry ??= Date.now() + termMs;
  }
  return previewExpiry;
}

export const formatTrafficExpiry = (until) => dateFormat.format(until);

export function renewTrafficDemo() {
  const current = readTrafficDemo();
  const next = Math.max(current, Date.now()) + termMs;
  saveExpiry(next);
  return next;
}
