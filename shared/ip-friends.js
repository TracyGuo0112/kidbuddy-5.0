// 种子旅行 & 做客朋友：全部使用喜马拉雅儿童官方 IP 头像，并与对应朋友专辑一一关联。
const rawIpFriends = [
  ['nezha', '李哪吒', '一年级小英雄', '陈塘关小学', '#f6ab70', 1.06, 1.1, '我是李哪吒！踩着风火轮追上了你的小种子，把它种在陈塘关的荷花池边啦！', 'growth-li-school', '李哪吒上学记·一年级', '荷塘风火轮', 'growth'],
  ['haxiaolang', '哈小浪', '校园开心果', '星狗小学', '#8fd6ff', 1.12, 1.08, '哈喽我是哈小浪！你的种子飘到教室窗台啦，快和我一起听校园趣事吧！', 'growth-ha-school', '哈小浪上学记', '星狗吉他', 'growth'],
  ['nailong', '奶龙', '贪吃小恐龙', '奶龙乐园', '#ffe066', 1.18, 1.04, '哇呀呀，我是奶龙！你的小种子掉进我的零食筐旁边啦，我一定好好照顾它！', 'ip-nailong', '奶龙搞笑大冒险', '奶龙小星星', 'stories'],
  ['pawpatrol', '汪汪队', '救援小分队', '冒险湾总部', '#7dc7ff', 1.04, 1.06, '没有困难的工作，只有勇敢的狗狗！汪汪队已经接住你的小种子啦！', 'ip-pawpatrol', '汪汪队立大功', '冒险湾徽章', 'stories'],
  ['octonauts', '海底小纵队', '海洋探险家', '章鱼堡基地', '#7ce3e0', 1.0, 1.02, '海底小纵队报告！你的小种子漂到章鱼堡啦，一起去探索神秘大海吧！', 'ip-octonauts', '海底小纵队', '章鱼堡勋章', 'science'],
  ['ultraman', '奥特曼', '光之巨人', '光之国', '#9ec5ff', .88, .98, '我是奥特曼！光之国收到了你寄来的勇气种子，它会发出温暖的光芒！', 'ip-ultraman', '奥特曼英雄故事', '光之徽记', 'stories'],
  ['doraemon', '哆啦A梦', '未来好伙伴', '大雄的房间', '#6ec6ff', 1.08, 1.02, '我是哆啦A梦！我从四次元口袋拿出放大灯照了照你的种子，马上要发芽啦！', 'ip-doraemon', '哆啦A梦奇幻故事', '竹蜻蜓', 'stories'],
  ['peppa', '小猪佩奇', '爱跳泥坑的佩奇', '佩奇的山顶小屋', '#ffb3cf', 1.2, 1.05, '哼哼！我是小猪佩奇，我和乔治在花园泥坑边捡到了你的小种子！', 'ip-peppa', '小猪佩奇欢乐日常', '金色泥坑靴', 'stories'],
  ['secrets100', '100个秘密', '好奇小博士', '秘密实验室', '#ffb8cb', 1.14, 1.04, '你好呀！你的种子飞进了秘密实验室，快来一起揭开动物和世界的 100 个秘密吧！', 'science-animals', '动物的100个秘密', '秘密放大镜', 'science'],
  ['sanguo', '三国演义', '卧龙小军师', '卧龙书院', '#a8c2ff', .92, .96, '羽扇轻摇，东风送来一颗好种子！快来卧龙书院听三国智谋故事吧！', 'classics-three-kingdoms', '三国演义', '诸葛羽扇', 'classics'],
  ['babybus', '宝宝巴士', '启蒙好伙伴', '奇奇妙妙乐园', '#9fe7b2', 1.16, 1.04, '滴答滴答，宝宝巴士到站啦！奇奇妙妙已经把你的小种子种在快乐花坛里！', 'ip-babybus', '宝宝巴士启蒙故事', '快乐方向盘', 'growth'],
  ['treasurechina', '大中华寻宝记', '寻宝小分队', '神兽博物馆', '#ffd185', 1.06, 1.05, '太棒啦！你的小种子跟着神兽一起出发寻宝，带你逛遍大中华的奇妙名胜！', 'ip-treasurechina', '大中华寻宝记', '寻宝罗盘', 'science'],
  ['pvz', '植物大战僵尸', '花园守卫队', '戴夫的阳光花园', '#a9eb8f', 1.04, 1.04, '豌豆射手报到！你的小种子落在了阳光花园，晒晒太阳就会变超强！', 'ip-pvz', '植物大战僵尸大冒险', '金色向日葵', 'language'],
  ['minecraft', '我的世界', '方块冒险家', '方块大陆', '#8ee0a6', 1.0, 1.04, '叮！方块大陆收到一颗像素种子，我们一起搭建属于你的梦幻树屋吧！', 'ip-minecraft', '我的世界冒险日记', '钻石小镐', 'language'],
  ['labrador', '安全警长', '正义小警长', '安全警局', '#89c4ff', .94, 1.0, '安全警长啦布拉多向你敬礼！小种子已经安全抵达，快来学安全小本领！', 'ip-labrador', '安全警长啦布拉多', '安全警徽', 'growth'],
  ['teenieping', '奇妙萌可', '魔法小精灵', '情感王国', '#ffc2e2', 1.22, 1.06, '萌可萌可！你的种子飘进了情感王国，闪闪发亮的魔法花就要绽放啦！', 'ip-teenieping', '奇妙萌可魔法日记', '萌可魔法棒', 'stories'],
  ['bubaichi', '我是不白吃', '美食科普家', '不白吃厨房', '#ffd88a', 1.1, 1.06, '我是不白吃，我真是太有文化了！你的种子长成美味果子，我给你讲美食故事！', 'ip-bubaichi', '我是不白吃美食百科', '美味小汤勺', 'science'],
  ['detective', '好奇侦探社', '推理小侦探', '迷雾侦探屋', '#f9d07a', 1.04, 1.0, '报告社长！在窗台发现一颗神秘种子，这就是今天的新线索，快来看看吧！', 'ip-detective', '好奇侦探社', '侦探手电筒', 'science'],
  ['curiosity', '好奇心出发', '探索小队长', '好奇星球', '#9be2ff', 1.08, 1.05, '好奇心出发啦！你的小种子带我们发现了一个超酷的新问题，一起来探索吧！', 'ip-curiosity', '好奇心出发', '探索望远镜', 'science'],
  ['goodnightmama', '晚安妈妈', '温柔讲故事官', '星光卧室', '#d6c2ff', .96, .92, '宝贝你好呀，晚安妈妈接住了你的小种子，把它放在月光下，伴你安心听故事。', 'ip-goodnightmama', '晚安妈妈睡前故事', '弯弯月亮枕', 'stories'],
  ['baolin', '保林叔叔', '故事大王', '保林故事屋', '#ffca99', .9, .96, '小朋友你好，我是保林叔叔！你的小种子飘进故事屋啦，今天想听什么冒险？', 'ip-baolin', '保林叔叔讲故事', '故事话筒', 'stories'],
  ['jiaqing', '嘉庆叔叔', '百科讲述人', '嘉庆魔法书房', '#b8d7ff', .92, .96, '欢迎来到嘉庆叔叔的故事会！你的种子落在了魔法书架上，翻开就能听见新世界！', 'ip-jiaqing', '嘉庆叔叔故事会', '魔法书签', 'stories'],
  ['quxiaoqi', '曲小奇', '活力小伙伴', '小奇成长营', '#ffb899', 1.14, 1.06, '嘿！我是曲小奇，你的小种子刚好落在我书包上，快一起来听精彩故事吧！', 'ip-quxiaoqi', '曲小奇成长记', '活力小书包', 'growth'],
  ['dundun', '小鸡敦敦', '软萌小黄鸡', '阳光鸡舍', '#ffe47a', 1.22, 1.05, '叽叽叽！我是小鸡敦敦，我把你的小种子藏在暖乎乎的羽毛窝里啦！', 'ip-dundun', '小鸡敦敦趣事多', '小黄鸡羽毛', 'stories'],
  ['chuichui', '开心锤锤', '搞笑达人', '锤锤欢乐村', '#ffd178', 1.12, 1.08, '哈哈我是开心锤锤！你的小种子逗得全村都乐开花了，快来一起笑哈哈！', 'ip-chuichui', '开心锤锤爆笑故事', '开心小木锤', 'stories'],
  ['duoduoluo', '多多罗', '奇幻探险家', '多多罗小镇', '#9be7d0', 1.08, 1.04, '你好呀，我是多多罗！你的种子飘过森林来到小镇，一场奇遇马上开始！', 'ip-duoduoluo', '多多罗奇遇记', '奇遇风车', 'stories'],
  ['fairyschool', '妖精学校', '魔法学员', '云端妖精学院', '#e4bfff', 1.16, 1.02, '欢迎来到妖精学校！你的种子吸收了星辰露水，正在魔法温室里悄悄发芽！', 'ip-fairyschool', '妖精学校魔法课', '星尘魔杖', 'stories'],
  ['beishaoxia', '北少侠', '正义小侠客', '竹林侠客居', '#9ad4ff', 1.0, 1.06, '在下北少侠！轻功一跃接住了你的种子，邀你共赴一场热血武侠梦！', 'ip-beishaoxia', '北少侠武侠传奇', '竹林佩剑', 'stories'],
  ['dongfang', '东方幻游记', '神话旅人', '山海奇境', '#ffbe99', 1.02, 1.02, '东方幻游记启程啦！你的小种子飘进山海奇境，唤醒了古老的神奇传说！', 'ip-dongfang', '东方幻游记', '山海玉佩', 'stories'],
  ['xiaopin', '小品一家人', '温暖一家亲', '小品温馨小屋', '#ffc9a8', 1.1, 1.04, '欢迎来小品一家人做客！大家围坐在一起照顾你的小种子，可热闹啦！', 'ip-xiaopin', '小品一家人', '全家福相框', 'stories'],
  ['shaonianpai', '少年派', '追梦少年', '奇幻星海船', '#9ec8ff', 1.04, 1.04, '扬帆起航！我是少年派，你的种子已经乘着海风登上星海船啦！', 'ip-shaonianpai', '少年派奇幻冒险', '星海船舵', 'stories'],
];

export const ipFriends = rawIpFriends.map(
  ([id, name, role, homeland, accent, pitch, rate, greeting, albumId, albumTitle, badgeTitle, categoryId]) => ({
    id,
    name,
    role,
    homeland,
    avatar: `./assets/ip-friends/${id}.webp`,
    accent,
    pitch,
    rate,
    greeting,
    albumId,
    albumTitle,
    badgeTitle,
    categoryId,
  }),
);

export const renderIpAvatar = (friend, className = 'ip-avatar-img') =>
  `<img class="${className}" src="${friend.avatar}" loading="lazy" decoding="async" alt="${friend.name}" draggable="false">`;

export const boboOutfits = [
  { id: 'default', name: '经典波波', icon: '🐾', cost: 0, bondBonus: 0, style: '经典', quip: '还是最自在的经典样子啦！' },
  { id: 'explorer-hat', name: '探险小帽', icon: '🎩', cost: 30, bondBonus: 15, style: '探险风', quip: '戴上探险小帽，一起出发去寻宝！' },
  { id: 'rainbow-bow', name: '彩虹蝴蝶结', icon: '🎀', cost: 30, bondBonus: 15, style: '可爱风', quip: '彩虹蝴蝶结漂不漂亮呀？' },
  { id: 'star-glasses', name: '星星眼镜', icon: '🌟', cost: 90, bondBonus: 30, style: '探险风', quip: '戴上星星眼镜，今天是不是超酷！' },
  { id: 'magic-crown', name: '魔法小皇冠', icon: '👑', cost: 90, bondBonus: 30, style: '可爱风', quip: '闪闪小皇冠，我是声音小王子！' },
  { id: 'space-helmet', name: '宇航头盔', icon: '🧑‍🚀', cost: 180, bondBonus: 50, style: '探险风', quip: '宇航头盔就位，准备飞向声音星球！' },
  { id: 'bunny-hood', name: '软萌兔耳帽', icon: '🐰', cost: 180, bondBonus: 50, style: '可爱风', quip: '软乎乎的长耳朵，快来摸摸看！' },
];
