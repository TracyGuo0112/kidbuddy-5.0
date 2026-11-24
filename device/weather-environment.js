import { readControls } from '../shared/device-controls.js';
import { readFamilySetup } from '../shared/demo-reset.js';

export const weatherCacheKey = 'kidbuddy.play-weather.city.v1';
export const greetingKey = 'kidbuddy.play-greetings.v1';

export const skies = {
  rain: { icon: '☔', label: '小雨', title: '雨滴的旅行', greeting: '外面下雨啦，出门记得穿雨鞋哦。要不要听一个《雨滴的旅行》？', story: '小雨滴啪嗒一声，跳上了荷叶。青蛙撑起一把绿伞，送它去池塘看彩虹。' },
  snow: { icon: '❄️', label: '飘雪', title: '雪花邮递员', greeting: '外面飘雪啦！要听听《雪花邮递员》吗？', story: '一片雪花轻轻落在兔子的鼻尖。兔子眨眨眼，把冬爷爷的信，捂成了一滴亮晶晶的水珠。' },
  morning: { icon: '☀️', label: '早安', title: '太阳的早班车', greeting: '早上好！听听《太阳的早班车》吧。', story: '天刚亮，小松鼠就搭上了第一束阳光。它掠过草尖，把每一颗露珠都叫醒了。' },
  noon: { icon: '🌻', label: '午休', title: '向日葵打个盹', greeting: '午休啦，一起来听《向日葵打个盹》吧。', story: '蜜蜂停下了翅膀。向日葵低下金色的脑袋，悄悄送来一小片阴凉。' },
  afternoon: { icon: '⛅', label: '午后', title: '云朵散步', greeting: '午后好！要陪小云朵散散步吗？', story: '一朵白云走累啦，趴在小山顶上。山羊踮起脚尖，以为天空送来了一团棉花糖。' },
  evening: { icon: '🌅', label: '晚霞', title: '落日捉迷藏', greeting: '天边变成橙色啦！要听《落日捉迷藏》吗？', story: '小山偷偷把太阳藏在身后。小鸟一眼就找到了，因为太阳把半边天空都染成了橘子色。' },
  night: { icon: '🌙', label: '晚安', title: '月亮的小船', greeting: '晚安啦，要坐上月亮的小船吗？', story: '月亮摇着弯弯的小船。小熊把一个哈欠放进船舱，让星星替它送到梦里。' },
  birthday: { icon: '🎂', label: '生日', title: '吹生日蜡烛', greeting: '生日快乐！许个心愿，一起吹蜡烛吧。' },
};

const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
export function localMoment(now = new Date()) {
  const { year, month, day, hour } = Object.fromEntries(clock.formatToParts(now).map(part => [part.type, part.value]));
  const period = hour < 5 || hour >= 21 ? 'night' : hour < 11 ? 'morning' : hour < 14 ? 'noon' : hour < 18 ? 'afternoon' : 'evening';
  return { date: year + '-' + month + '-' + day, period };
}

export function createWeatherEnvironment(device) {
  let cached = readControls(weatherCacheKey);
  function store(next) {
    if (next.city === cached.city && next.sky === cached.sky && next.date === cached.date) return;
    cached = next;
    try { localStorage.setItem(weatherCacheKey, JSON.stringify(next)); } catch { /* A session can keep using its last city in memory. */ }
  }
  function current(now = new Date()) {
    const { date, period } = localMoment(now);
    if (!device.network) return { date, sky: period, source: '本地时间' };
    const located = device.signal > 1;
    if (located && (!cached.city || cached.date !== date)) store({ city: '上海', date, sky: 'auto' });
    const city = located ? '上海' : cached.city;
    const birthday = readFamilySetup().profile?.birthday;
    if (birthday?.slice(-5) === date.slice(-5)) return { date, sky: 'birthday', source: '宝贝生日' };
    const sky = city && cached.date === date && Object.hasOwn(skies, cached.sky) ? cached.sky : period;
    return { date, sky, source: city ? (located ? '演示城市' : '缓存城市') + ' · ' + city : '本地时间' };
  }
  function setPreview(sky) {
    if (!device.network || !Object.hasOwn(skies, sky) && sky !== 'auto') return;
    if (device.signal <= 1 && !cached.city) return;
    store({ city: cached.city || '上海', date: localMoment().date, sky });
  }
  return { current, setPreview };
}
