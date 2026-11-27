export const chapters = {
  shore: {
    title: '恐龙岛大冒险', icon: '🦕', caption: '脚印在这里分成了两条路。',
    narration: '潮水退了，沙滩上露出一串圆圆的脚印。波波竖起耳朵，听！山洞里有谁在打喷嚏，木桥那头也传来轻轻的拍水声。点一点屏幕，选进山洞还是过木桥吧！',
    choices: [['cave', '进山洞', '⛰️'], ['bridge', '过木桥', '🌉']],
  },
  cave: {
    title: '山洞里的喷嚏', icon: '🥚', caption: '小恐龙的喷嚏吹亮了水晶。',
    narration: '阿嚏！一只小恐龙揉揉鼻子。它每打一个喷嚏，墙上的紫水晶就闪一下。你想递上手帕，还是轻轻敲响水晶？点一张卡片告诉我吧！',
    choices: [['scarf', '递手帕', '🧣'], ['crystal', '敲水晶', '💎']],
  },
  bridge: {
    title: '桥下的小信使', icon: '🪶', caption: '翼龙要把一片小羽毛送回家。',
    narration: '木桥晃呀晃，一只小翼龙叼着羽毛在桥边等妈妈。你想把羽毛放进叶子船，还是举高羽毛让妈妈看见？点屏幕选一个吧！',
    choices: [['boat', '放叶子船', '🍃'], ['wing', '举高羽毛', '🪶']],
  },
};

export const remindNarration = '点一点屏幕上的卡片，选一条路线继续探险吧！';

export const endings = {
  scarf: { title: '恐龙的新朋友', icon: '🦖', caption: '你收到了一个暖乎乎的拥抱。', narration: '手帕刚好接住了一个大喷嚏。小恐龙咧嘴笑了，用圆圆的脑袋蹭蹭你的手。你收获了恐龙岛上的第一个拥抱！下次再来听听水晶的声音吧。' },
  crystal: { title: '水晶音乐会', icon: '💎', caption: '整座山洞为你唱了一首歌。', narration: '叮！水晶一块接一块亮起来，像天上的星星。小恐龙跟着旋律哼起歌，整座山洞都成了你的音乐盒。' },
  boat: { title: '羽毛邮差', icon: '🍃', caption: '叶子船把羽毛送到了妈妈身边。', narration: '一片叶子，一根羽毛，小船沿着溪流轻轻摇。翼龙妈妈跟着小船找到了宝宝，送给你一根金色的羽毛。' },
  wing: { title: '云端的翅膀', icon: '🪽', caption: '你和翼龙飞过了彩色的山谷。', narration: '阳光照在羽毛上，亮得像一颗小星星。翼龙妈妈看见了！她接上宝宝，也带着你绕着山谷飞了一圈。' },
};

export const propRoles = {
  fire: { name: '消防员', tool: '消防对讲机', icon: '🚒', primary: '出动', secondary: '接任务', effect: '消防车出发，水枪准备！', dispatch: '消防员请注意！沙发上的喷火怪兽，需要你用想象中的水枪降降温。' },
  doctor: { name: '小医生', tool: '神奇听诊器', icon: '🩺', primary: '听心跳', secondary: '听诊断', effect: '扑通，扑通……', dispatch: '小熊今天需要一个隐形创可贴，再加上一个大大的拥抱！' },
  space: { name: '宇航员', tool: '宇航控制舱', icon: '🚀', primary: '发射', secondary: '收电波', effect: '三、二、一，火箭发射！', dispatch: '滋滋，这里是月亮电台。我们收到了你的信号，请向地球挥挥手！' },
};
