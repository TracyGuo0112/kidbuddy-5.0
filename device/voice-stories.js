import { extraVoiceStories } from './voice-stories-extra.js';

// The cue times refer to the bundled original demo narrations.
export const voiceStories = {
  ...extraVoiceStories,
  "classics-west-episode-01": {
    "quiz": {
      "question": "石猴在哪里为伙伴们找到了新家？",
      "options": [
        "瀑布后面的山洞",
        "天上的宫殿"
      ],
      "answerIndex": 0,
      "praise": "石猴跳过瀑布，发现了水帘洞。",
      "hint": "想想石猴纵身跳进了哪里。"
    },
    "src": "./assets/voice-stories/classics-west.m4a",
    "duration": 27,
    "cues": [
      {
        "title": "花果山",
        "start": 0.0,
        "end": 9.75,
        "answer": "石猴敢先跳进瀑布，替大家找到了新家。",
        "keywords": [
          "石猴",
          "水帘洞",
          "瀑布"
        ],
        "narration": "花果山的清晨，猴儿们挤在水帘洞前。一只石猴纵身穿过瀑布，发现里面原来是一座宽敞的山洞。"
      },
      {
        "title": "学本领",
        "start": 9.75,
        "end": 18.53,
        "answer": "悟空拜师学了变化和筋斗云，所以能飞得很远。",
        "keywords": [
          "师父",
          "筋斗云",
          "拜师"
        ],
        "narration": "石猴远渡大海，拜师学艺。他跟师父学习变化，也练会了一个筋斗飞过好远好远的本领。"
      },
      {
        "title": "大闹天宫",
        "start": 18.53,
        "end": 26.97,
        "answer": "悟空觉得天庭轻看了他。他既委屈又生气，而他学过的变化和筋斗云给了他反抗的本领。",
        "keywords": [
          "天庭",
          "受委屈",
          "反抗"
        ],
        "narration": "孙悟空到了天上，以为能一展本领。他发现自己受到轻慢，心里委屈，又很生气。"
      }
    ]
  },
  "classics-under-sea-episode-01": {
    "quiz": {
      "question": "海里的那只「眼睛」是什么？",
      "options": [
        "发光的贝壳",
        "潜艇的玻璃窗"
      ],
      "answerIndex": 1,
      "praise": "对啦，透过玻璃窗就能观察海底。",
      "hint": "想想潜艇里的人怎样看见海底。"
    },
    "src": "./assets/voice-stories/classics-under-sea.m4a",
    "duration": 22,
    "cues": [
      {
        "title": "潜艇",
        "start": 0.0,
        "end": 7.82,
        "answer": "那只明亮的眼睛是潜艇的玻璃窗，水里的人可以从里面向外看。",
        "keywords": [
          "玻璃窗",
          "潜水艇"
        ],
        "narration": "海面起了风，船边浮出一艘奇怪的潜艇。厚厚的玻璃窗，像一只明亮的眼睛。"
      },
      {
        "title": "海底森林",
        "start": 7.82,
        "end": 14.42,
        "answer": "海草随着水流摆动，小鱼在海草间藏身。",
        "keywords": [
          "海草",
          "小鱼"
        ],
        "narration": "潜艇悄悄下沉。窗外的海草轻轻摆动，小鱼穿过海底的森林。"
      },
      {
        "title": "深海",
        "start": 14.42,
        "end": 21.35,
        "answer": "深处的阳光少，船灯照亮了窗外。",
        "keywords": [
          "船灯",
          "深处"
        ],
        "narration": "越往深处，阳光越少。船上的灯亮了，海里的小生命又出现在眼前。"
      }
    ]
  },
  "science-why-episode-01": {
    "quiz": {
      "question": "为什么先看见闪电，后听见雷声？",
      "options": [
        "光比声音跑得快",
        "声音忘记出发了"
      ],
      "answerIndex": 0,
      "praise": "答对啦！光比声音跑得快，奖励你 5 点能量！",
      "hint": "再想想，光和声音谁跑得更快呀？"
    },
    "src": "./assets/voice-stories/science-why.m4a",
    "duration": 30,
    "cues": [
      {
        "title": "闪电",
        "start": 0.0,
        "end": 9.2,
        "answer": "云里的水滴和冰晶碰撞，帮助电荷聚集。放电时，我们就看见了闪电。",
        "keywords": [
          "电荷",
          "水滴",
          "冰晶"
        ],
        "narration": "夏天的云层里，水滴和冰晶碰来碰去，积起电荷。天空忽然划过一道亮光，那就是闪电。"
      },
      {
        "title": "打雷",
        "start": 9.2,
        "end": 19.66,
        "answer": "闪电把附近的空气一下子加热，空气迅速膨胀、振动，所以我们听到轰隆隆的雷声。",
        "keywords": [
          "雷声",
          "膨胀",
          "轰隆"
        ],
        "narration": "闪电把周围的空气一下子加热。空气迅速膨胀，让周围的空气振动起来。传到耳朵里的轰隆声，就是雷声。"
      },
      {
        "title": "先闪后响",
        "start": 19.66,
        "end": 29.26,
        "answer": "光比声音传得快，所以你会先看见闪电，后听到雷声。",
        "keywords": [
          "先看到",
          "先看见",
          "光比声音",
          "先听见"
        ],
        "narration": "光跑得比声音快。于是，同一道闪电和雷声出发时，我们常常先看见光，过一会儿才听见声音。"
      }
    ]
  },
  "science-animals-episode-01": {
    "quiz": {
      "question": "长颈鹿怎样吃到树梢的嫩叶？",
      "options": [
        "跳到树枝上",
        "伸出长脖子"
      ],
      "answerIndex": 1,
      "praise": "答对啦，长脖子帮它够到了高处的叶子。",
      "hint": "想想长颈鹿身体哪个地方特别长。"
    },
    "src": "./assets/voice-stories/science-animals.m4a",
    "duration": 19,
    "cues": [
      {
        "title": "草原",
        "start": 0.0,
        "end": 8.2,
        "answer": "长脖子让长颈鹿够得着高处的树叶。",
        "keywords": [
          "嫩叶",
          "树梢"
        ],
        "narration": "清晨的草原上，一头长颈鹿站在树旁。它抬起长脖子，轻轻卷走树梢上的嫩叶。"
      },
      {
        "title": "长颈鹿睡觉",
        "start": 8.2,
        "end": 18.05,
        "answer": "长颈鹿能站着打盹，也会卧下休息。弯过长脖子，它就能短短地睡一会儿。",
        "keywords": [
          "打盹",
          "弯过脖子",
          "怎么睡",
          "睡觉"
        ],
        "narration": "到了休息的时候，长颈鹿可以站着打盹。它也会把腿折起来，卧在地上，弯过长脖子短短地睡一会儿。"
      }
    ]
  },
  "stories-sleeping-beauty-episode-01": {
    "src": "./assets/voice-stories/stories-sleeping-beauty.m4a",
    "duration": 18,
    "cues": [
      {
        "title": "城堡",
        "start": 0.0,
        "end": 8.82,
        "answer": "太阳穿过方形的窗子，在地上留下了亮亮的光斑。",
        "keywords": [
          "森林",
          "光斑"
        ],
        "narration": "从前，森林里藏着一座城堡。清晨，太阳透过高窗，在地板上画出一个金色的方块。"
      },
      {
        "title": "纺车",
        "start": 8.82,
        "end": 17.49,
        "answer": "公主听见了纺车的声音，想看看房间里有什么。",
        "keywords": [
          "小门",
          "纺车"
        ],
        "narration": "楼梯尽头，有一扇小门。公主推开门，听见一架纺车轻轻地响，她好奇地走了过去。"
      }
    ]
  }
};
