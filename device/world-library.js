import { ipFriends } from '../shared/ip-friends.js';

const daysFromNow = days => new Date(Date.now() + days * 86_400_000).toISOString();

// Access and learning descriptions are prototype policy, not claims about the real catalog.
const album = (id, title, sourceFile, { access = 'vip', freeUntil, cover, benefit = '用生动的故事陪孩子拓展知识，养成每天听一听的习惯。' } = {}) => ({
  id,
  title,
  sourceFile,
  cover: cover || `./assets/world-albums/${encodeURIComponent(sourceFile)}`,
  access,
  ...(freeUntil ? { freeUntil } : {}),
  benefit,
  // Only covers were supplied, so numbered episodes are editable placeholders rather than a real catalog.
  episodes: Array.from({ length: 5 }, (_, index) => ({
    id: `${id}-episode-${String(index + 1).padStart(2, '0')}`,
    number: index + 1,
    title: `${title} ${String(index + 1).padStart(2, '0')}集`,
  })),
});

const ipFriendAlbumsFor = (categoryId) => ipFriends
  .filter((friend) => friend.albumId.startsWith('ip-') && friend.categoryId === categoryId)
  .map((friend) => album(friend.albumId, friend.albumTitle, `${friend.id}.webp`, {
    access: 'free',
    cover: friend.avatar,
    benefit: `跟着${friend.name}在${friend.homeland}展开有趣冒险，边听故事边交朋友。`,
  }));

export const worldCollections = [
  {
    id: 'poetry', title: '诗词国学', artwork: 'poetry',
    albums: [
      album('poetry-tang-poems', '唐诗三百首', '唐诗三百首.webp', { access: 'free', benefit: '在诗歌的韵律里认识汉字、感受中华文化。' }),
      album('poetry-rhyme', '声律启蒙', '声律启蒙.webp', { benefit: '通过朗朗上口的对韵，积累语言表达和传统文化知识。' }),
      album('poetry-classical-prose', '一天一篇小古文', '古文.webp', { benefit: '每天接触一个古文小故事，培养阅读兴趣。' }),
    ],
  },
  {
    id: 'stories', title: '新鲜故事', artwork: 'story',
    albums: [
      album('stories-nezha', '哪吒传奇', '哪吒传奇.webp', { benefit: '跟随神话故事认识勇气、责任与成长。' }),
      album('stories-sleeping-beauty', '睡美人', '睡美人.webp', { access: 'free', benefit: '在经典童话中展开想象，享受亲子共听时光。' }),
      album('stories-super-tank', '口袋里的超级坦克', '坦克.webp', { benefit: '在奇妙冒险中练习想象，感受友谊与合作。' }),
      album('stories-mike-fox', '神探迈克狐·国际学院篇', '迈克狐.webp', { benefit: '跟着线索观察和思考，体验推理故事的乐趣。' }),
      ...ipFriendAlbumsFor('stories'),
    ],
  },
  {
    id: 'science', title: '科普百科', artwork: 'science',
    albums: [
      album('science-magic-school-bus', '神奇校车', '神奇校车.webp', { benefit: '跟着科学冒险探索自然现象，让孩子保持好奇心。' }),
      album('science-why', '十万个为什么', '十万个为什么.webp', { access: 'free', benefit: '从生活里的小问题出发，鼓励孩子主动观察和提问。' }),
      album('science-universe', '宇宙的100个秘密', '宇宙的秘密.webp', { benefit: '从星星、月亮到宇宙，陪孩子探索太空，点亮科学好奇心。' }),
      album('science-ocean', '海洋的100个秘密', '海洋的100个秘密.webp', { benefit: '认识海洋生物和海底世界，建立探索自然的兴趣。' }),
      album('science-animals', '动物的100个秘密', '动物的秘密.webp', { access: 'limited', freeUntil: daysFromNow(90), benefit: '发现动物的生活习性，学会观察生命、亲近自然。' }),
      ...ipFriendAlbumsFor('science'),
    ],
  },
  {
    id: 'growth', title: '成长启蒙', artwork: 'growth',
    albums: [
      album('growth-mi-school', '米小圈上学记·一至三年级', '米小圈（一二三年级）.webp', { benefit: '在校园故事中认识同伴相处和日常生活的小道理。' }),
      album('growth-ha-school', '哈小浪上学记', '哈小浪上学记.webp', { benefit: '用轻松的校园故事陪伴孩子适应学习生活。' }),
      album('growth-li-school', '李哪吒上学记·一年级', '李哪吒.webp', { access: 'free', benefit: '听听一年级的成长故事，感受上学与交朋友的快乐。' }),
      album('growth-finance', '写给孩子的金融财商课', '金融.webp', { benefit: '通过生活中的例子认识金钱、选择与合理规划。' }),
      ...ipFriendAlbumsFor('growth'),
    ],
  },
  {
    id: 'history', title: '历史人文', artwork: 'history',
    albums: [
      album('history-shiji', '史记·少年趣味版', '史记.webp', { benefit: '从历史人物与故事出发，打开理解中华历史的窗口。' }),
      album('history-cats', '如果历史是一群喵', '一群喵.webp', { benefit: '用有趣的故事亲近历史，积累人文知识。' }),
      album('history-amazing-china', '了不起五千年', '了不起五千年.webp', { benefit: '在历史故事中感受文化传承，丰富人文视野。' }),
      album('history-five-thousand', '上下五千年', '五千年.webp', { access: 'free', benefit: '认识中华历史中的人物和事件，激发进一步探索的兴趣。' }),
      album('history-crosstalk', '听相声学历史', '相声历史.webp', { benefit: '在轻松的语言表达中接触历史故事。' }),
    ],
  },
  {
    id: 'classics', title: '经典名著', artwork: 'classics',
    albums: [
      album('classics-west', '西游记', '西游记.webp', { benefit: '跟随师徒四人的冒险认识经典人物，感受勇气与坚持。' }),
      album('classics-three-kingdoms', '三国演义', '三国.webp', { benefit: '在经典人物故事中感受智慧与选择，接触传统文学。' }),
      album('classics-red-chamber', '红楼梦', '红楼梦.webp', { benefit: '通过文学人物与生活故事，拓展对经典作品的兴趣。' }),
      album('classics-under-sea', '海底两万里', '海底两万里.webp', { benefit: '在海底冒险中展开科学想象，感受文学探索的魅力。' }),
      album('classics-tom-sawyer', '汤姆·索亚历险记', '汤姆索亚.webp', { access: 'free', benefit: '跟着童年冒险故事感受友谊、勇气和成长。' }),
    ],
  },
  {
    id: 'language', title: '语文益智', artwork: 'language',
    albums: [
      album('language-writing', '米小圈写作小秘笈', '米小圈写作.webp', { benefit: '从有趣的故事中寻找表达灵感，积累写作素材。' }),
      album('language-naonao', '闹闹爆笑大语文', '闹闹语文.webp', { benefit: '让孩子在轻松的语言故事中感受语文的趣味。' }),
      album('language-riddles', '脑筋急转弯', '脑筋急转弯.webp', { access: 'free', benefit: '和孩子一起猜一猜，换个角度思考问题。' }),
      ...ipFriendAlbumsFor('language'),
    ],
  },
  {
    id: 'songs', title: '快乐儿歌', artwork: 'songs',
    albums: [album('songs-english', '英语儿歌', '英语儿歌.webp', { access: 'free', benefit: '跟着儿歌感受英语节奏，在轻松共听中亲近语言。' })],
  },
];
