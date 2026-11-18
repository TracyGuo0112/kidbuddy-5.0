import { worldCollections } from './world-library.js';

export { answerGroup, normalizeAgeGroup } from '../shared/age-groups.js';

export const deviceConfig = {
  title: 'Kid Buddy · 圆屏设备原型',
  screenSize: 60,
  colors: {
    shell: '#ffdc25',
    accent: '#ffdf22',
    screen: '#000000',
  },
  homeEntries: [
    { mode: 'world', label: 'Kid Buddy', artwork: './assets/children-mascot-transparent.png', color: 'gold' },
  ],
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
  voice: { thinkingMs: 1600, speakingMs: 3500, ttsMs: 3000, timeoutMs: 5000, defaultOutcome: 'talk' },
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
    talk: {
      outcome: 'talk', query: '1＋1等于几？',
      answer: '1＋1＝2。一个苹果加上一个苹果，就是两个苹果啦。',
      answers: {
        '3-5': '1＋1＝2。一个苹果加上一个苹果，就是两个苹果啦。',
        '6-9': '1＋1＝2。加上 1，就是再多一个。比如 3 加 1，就变成 4。',
      },
    },
    audio: { outcome: 'audio', query: '我想听科普故事', albumIds: ['science-universe', 'science-why', 'science-animals', 'science-ocean'] },
    'exact-audio': { outcome: 'audio', query: '播放《西游记》', albumIds: ['classics-west'] },
    'story-qa': { outcome: 'talk', query: '孙悟空为什么能大闹天宫？', answers: {
      '3-5': '孙悟空本领很大。他觉得自己受了委屈，就到天宫闹了一场。',
      '6-9': '孙悟空学会了七十二变和筋斗云，本领很大。他觉得天庭没有尊重自己，于是反抗天庭。这就是故事里的“大闹天宫”。',
    } },
    'seek-forward': { outcome: 'seek', query: '快进15秒', delta: 15 },
    'seek-backward': { outcome: 'seek', query: '快退15秒', delta: -15 },
    'long-answer': {
      outcome: 'talk', query: '为什么白天能看见月亮？',
      answer: '月亮白天有时候也会出来哦。只是太阳太亮了，我们不容易看见它。',
      answers: {
        '3-5': '白天也能看见月亮。只是太阳太亮啦，有时不容易发现它。',
        '6-9': '月亮白天也会出现在天空。它反射太阳的光，所以我们能看见它。\n\n太阳很亮时，月亮就不太显眼。',
      },
    },
    'not-found': { outcome: 'not-found', query: '播放一段还没有收录的故事' },
    'no-speech': { outcome: 'no-speech', query: '' },
    timeout: { outcome: 'timeout', query: '给我讲一个故事' },
    offline: { outcome: 'offline', query: '我想听科普故事' },
    'follow-up': {
      outcome: 'talk', query: '他师父呢？',
      answers: {
        '3-5': '孙悟空去取经时，师父是唐僧。他们一起去西天取经。',
        '6-9': '你说的是孙悟空。陪他去西天取经的师父是唐僧；教他七十二变的师父是菩提祖师。',
      },
      firstTurn: {
        query: '孙悟空是谁？',
        answers: {
          '3-5': '孙悟空是故事里的猴王。他会变身，还会翻筋斗云。',
          '6-9': '孙悟空是《西游记》里的猴王。他学会了七十二变和筋斗云，后来保护唐僧去西天取经。',
        },
      },
    },
    safety: {
      outcome: 'talk', query: '人为什么会死？',
      answers: {
        '3-5': '人的身体很老或病得很重时，有时会停止工作，这就是死亡。如果你担心或难过，可以告诉爸爸妈妈。',
        '6-9': '死亡是生命结束，身体不能再工作了。人可能因为年老、严重疾病或受伤而死亡。想到这些会难过，也可以和家长聊聊你的感受。',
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
    idle: ['按住按键和我聊聊'],
    recording: ['正在听你说', '松手发送'],
    thinking: ['想一想…'],
    speaking: ['正在回答'],
    'not-found': ['没找到这个内容，', '换一个试试吧'],
    'no-speech': ['我没听清', '可以再说一次'],
    timeout: ['等得有点久，', '再试一次吧'],
    offline: ['暂时没网', '可以回去听故事'],
  },
};
