export const ipFriends = [
  ['qiqi', '奇奇', '森林向导', '石头森林', '🐿️', '#aee7a6', 1.18, 1.06, '你的种子落在石头森林啦！我是奇奇，我给它找了一块暖暖的青苔床。', 'science-why', '十万个为什么', '青苔种子床'],
  ['xibao', '喜宝', '草原伙伴', '大草原', '🦁', '#f7da99', .88, .95, '嘿，我是喜宝！我看见你的种子越过草尖，斑马和我会一起照看它。', 'science-animals', '动物的100个秘密', '草原的风'],
  ['gulu', '咕噜', '恐龙朋友', '恐龙谷', '🦕', '#aee7a6', .79, .9, '咕噜咕噜！我是咕噜。你的种子落进了我的大脚印，等下雨就会发芽啦！', 'science-animals', '动物的100个秘密', '恐龙脚印'],
  ['nezha', '李哪吒', '陈塘关小英雄', '陈塘关', '🔥', '#f6ab70', 1.04, 1.12, '我是李哪吒！我踩着风火轮追上了你的种子，把它种在陈塘关的荷花池边。', 'stories-nezha', '哪吒传奇', '荷塘风火轮'],
  ['mikefox', '狐小九', '侦探小助手', '侦探小镇', '🦊', '#ffce54', 1.08, .96, '这里是狐小九。我在窗台发现一颗毛茸茸的种子，原来是你寄来的线索！', 'stories-mike-fox', '神探迈克狐·国际学院篇', '窗台的线索'],
  ['wukong', '孙悟空', '花果山大圣', '花果山', '🐵', '#f8dd87', 1.16, 1.1, '俺老孙接到种子啦！我把它放在花果山的桃树边，等它长大就请你来瞧。', 'classics-west', '西游记', '花果山桃叶'],
].map(([id, name, role, homeland, icon, accent, pitch, rate, greeting, albumId, albumTitle, badgeTitle]) => ({
  id, name, role, homeland, icon, accent, pitch, rate, greeting, albumId, albumTitle, badgeTitle,
}));

export const boboOutfits = [
  { id: 'default', name: '经典波波', icon: '🐾', cost: 0 },
  { id: 'explorer-hat', name: '探险小帽', icon: '🎩', cost: 3 },
  { id: 'star-glasses', name: '星星眼镜', icon: '🌟', cost: 5 },
  { id: 'space-helmet', name: '宇航头盔', icon: '🧑‍🚀', cost: 8 },
];
