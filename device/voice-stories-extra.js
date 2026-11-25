import { worldCollections } from './world-library.js';

// Cue boundaries come from the sample offsets of the local demo narrations.
export const extraVoiceStories = {
  "stories-nezha-episode-01": {
    "quiz": {
      "question": "哪吒最后在哪里找到了小铃铛？",
      "options": [
        "竹篮底下",
        "屋顶上"
      ],
      "answerIndex": 0,
      "praise": "叮！哪吒循着声音在竹篮底下找到了铃铛。",
      "hint": "小铃铛最后在哪儿叮了一声？"
    },
    "src": "./assets/voice-stories/stories-nezha.m4a",
    "duration": 38,
    "cues": [
      {
        "title": "失踪的风铃",
        "keywords": [
          "风铃",
          "屋檐",
          "叮叮当当"
        ],
        "start": 0.0,
        "end": 13.423,
        "narration": "晚风一吹，陈塘关的屋檐总会叮叮当当地响。今天，屋檐下却静悄悄的。哪吒抬头一看，挂风铃的红绳还在，小铃铛却不见了。",
        "answer": "屋檐上只剩红绳，小铃铛不见了，所以风吹来也没有响声。"
      },
      {
        "title": "沙上的印子",
        "keywords": [
          "沙地",
          "鸟爪",
          "印子"
        ],
        "start": 13.423,
        "end": 25.371,
        "narration": "他蹲下身，发现沙地上有一串细细的印子。每个印子都像一根分成三岔的小树枝。原来是一只喜鹊，刚才在这里蹦过。",
        "answer": "沙上的印子有三根细细的脚趾，那是喜鹊跳过留下的鸟爪印。"
      },
      {
        "title": "竹篮里的铃声",
        "keywords": [
          "竹篮",
          "喜鹊",
          "铃铛"
        ],
        "start": 25.371,
        "end": 37.182,
        "narration": "哪吒没有追赶喜鹊。他静静听了片刻，竹篮里传来了叮的一声。铃铛滚到篮底了！他把铃铛系回屋檐，风又唱起了歌。",
        "answer": "小铃铛滚到了竹篮底下，哪吒是循着叮的一声找到它的。"
      }
    ]
  },
  "science-ocean-episode-01": {
    "quiz": {
      "question": "为什么有的浪花看起来是白色的？",
      "options": [
        "里面藏着白沙",
        "许多小气泡聚在一起"
      ],
      "answerIndex": 1,
      "praise": "对啦，海浪卷进空气，形成许多小气泡。",
      "hint": "想想海浪翻动时把什么卷进了水里。"
    },
    "src": "./assets/voice-stories/science-ocean.m4a",
    "duration": 42,
    "cues": [
      {
        "title": "白色浪花",
        "keywords": [
          "海浪",
          "浪花",
          "泡沫"
        ],
        "start": 0.0,
        "end": 13.773,
        "narration": "清早，小芽和爸爸站在沙滩上。远处的一道海浪涌上岸，蓝色的浪头变成了白色。浪花一翻，把空气卷进了水里，变出许多小泡泡。",
        "answer": "海浪翻动时把空气卷进水里，许多小泡泡聚在一起，就有了白色的浪花。"
      },
      {
        "title": "沙里的小门",
        "keywords": [
          "螃蟹",
          "沙洞",
          "躲藏"
        ],
        "start": 13.773,
        "end": 27.542,
        "narration": "沙地上有个小洞，洞口推着几粒湿沙。一只小螃蟹刚露出眼睛，看见脚步靠近，就缩回洞里。小芽也停下脚，在远一点的地方看。",
        "answer": "小螃蟹躲回了沙洞。小芽停在远处，给它留出安心活动的地方。"
      },
      {
        "title": "退潮的水洼",
        "keywords": [
          "退潮",
          "水洼",
          "观察"
        ],
        "start": 27.542,
        "end": 41.444,
        "narration": "海水慢慢退下去，露出一小片岩石。低一点的石坑还盛着水，像一面小镜子。小芽站在爸爸身旁，用眼睛给小水洼拍了一张照片。",
        "answer": "退潮时，高处的岩石露了出来，低处的石坑留住海水，便成了小水洼。"
      }
    ]
  },
  "science-universe-episode-01": {
    "src": "./assets/voice-stories/science-universe.m4a",
    "duration": 43,
    "cues": [
      {
        "title": "窗边的月亮",
        "keywords": [
          "月亮",
          "月光",
          "太阳光"
        ],
        "start": 0.0,
        "end": 13.47,
        "narration": "临睡前，阿禾望着窗边的月亮。她问，月亮自己会发光吗？爸爸轻声说，太阳光照到月亮表面，其中一部分又反射到我们的眼睛里。",
        "answer": "我们看见的月光，是月亮表面反射过来的太阳光。"
      },
      {
        "title": "纸球的亮边",
        "keywords": [
          "纸球",
          "手电筒",
          "亮面"
        ],
        "start": 13.47,
        "end": 27.748,
        "narration": "爸爸拿来一个纸球，在旁边打开手电筒。阿禾绕着纸球慢慢地走。朝灯的一半总是亮的，可她有时候看见大半个亮面，有时候只看见一道亮边。",
        "answer": "手电筒只照亮了纸球的一半。阿禾换了位置，看见的亮面大小也就变了。"
      },
      {
        "title": "月亮日记",
        "keywords": [
          "月亮日记",
          "记录",
          "晚安"
        ],
        "start": 27.748,
        "end": 42.685,
        "narration": "阿禾在纸上画下今晚弯弯的月亮，又写上今天的日期。她打了个哈欠，把画收进床头的小本子，说，晚安，等下回天气晴朗，我再来看看你。",
        "answer": "阿禾把月亮的形状和日期记在同一本日记里，方便以后比较它的变化。"
      }
    ]
  },
  "science-magic-school-bus-episode-01": {
    "src": "./assets/voice-stories/science-magic-school-bus.m4a",
    "duration": 42,
    "cues": [
      {
        "title": "车库的访客",
        "keywords": [
          "车库",
          "消防车",
          "车轮"
        ],
        "start": 0.0,
        "end": 13.317,
        "narration": "校车开到了消防站。孩子们站在老师身边，远远望见一辆停好的红色消防车。车侧的小格子一扇接一扇，像装着秘密的大书包。",
        "answer": "孩子们来到消防站，看见停好的消防车。车侧的小格子是收纳器材的地方。"
      },
      {
        "title": "卷好的水带",
        "keywords": [
          "水带",
          "收纳",
          "圆盘"
        ],
        "start": 13.317,
        "end": 28.028,
        "narration": "消防员打开一个格子，里面躺着几个扁扁的圆盘。它们是整齐卷好的水带。卷起来既省地方，也方便找到。孩子们点点头，原来收纳也有学问。",
        "answer": "圆盘是卷好的水带。卷起来能节省车上的空间，消防员也容易找到。"
      },
      {
        "title": "有礼貌的让路",
        "keywords": [
          "警报声",
          "让路",
          "人行道"
        ],
        "start": 28.028,
        "end": 41.308,
        "narration": "回程路上，大家听见远处传来消防车的警报声。校车司机按交通规则让出通道。孩子们安静坐好，望着车窗外宽宽的人行道。",
        "answer": "警报声提醒路上的人有紧急任务。校车司机按交通规则给消防车让路。"
      }
    ]
  },
  "poetry-tang-poems-episode-01": {
    "src": "./assets/voice-stories/poetry-tang-poems.m4a",
    "duration": 41,
    "cues": [
      {
        "title": "地上的月光",
        "keywords": [
          "月光",
          "霜",
          "静夜思"
        ],
        "start": 0.0,
        "end": 14.075,
        "narration": "宁静的夜晚，一束月光从窗边滑到地上。它白白的，像盖了一层薄霜。很久以前，诗人李白也写下过这样的感受，那首诗就叫静夜思。",
        "answer": "李白把白白的床前月光联想成地上的霜，描绘了安静的夜色。"
      },
      {
        "title": "抬头望月",
        "keywords": [
          "抬头",
          "明月",
          "故乡"
        ],
        "start": 14.075,
        "end": 26.202,
        "narration": "阿洛抬头望向窗外。圆圆的月亮正挂在屋顶上。他忽然想起，住在远方的外婆，也能在晴朗的夜里抬头看看这轮月亮。",
        "answer": "阿洛看见窗外的明月，想起远方的外婆，体会到了想念家人的心情。"
      },
      {
        "title": "折一张卡",
        "keywords": [
          "卡片",
          "外婆",
          "想念"
        ],
        "start": 26.202,
        "end": 40.334,
        "narration": "第二天，阿洛折了一张蓝色的卡片，在里面画了一扇窗和一轮月亮。他请妈妈帮忙写上，外婆，我想你啦。昨夜的想念就这样装进了信封。",
        "answer": "阿洛用月亮卡片给外婆送去想念，还请妈妈帮他把想说的话写下来。"
      }
    ]
  },
  "classics-tom-sawyer-episode-01": {
    "src": "./assets/voice-stories/classics-tom-sawyer.m4a",
    "duration": 44,
    "cues": [
      {
        "title": "两只小纸船",
        "keywords": [
          "纸船",
          "雨水",
          "水槽"
        ],
        "start": 0.0,
        "end": 13.476,
        "narration": "阵雨过后，汤姆把两张旧纸折成小船。院子里有一道浅浅的雨水槽，水慢慢地流着。他和伙伴蹲在旁边，把纸船轻轻放在水面。",
        "answer": "汤姆和伙伴把两只纸船放进院子里浅浅的雨水槽，观察它们漂动。"
      },
      {
        "title": "船边的青蛙",
        "keywords": [
          "青蛙",
          "蛙鸣",
          "气囊",
          "呱呱"
        ],
        "start": 13.476,
        "end": 28.774,
        "narration": "纸船经过一丛湿草。呱，呱！汤姆停下手，发现一只青蛙正蹲在石头上。它喉咙边的小气囊一鼓一瘪，把叫声送得更远。两个伙伴安静地听了一会儿。",
        "answer": "汤姆听见的呱呱声来自石头上的青蛙。它鼓起小气囊，叫声能传得更远。"
      },
      {
        "title": "同一个终点",
        "keywords": [
          "终点",
          "木片",
          "记录"
        ],
        "start": 28.774,
        "end": 43.006,
        "narration": "伙伴把一块木片摆在水槽旁，做两只船共同的终点。汤姆用树枝在泥上画下航线。今天的冒险只有几步远，却藏着值得记下的小发现。",
        "answer": "木片是两只船共同的终点，汤姆画下航线，记住了这次小小的发现。"
      }
    ]
  },
  "classics-red-chamber-episode-01": {
    "src": "./assets/voice-stories/classics-red-chamber.m4a",
    "duration": 41,
    "cues": [
      {
        "title": "园里的落花",
        "keywords": [
          "园子",
          "花瓣",
          "小径"
        ],
        "start": 0.0,
        "end": 13.729,
        "narration": "春天的园子里下过一阵小雨。小径上落了几片粉红的花瓣。黛玉经过时放慢了脚步，她想看看，这些花瓣究竟是从哪棵树上飘下来的。",
        "answer": "黛玉看见小径上的花瓣，想找出花瓣从哪棵树上落下来。"
      },
      {
        "title": "树枝的颜色",
        "keywords": [
          "桃树",
          "花苞",
          "树枝"
        ],
        "start": 13.729,
        "end": 27.302,
        "narration": "她走到一棵桃树下面，抬头看见枝上还留着几朵粉红的小花。花苞颜色深一些，打开的花瓣却淡一些。她把这两种颜色都记在心里。",
        "answer": "桃树上有深粉色的花苞和颜色较淡的花瓣，黛玉把两种颜色都记住了。"
      },
      {
        "title": "纸上的春天",
        "keywords": [
          "画纸",
          "两朵花",
          "春天"
        ],
        "start": 27.302,
        "end": 40.698,
        "narration": "傍晚，她取出一张素纸，在纸上添了两朵小花，一朵正要开放，一朵已经迎着风笑了。窗外还在滴水，纸上的春天却能留很久。",
        "answer": "她在纸上画了一朵花苞和一朵盛开的花，让园子里的春天留在画中。"
      }
    ]
  },
  "growth-li-school-episode-01": {
    "src": "./assets/voice-stories/growth-li-school.m4a",
    "duration": 44,
    "cues": [
      {
        "title": "缺少的绿色",
        "keywords": [
          "蜡笔",
          "草地",
          "绿色"
        ],
        "start": 0.0,
        "end": 14.307,
        "narration": "今天的美术课上，小竹画了一棵树，还想添一片绿草地。她翻开蜡笔盒，看见绿色那一格空着。邻座的小宇有一支绿蜡笔，正在给叶子上色。",
        "answer": "小竹想画一片草地，却发现自己的绿色蜡笔没有带来。"
      },
      {
        "title": "轮流用蜡笔",
        "keywords": [
          "轮流",
          "商量",
          "等待"
        ],
        "start": 14.307,
        "end": 28.112,
        "narration": "小竹把手放在自己的画纸旁，轻声问，等你涂好叶子，我可以借一下吗？小宇点了点头。等蜡笔的时候，小竹先画了天空里的两朵白云。",
        "answer": "小竹先问小宇能不能借，等他用完才拿蜡笔，还利用等待的时间画了白云。"
      },
      {
        "title": "把蜡笔送回",
        "keywords": [
          "归还",
          "谢谢",
          "文具盒"
        ],
        "start": 28.112,
        "end": 43.245,
        "narration": "草地涂好了，小竹把蜡笔递回小宇手里，说，谢谢你，草地终于有颜色啦。小宇收好蜡笔，把两张画并排放在桌上，好像一座共同的小花园。",
        "answer": "小竹用完马上把蜡笔还给小宇，并向他道谢。"
      }
    ]
  },
  "growth-finance-episode-01": {
    "src": "./assets/voice-stories/growth-finance.m4a",
    "duration": 41,
    "cues": [
      {
        "title": "口袋里的零钱",
        "keywords": [
          "零钱",
          "硬币",
          "五元"
        ],
        "start": 0.0,
        "end": 13.708,
        "narration": "周六，小雨和妈妈来到小集市。她的布口袋里有五枚一元硬币。数完一遍，她又把硬币排成一行，从左到右点一遍，果然一共是五元。",
        "answer": "每枚硬币是一元，五枚一元硬币加起来正好是五元。"
      },
      {
        "title": "风车和橘子",
        "keywords": [
          "风车",
          "橘子",
          "选择"
        ],
        "start": 13.708,
        "end": 27.257,
        "narration": "摊子上有四元一只的小风车，还有两元一个的橘子。小雨两个都喜欢，可是一起买需要六元。她看看手里的五元，决定今天先选橘子。",
        "answer": "风车四元，橘子两元，一起买要六元，比小雨带来的五元多一元。"
      },
      {
        "title": "给下次留一点",
        "keywords": [
          "存钱",
          "三元",
          "计划"
        ],
        "start": 27.257,
        "end": 40.842,
        "narration": "小雨付了两枚硬币，把剩下的三枚收进小罐子。她在罐子上画了个风车。等将来再存到一元，小风车就能在她手里迎着风转圈啦。",
        "answer": "买了两元的橘子，小雨还剩三元。再存一元就够买四元的风车。"
      }
    ]
  },
  "language-riddles-episode-01": {
    "src": "./assets/voice-stories/language-riddles.m4a",
    "duration": 43,
    "cues": [
      {
        "title": "谁跟着我",
        "keywords": [
          "影子",
          "路灯",
          "谜语"
        ],
        "start": 0.0,
        "end": 13.852,
        "narration": "小满出了一道谜语。放学回家，它紧跟着我。我摆摆手，它也摆摆手，可是我从来听不见它的脚步声。猜一猜，晴天里这个朋友是谁呢？",
        "answer": "紧跟着小满、会模仿动作而且没有脚步声的朋友，就是影子。"
      },
      {
        "title": "墙上的小兔",
        "keywords": [
          "小兔",
          "手影",
          "墙面"
        ],
        "start": 13.852,
        "end": 28.563,
        "narration": "看，桌上有一盏小灯。小满把手放在灯和白墙中间，竖起两根手指。墙上立刻出现了一只长耳朵的小兔子。光被手挡住的地方，就显得暗一些。",
        "answer": "小满用手挡住灯光，竖起的两根手指在墙上留下了像兔耳朵一样的手影。"
      },
      {
        "title": "谜底变了",
        "keywords": [
          "手心",
          "张开",
          "形状"
        ],
        "start": 28.563,
        "end": 42.136,
        "narration": "小满把手指慢慢张开，刚才的小兔子，忽然变成一朵五瓣花。原来手的姿势换了，墙上的轮廓也跟着换了。下一道谜语，你想出题吗？",
        "answer": "手指的姿势变了，挡住光的形状也跟着变，墙上的影子就换了轮廓。"
      }
    ]
  }
};

export const extraVoicePrompts = Object.fromEntries(
  worldCollections.flatMap(collection => collection.albums).flatMap(album => {
    const story = extraVoiceStories[album.episodes[0].id];
    if (!story) return [];
    return [
      [`为你找到《${album.title}》，现在播放。`, `${album.id}-announce`],
      ...story.cues.map((cue, index) => [cue.answer + '咱们接着听好不好？', `${album.id}-answer-${index}`]),
    ];
  })
);
