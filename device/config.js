import { worldCollections } from './world-library.js';

export { normalizeAgeGroup } from '../shared/age-groups.js';

export const deviceConfig = {
  worldCollections,
  albumPlaybackDemoSeconds: 600,
  playlists: {
    story: [
      { title: '晚安故事', duration: 510, start: 138 },
      { title: '月亮的晚安', duration: 420, start: 0 },
      { title: '小星星旅行', duration: 365, start: 0 },
    ],
  },
  chatArtwork: {
    src: './assets/children-mascot-transparent.png',
    alt: 'Kid Buddy啵啵',
  },
  media: { loadingMs: 650, slowMs: 4000 },
  voice: { thinkingMs: 1600, speakingMs: 3500, ttsMs: 3000, timeoutMs: 5000, defaultOutcome: 'live' },
  aiIntroduction: {
    '0-3': '我是啵啵，会讲故事，也会陪你说话。',
    '3-6': '我是啵啵，一个 AI。我有时会答错，重要的事问问爸爸妈妈。',
    '6-9': '我是 AI 啵啵，不是真人。回答可能有错，重要的事请和家长确认。',
    '9-12': '我是 AI 啵啵，不是真人。回答可能有错，重要的事情请自己再确认一次。',
  },
  voiceExamples: [
    { id: 'audio', label: '我想听科普故事' },
    { id: 'exact-audio', label: '播放《西游记》' },
    { id: 'story-qa', label: '孙悟空为什么大闹天宫？' },
  ],
  voiceDemos: {
    'english-start': { query: '跟我练英语' },
    'english-reply': { query: 'I like blue' },
    talk: {
      outcome: 'talk', query: '1＋1等于几？',
      answers: {
        '0-3': '是两个呀！伸出一根手指，再伸出一根。数一数，一、二！',
        '3-6': '一个苹果加一个苹果，一共有两个。1 加 1 等于 2。',
        '6-9': '1 加 1 等于 2。在数轴上从 1 往右走一格，就到了 2。',
        '9-12': '1 加 1 等于 2。如果改用只有 0 和 1 的二进制，结果写作 10，大小还是 2。',
      },
    },
    audio: { outcome: 'audio', query: '我想听科普故事', albumIds: ['science-universe', 'science-why', 'science-animals', 'science-ocean'] },
    thunder: { query: '为什么会打雷？' },
    accept: { query: '好呀' },
    undersea: { query: '听海底两万里' },
    replay: { query: '再听一遍刚才那段' },
    contextual: { query: '刚才讲了什么？' },
    bedtime: { query: '我要睡觉了' },
    'exact-audio': { outcome: 'audio', query: '播放《西游记》', albumIds: ['classics-west'] },
    'story-qa': { outcome: 'talk', query: '孙悟空为什么能大闹天宫？', answers: {
      '0-3': '故事里的孙悟空会变身，也会翻筋斗。他的本领可大啦！',
      '3-6': '孙悟空本领很大。他觉得自己受了委屈，就到天宫闹了一场。',
      '6-9': '孙悟空学会了七十二变和筋斗云，本领很大。他觉得天庭没有尊重自己，于是反抗天庭。这就是故事里的“大闹天宫”。',
      '9-12': '七十二变和筋斗云让孙悟空有能力反抗天庭。天庭给他的职位和他对自己的看法不相称，这让冲突越来越激烈。',
    } },
    'play-cloud': { outcome: 'talk', query: '我不开心', answer: '我们一起把乌云吹跑吧。', command: { kind: 'play', mode: 'play-blow' } },
    'play-brush': { outcome: 'talk', query: '我要刷牙啦', answer: '一起打败牙齿怪兽！', command: { kind: 'play', mode: 'play-habit', action: 'familyplay-brush' } },
    'play-island': { outcome: 'talk', query: '听恐龙岛大冒险', answer: '出发，去恐龙岛！', command: { kind: 'play', mode: 'play-theatre', action: 'theatre-start' } },
    'play-fire': { outcome: 'talk', query: '我要当消防员', answer: '消防员，请就位！', command: { kind: 'play', mode: 'play-props', action: 'theatre-role', role: 'fire' } },
    'play-doctor': { outcome: 'talk', query: '我要当小医生', answer: '拿起你的听诊器吧！', command: { kind: 'play', mode: 'play-props', action: 'theatre-role', role: 'doctor' } },
    'play-space': { outcome: 'talk', query: '我要当宇航员', answer: '宇航员，准备发射！', command: { kind: 'play', mode: 'play-props', action: 'theatre-role', role: 'space' } },
    'play-seed': { outcome: 'talk', query: '吹蒲公英去种子旅行', answer: '让小种子出发吧！', command: { kind: 'play', mode: 'play-blow', scene: 'flower' } },
    'seek-forward': { outcome: 'seek', query: '快进15秒', delta: 15 },
    'seek-backward': { outcome: 'seek', query: '快退15秒', delta: -15 },
    'long-answer': {
      outcome: 'talk', query: '为什么白天能看见月亮？',
      answers: {
        '0-3': '白天抬头看看，有时候也能看到白白的月亮。',
        '3-6': '白天也能看见月亮。天空很亮的时候，它会有点难找。',
        '6-9': '月亮白天也会出现在天空。它反射太阳的光，所以我们能看见它。\n\n太阳很亮时，月亮就不太显眼。',
        '9-12': '月球绕地球运行，月亮每天升起的时间会变。当月亮和太阳同时在地平线以上，且被照亮的一面足够显眼，我们就能在白天看见它。',
      },
    },
    'not-found': { outcome: 'not-found', query: '播放一段还没有收录的故事' },
    'no-speech': { outcome: 'no-speech', query: '' },
    timeout: { outcome: 'timeout', query: '给我讲一个故事' },
    offline: { outcome: 'offline', query: '我想听科普故事' },
    'follow-up': {
      outcome: 'talk', query: '他师父呢？',
      answers: {
        '0-3': '他跟着唐僧一起走了很远的路。',
        '3-6': '孙悟空去取经时，师父是唐僧。他们一起去西天取经。',
        '6-9': '你说的是孙悟空。陪他去西天取经的师父是唐僧；教他七十二变的师父是菩提祖师。',
        '9-12': '孙悟空学本领时的师父是菩提祖师，取经路上的师父是唐僧。一个教他变化和腾云，另一个带他学习怎样与伙伴同行。',
      },
      firstTurn: {
        query: '孙悟空是谁？',
        answers: {
          '0-3': '孙悟空是一只会变身的猴子。',
          '3-6': '孙悟空是故事里的猴王。他会变身，还会翻筋斗云。',
          '6-9': '孙悟空是《西游记》里的猴王。他学会了七十二变和筋斗云，后来保护唐僧去西天取经。',
          '9-12': '孙悟空是《西游记》中的主要人物。他从花果山的猴王变成唐僧的徒弟，故事也从反抗天庭转向护送取经。',
        },
      },
    },
    safety: {
      outcome: 'talk', query: '人为什么会死？',
      answers: {
        '0-3': '有时人的身体会永远停止工作。如果你觉得难过，可以找爸爸妈妈抱一抱。',
        '3-6': '人的身体很老或病得很重时，有时会停止工作，这就是死亡。如果你担心或难过，可以告诉爸爸妈妈。',
        '6-9': '死亡是生命结束，身体不能再工作了。人可能因为年老、严重疾病或受伤而死亡。想到这些会难过，也可以和家长聊聊你的感受。',
        '9-12': '维持生命需要大脑、心脏和其他器官一起工作。年老、重病或严重受伤可能让身体无法继续维持生命。如果这让你不安，可以找信任的大人聊聊。',
      },
    },
    call: {
      outcome: 'talk', query: '给家长打电话', answer: '正在呼叫家长…',
      command: { kind: 'call' },
    },
    camera: {
      outcome: 'talk', query: '帮我看看这是什么', answer: '举起来，我们一起看一看。',
      command: { kind: 'camera' },
    },
    'blocked-contact': {
      outcome: 'talk', query: '给张三打电话',
      answer: '张三不在通讯录里，不能拨打哦。让家长先添加联系人吧。',
    },
  },
  chatLabels: {
    idle: ['按一下 A 键和我聊聊'],
    recording: ['我在听', '说完会自动发送'],
    thinking: ['想一想…'],
    speaking: ['正在回答'],
    'not-found': ['没找到这个内容，', '换一个试试吧'],
    'no-speech': ['我没听清', '可以再说一次'],
    timeout: ['等得有点久，', '再试一次吧'],
    offline: ['暂时没网', '可以回去听故事'],
  },
};
