// Seed associations follow the numbered episodes in the local demo catalog.
const groups = [
  ['science-animals', [
    ['frog', 'Frog', '青蛙', '🐸', '呱，呱！青蛙鼓起喉咙下面的小气囊，声音就传得更远啦。', 'classics-tom-sawyer'],
    ['elephant', 'Elephant', '大象', '🐘', '大象会发出像小号一样的声音，也会用低低的声音和远处的伙伴打招呼。'],
    ['dinosaur', 'Tyrannosaurus', '霸王龙', '🦖', '咚，咚！想象霸王龙迈开大步。它真正的叫声是什么样，现在还是个谜。'],
    ['owl', 'Owl', '猫头鹰', '🦉', '咕咕，咕咕！天黑以后，有些猫头鹰会用叫声告诉伙伴自己在哪里。'],
    ['bee', 'Bee', '蜜蜂', '🐝', '嗡嗡！蜜蜂快速扇动小翅膀，空气跟着振动，你就听见了嗡嗡声。'],
  ]],
  ['science-ocean', [
    ['wave', 'Wave', '海浪', '🌊', '哗啦！海浪涌到沙滩上，又轻轻退回大海。你能模仿一次海浪的声音吗？'],
    ['dolphin', 'Dolphin', '海豚', '🐬', '海豚会发出短短的咔嗒声。声音碰到东西弹回来，海豚就知道前面有什么。'],
    ['whale', 'Whale', '鲸鱼', '🐋', '有些鲸鱼会在水里唱低沉的歌。长长的声音能传到很远的地方。'],
    ['seagull', 'Seagull', '海鸥', '🐦', '海边常常能听见海鸥响亮的叫声。闭上眼睛，想象它正从头顶飞过。'],
    ['ship', 'Ship', '轮船', '🚢', '呜——轮船的汽笛响了！船员可以用不同的声音信号提醒附近的船。'],
  ]],
  ['science-why', [
    ['thunder', 'Thunder', '打雷', '⛈️', '轰隆隆！闪电让旁边的空气突然变热、膨胀，就产生了雷声。'],
    ['rain', 'Rain', '下雨', '🌧️', '滴答，滴答！小雨点落在叶子和屋顶上，唱出来的歌也不太一样。'],
    ['wind', 'Wind', '大风', '🍃', '呼——风吹过树叶，树叶碰在一起，沙沙的声音就传过来啦。'],
    ['snow', 'Snow', '下雪', '❄️', '小雪花轻轻落下，周围很安静。脚踩在新雪上，反而会发出咯吱声。'],
    ['stream', 'Stream', '溪流', '💧', '叮咚！溪水从石头缝里穿过去，水花和小气泡一起发出不同的声音。'],
  ]],
  ['science-magic-school-bus', [
    ['fire-engine', 'Fire engine', '消防车', '🚒', '呜哇，呜哇！消防车去救援时会拉响警报，让前面的人听见它来了。'],
    ['train', 'High-speed train', '高铁', '🚄', '嗖——高铁顺着铁轨飞快地跑过，车轮和空气一起发出了声音。'],
    ['plane', 'Airplane', '飞机', '✈️', '轰隆隆！飞机的发动机发出响声，让它能够飞上天空。'],
    ['bike', 'Bicycle', '自行车', '🚲', '叮铃铃！轻轻拨一下车铃，自行车就用铃声和路上的人打招呼。'],
    ['bus', 'Bus', '公交车', '🚌', '嘀嘀！公交车开进站，车门轻轻打开，乘客就能排队上车啦。'],
  ]],
];

const sounds = groups.flatMap(([groupAlbum, rows]) => rows.map(([id, english, title, symbol, narration, albumId = groupAlbum], index) => ({
  id, title, english, kind: 'sound', symbol, narration, albumId, episodeId: `${albumId}-episode-${String(index + 1).padStart(2, '0')}`,
})));

const discoveries = [
  ['apple', '苹果', 'Apple', '🍎', '苹果清脆多汁，含有水分和膳食纤维，切开接触空气会慢慢变色哦。', 'science-why'],
  ['dog', '小狗', 'Dog', '🐶', '小狗的嗅觉非常灵敏，会摇尾巴表达情绪，遇到陌生小狗要先问大人哦。', 'science-animals'],
  ['book', '图画书', 'Picture book', '📖', '图画书把画面和文字合在一起讲故事，仔细看插画常常能发现隐藏线索！', 'stories-sleeping-beauty'],
].map(([id, title, english, symbol, narration, albumId]) => ({ id, title, english, symbol, narration, albumId, kind: 'knowledge' }));

export const soundCards = [...sounds, ...discoveries];
