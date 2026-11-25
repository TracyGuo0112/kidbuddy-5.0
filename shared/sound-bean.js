export const beanColors = {
  red: ['红', '#ff6664'],
  yellow: ['黄', '#ffce54'],
  blue: ['蓝', '#69afff'],
  green: ['绿', '#75d28b'],
  white: ['白', '#faf9eb'],
  dark: ['黑', '#787392'],
};

const definitions = [
  [
    'red-red',
    '噼啪篝火糖',
    '🔥',
    '人类是怎么发现火的？',
    '木柴噼啪响，火光把山洞照亮了。早期的人类学会保护火种，用它取暖，也用它把食物烤熟。',
  ],
  [
    'red-yellow',
    '轰隆火山果',
    '🌋',
    '恐龙为什么会灭绝？',
    '轰隆隆，山顶冒出一团灰云。很久以前，地球遭到小行星撞击，天空变得灰蒙蒙，许多恐龙失去了食物。你听，脚下的大地还藏着故事呢。',
  ],
  [
    'red-blue',
    '呜哇消防铃',
    '🚒',
    '勇敢消防车大冒险',
    '消防站的铃响啦！小消防车亮起红灯，呜哇呜哇，出发！街角的小猫困在树上。消防员架起云梯，小猫跳回了温暖的怀抱。',
  ],
  [
    'red-green',
    '咔嚓西瓜豆',
    '🍉',
    '夏天里的水果秘密',
    '咔嚓！切开的西瓜里，黑色的籽儿排成了队。小熊尝了一口，呀，沙沙甜甜的！你还在什么水果里找到过种子呢？',
  ],
  [
    'red-white',
    '叮铃圣诞钟',
    '🔔',
    '雪夜里的铃铛',
    '叮铃铃，小鹿的铃铛响了。雪地里有一排小小的脚印，原来是兔子在给邻居送围巾。小鹿跟了上去，给它照亮回家的路。',
  ],
  [
    'yellow-yellow',
    '嗡嗡蜂蜜罐',
    '🐝',
    '勤劳小蜜蜂的一天',
    '嗡嗡嗡，小蜜蜂飞进花心，吸了一口甜甜的花蜜。回家的路上，它把花粉轻轻带到另一朵花上。花儿也收到了礼物。',
  ],
  [
    'yellow-blue',
    '哗啦雷雨云',
    '🌧️',
    '雨滴的奇妙旅行',
    '小水滴从云上出发，啪嗒，落在叶尖上。它滑进小溪，跑进大河。太阳暖暖一照，它又能变成水蒸气去找云朋友。',
  ],
  [
    'yellow-green',
    '吱吱大草原',
    '🦁',
    '非洲动物大百科',
    '草丛里，蟋蟀轻轻唱歌。远处传来低沉的吼声，是狮子在向伙伴打招呼。小斑马竖起耳朵，听听草原还藏着谁。',
  ],
  [
    'yellow-white',
    '叮咚起床号',
    '🐓',
    '太阳公公为什么早起？',
    '喔喔喔！公鸡看见天边泛起金光。地球慢慢转动，我们住的地方转向太阳，清晨就来啦。你起床时先听到了什么？',
  ],
  [
    'blue-blue',
    '咕噜深海泡',
    '🐋',
    '海底两万里儿童版',
    '潜水艇慢慢下沉，玻璃窗外冒出一串气泡。远方传来鲸鱼低低的歌声，小小探险家把灯调暗，安静地听了一会儿。',
  ],
  [
    'blue-green',
    '嘎嘎池塘曲',
    '🐸',
    '小蝌蚪找妈妈',
    '池塘里的小蝌蚪甩甩尾巴。呱呱，是谁在叫？它游到荷叶下，看见一只圆眼睛、白肚皮的大青蛙。妈妈，我找到你啦！',
  ],
  [
    'blue-white',
    '呼呼海浪螺',
    '🐚',
    '听，大海在呼吸',
    '哗，海浪轻轻推着贝壳。沙滩湿了又干，海鸥绕着礁石飞了一圈。闭起眼睛，跟着波浪，一起慢慢呼吸。',
  ],
  [
    'green-green',
    '嗷呜恐龙林',
    '🦕',
    '恐龙大陆',
    '蕨树叶子沙沙响，一只长颈恐龙从树林里探出头。它伸长脖子，轻轻卷走一口嫩叶。小恐龙踩着大脚印，跟在它身后。',
  ],
  [
    'green-white',
    '呼呼蒲公英',
    '🌱',
    '风是从哪里来的？',
    '蒲公英的白绒毛飞起来了。空气从一个地方流向另一个地方，就变成了风。那颗小种子搭上风的顺风车，要去哪里安家呢？',
  ],
  [
    'white-white',
    '沙沙踩雪靴',
    '❄️',
    '冰雪王国的秘密',
    '咯吱，咯吱，小狐狸踩过雪地，留下一串梅花一样的脚印。它抬头一看，小雪花落在鼻尖，化成一粒亮亮的水珠。',
  ],
  [
    'dark',
    '暗夜星尘',
    '🌟',
    '星星的晚安曲',
    '天幕暗下来，蛐蛐在草丛里轻轻唱歌。一颗星星点亮，接着又是一颗。闭上眼，和小星星说声晚安。',
  ],
];

export const beanRecipes = definitions.map(([id, name, icon, story, script]) => ({
  id,
  name,
  icon,
  story,
  script,
  colors: id.split('-'),
  audio: './assets/sound-beans/' + id + '.m4a',
}));
export function beanRecipe(a, b) {
  if (a === 'dark' || b === 'dark') return beanRecipes.at(-1);
  return beanRecipes.find(
    (r) => (r.colors[0] === a && r.colors[1] === b) || (r.colors[0] === b && r.colors[1] === a),
  );
}

export const beanPrefix = 'kidbuddy.sound-bean.';
export const beanPhotoSetting = beanPrefix + 'photos-enabled';
export const beanEventPrefix = beanPrefix + 'event.';
const photoPrefix = beanPrefix + 'photo.';
const recent = new Map();
const emit = () => window.dispatchEvent(new Event('sound-beans-change'));
export const isBeanPhoto = (value) => typeof value === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value);
const validEvent = (e) =>
  e && typeof e.id === 'string' && beanRecipes.some((r) => r.id === e.recipe) && Number.isFinite(e.at);
export function beanAlbumEnabled() {
  try {
    return localStorage.getItem(beanPhotoSetting) === '1';
  } catch {
    return false;
  }
}
export function enableBeanAlbum(enabled) {
  try {
    localStorage.setItem(beanPhotoSetting, enabled ? '1' : '0');
  } catch {
    return false;
  }
  emit();
  return true;
}
export function readBeanEvents(syncedOnly = false) {
  const records = new Map(recent);
  try {
    for (const key of Object.keys(localStorage).filter((k) => k.startsWith(beanEventPrefix))) {
      try {
        const e = JSON.parse(localStorage.getItem(key));
        if (validEvent(e) && !recent.has(e.id)) records.set(e.id, e);
      } catch {
        /* Ignore an incomplete record. */
      }
    }
  } catch {
    /* Private windows keep a session collection. */
  }
  return [...records.values()]
    .filter((e) => !syncedOnly || e.synced)
    .map((e) => (syncedOnly ? { ...e, listened: e.syncedListened ?? e.listened } : e))
    .sort((a, b) => b.at - a.at);
}
function writeEvent(event) {
  try {
    localStorage.setItem(beanEventPrefix + event.id, JSON.stringify(event));
    recent.delete(event.id);
  } catch {
    recent.set(event.id, event);
  }
  emit();
}
export function collectBean(recipe, colors, photos, online) {
  const previous = readBeanEvents();
  const event = {
    id: globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2),
    at: Date.now(),
    recipe: recipe.id,
    colors: [...colors],
    synced: Boolean(online),
    syncedListened: 0,
    listened: 0,
  };
  writeEvent(event);
  if (beanAlbumEnabled() && photos.length && photos.every(isBeanPhoto)) {
    try {
      localStorage.setItem(photoPrefix + event.id, JSON.stringify(photos));
    } catch {
      /* Preserve the collection when photo storage is full. */
    }
  }
  return {
    event,
    fresh: !previous.some((e) => e.recipe === recipe.id),
    count: new Set([event, ...previous].map((e) => e.recipe).filter((id) => id !== 'dark')).size,
  };
}
export function beanPhotos(id) {
  try {
    const p = JSON.parse(localStorage.getItem(photoPrefix + id));
    return Array.isArray(p) ? p.filter(isBeanPhoto) : [];
  } catch {
    return [];
  }
}
export function noteBeanListening(id, seconds, online) {
  const event = readBeanEvents().find((e) => e.id === id);
  if (!event || !(seconds > 0)) return;
  const listened = (Number(event.listened) || 0) + seconds;
  writeEvent({
    ...event,
    listened,
    synced: event.synced || Boolean(online),
    syncedListened: online ? listened : (event.syncedListened ?? event.listened),
  });
}
export function syncBeans() {
  for (const event of readBeanEvents()) {
    if (!event.synced || event.syncedListened !== event.listened)
      writeEvent({ ...event, synced: true, syncedListened: event.listened });
  }
}
export function clearSoundBeans() {
  recent.clear();
  try {
    for (const k of Object.keys(localStorage).filter((k) => k.startsWith(beanPrefix))) localStorage.removeItem(k);
  } catch {}
  emit();
}
