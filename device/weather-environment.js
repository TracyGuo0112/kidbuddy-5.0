import { readControls } from '../shared/device-controls.js';
import { readFamilySetup } from '../shared/demo-reset.js';

export const weatherCacheKey = 'kidbuddy.play-weather.city.v1';
export const greetingKey = 'kidbuddy.play-greetings.v1';

// 仅保留两大主屏场景联动：1) 个人生日  2) 当天天气（晴 / 阴 / 雨 / 雪）；只做波波主屏换装，不做故事/气泡联动。
export const sceneCostumes = {
  birthday: { label: '宝贝生日', category: 'birthday' },
  sunny: { label: '晴天', category: 'weather' },
  cloudy: { label: '阴天', category: 'weather' },
  rain: { label: '雨天', category: 'weather' },
  snow: { label: '雪天', category: 'weather' },
};

const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
});

export function localMoment(now = new Date()) {
  const { year, month, day, hour } = Object.fromEntries(clock.formatToParts(now).map(part => [part.type, part.value]));
  return { date: `${year}-${month}-${day}`, hour: Number(hour) };
}

export function isQuietHours(now = new Date()) {
  const { hour } = localMoment(now);
  return hour >= 21 || hour < 7;
}

export function createWeatherEnvironment(device) {
  let cached = readControls(weatherCacheKey);
  function store(next) {
    if (next.scene === cached.scene && next.date === cached.date) return;
    cached = next;
    try { localStorage.setItem(weatherCacheKey, JSON.stringify(next)); } catch { /* Preview may block storage. */ }
  }
  function current(now = new Date()) {
    const { date } = localMoment(now);
    const manual = cached.date === date ? cached.scene : 'auto';
    if (manual === 'normal') return { date, scene: 'normal', source: '演示' };
    if (Object.hasOwn(sceneCostumes, manual)) {
      return { date, scene: manual, source: manual === 'birthday' ? '宝贝生日' : '当天天气' };
    }
    const birthday = readFamilySetup().profile?.birthday;
    if (birthday?.slice(-5) === date.slice(-5)) return { date, scene: 'birthday', source: '宝贝生日' };
    if (!device.network) return { date, scene: 'normal', source: '' };
    return { date, scene: 'normal', source: '' };
  }
  function setPreview(scene) {
    if (scene !== 'auto' && scene !== 'normal' && !Object.hasOwn(sceneCostumes, scene)) return;
    store({ date: localMoment().date, scene });
  }
  function previewValue() {
    const { date } = localMoment();
    return cached.date === date && cached.scene ? cached.scene : 'auto';
  }
  return { current, setPreview, previewValue };
}
