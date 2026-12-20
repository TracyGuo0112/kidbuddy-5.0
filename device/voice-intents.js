import { voiceStories } from './voice-stories.js';

const normalize = value => String(value || '').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
const answerTurn = (query, answer, extra = {}) => ({ outcome: 'talk', query, answer, ...extra });
const brief = album => ({ id: album.id, title: album.title, cover: album.cover });
const selectAlbum = (query, album) => ({ outcome: 'audio', query, results: [brief(album)] });
const englishWordBank = [
  ['苹果', 'Apple', 'I like apples!'],
  ['香蕉', 'Banana', 'Yellow banana!'],
  ['小狗', 'Dog', 'Look! A cute dog!'],
  ['狗', 'Dog', 'Look! A cute dog!'],
  ['小猫', 'Cat', 'Meow! A little cat!'],
  ['猫', 'Cat', 'Meow! A little cat!'],
  ['恐龙', 'Dinosaur', 'A big dinosaur!'],
  ['大象', 'Elephant', 'I see an elephant!'],
  ['太阳', 'Sun', 'The sun is bright!'],
  ['月亮', 'Moon', 'Good night, little moon!'],
  ['星星', 'Star', 'Twinkle, little star!'],
  ['彩虹', 'Rainbow', 'I see a rainbow!'],
  ['蓝色', 'Blue', 'I like blue!'],
  ['红色', 'Red', 'A red apple!'],
  ['黄色', 'Yellow', 'A yellow star!'],
  ['绿色', 'Green', 'Green leaves!'],
  ['水', 'Water', 'Drink some water!'],
  ['书', 'Book', 'Let us read a book!'],
  ['汽车', 'Car', 'Beep beep, red car!'],
  ['妈妈', 'Mom', 'I love you, Mom!'],
  ['爸爸', 'Dad', 'I love you, Dad!'],
  ['谢谢', 'Thank you', 'Thank you very much!'],
  ['早上好', 'Good morning', 'Good morning! How are you?'],
  ['晚安', 'Good night', 'Good night! Sweet dreams!'],
];

const ageEnglishTopics = {
  '0-3': [
    ['Apple! Yum, apple!', '苹果是 Apple，跟我拍拍手念 Apple！'],
    ['Dog! Woof woof!', '小狗是 Dog，汪汪汪，一起念 Dog！'],
    ['Star! Little star!', '星星是 Star，亮晶晶的 Star！'],
    ['Blue! Pretty blue!', '蓝色是 Blue，跟我读 Blue！'],
  ],
  '3-6': [
    ['Good morning! How are you?', '早上好！跟我大声读一遍 Good morning！'],
    ['Elephant! I see an elephant!', 'Elephant 是大象，试着跟我念一遍吧！'],
    ['Rainbow! I see a rainbow!', 'Rainbow 是彩虹，你也来读读看！'],
    ['Thank you! You are so kind!', 'Thank you 是谢谢，一起说一次吧！'],
  ],
  '6-9': [
    ['What color do you like? You can say, I like blue!', ''],
    ['What is your favorite animal? Try saying, I like dogs!', ''],
    ['How is the weather today? You can say, It is sunny!', ''],
    ['Do you like space stories or animal stories?', ''],
  ],
  '9-12': [
    ['What was the coolest thing you learned today?', ''],
    ['If you could travel anywhere by magic seed, where would you go?', ''],
    ['Tell me about your favorite story character in English!', ''],
    ['Would you rather explore the deep ocean or outer space? Why?', ''],
  ],
};

export const englishRateForAge = age => ({ '0-3': 0.84, '3-6': 0.88, '6-9': 0.94, '9-12': 1 })[age];

function englishTurn(query, { active = false, index = 0, age = '3-6', lastPhrase = '' } = {}) {
  const tier = ageEnglishTopics[age] ? age : '3-6';
  const bilingual = tier === '0-3' || tier === '3-6';
  const baseRate = englishRateForAge(tier);
  const clean = normalize(query);
  const pack = (phrase, guide, extra = {}) => {
    const fullAnswer = bilingual && guide ? `${phrase} ${guide}` : phrase;
    return answerTurn(query, fullAnswer, {
      englishMode: true,
      englishPhrase: phrase,
      englishGuide: bilingual ? guide : '',
      englishBilingual: bilingual,
      englishRate: extra.slowRepeat ? 0.78 : baseRate,
      englishTopicIndex: extra.keepIndex ? index : (active ? index + 1 : 0),
      ...extra,
    });
  };

  // 1. 慢速重读 / 再读一遍（0.78x 慢速，留在 ABC 模式）
  if (active && /慢一点|慢点|再读一遍|再说一遍|听不清|repeat|slower|again/.test(clean)) {
    const target = lastPhrase || ageEnglishTopics[tier][0][0];
    return pack(target, '没问题，我们放慢速度再跟我读一遍！', { slowRepeat: true, keepIndex: true });
  }

  // 2. 中文查词求助（"XX 怎么说 / 怎么读"，留在 ABC 模式）
  if (/怎么说|怎么读|英文是什么|英语是什么|用英语/.test(clean)) {
    const found = englishWordBank.find(([cn]) => clean.includes(cn));
    if (found) {
      const [cn, en, example] = found;
      const phrase = tier === '0-3' ? `${en}! ${en}!` : `${en}! ${example}`;
      const guide = `${cn}用英语说就是 ${en}，跟我一起读一遍！`;
      return pack(phrase, guide, { keepIndex: true });
    }
    return pack('Apple! Dog! Star! Pick any word you like!', '你可以问我“苹果怎么说”或“恐龙怎么说”，我立刻教你读！', { keepIndex: true });
  }

  // 3. 害羞/不会读的正向鼓励（零低分、零红叉）
  if (/不会读|好难|太难了|不敢说|忘了|dontknow|toohard/.test(clean)) {
    const phrase = bilingual ? "It's okay! Just say, Hi!" : "No worries at all! You're doing great. Let's try an easy one: I like stories!";
    const guide = '没关系呀，你已经很棒了！跟着波波轻轻念一个词 Hi 就行！';
    return pack(phrase, guide, { slowRepeat: true, keepIndex: true });
  }

  // 4. 首次切入欢迎语（分龄）
  const word = query.match(/\b(red|blue|yellow|green|apple|dog|cat|dino|dinosaur|star|sun|moon|rainbow)\b/i)?.[1];
  if (!active && !/\b(hello|hi|good morning)\b/i.test(query) && !word) {
    if (tier === '0-3') return pack('Hi! Apple! Apple!', '嗨！我们来磨耳朵学英语，苹果是 Apple！');
    if (tier === '3-6') return pack("Hi! Let's practice English! Good morning!", '早上好！跟我一起读 Good morning！');
    if (tier === '6-9') return pack("Hi! Let's speak English together! What color do you like?", '');
    return pack("Hey! Let's chat in English! What's something fun that happened today?", '');
  }

  // 5. 对话回应与分龄推进
  if (/\b(hello|hi|good morning)\b/i.test(query)) {
    if (tier === '0-3') return pack('Good morning! Yay! Now say, Dog!', '说得真响亮！接着跟我念小狗 Dog！');
    if (tier === '3-6') return pack('Great job! What color do you like? Say, I like blue!', '念得太棒啦！喜欢蓝色可以说 I like blue！');
    if (tier === '6-9') return pack('Great job! What color do you like? You can say, I like blue!', '');
    return pack('Awesome greeting! What are you curious about today?', '');
  }
  if (word) {
    const lower = word.toLowerCase();
    if (tier === '0-3') return pack(`Yay! ${word}! Now say, Star!`, `真棒，你念出了 ${word}！再来念星星 Star！`);
    if (tier === '3-6') return pack(`Great job! You said ${lower}! Now try, I love stories!`, '发音真清楚！接着试试“我爱听故事” I love stories！');
    if (tier === '6-9') return pack(`Nice! You said ${lower}! Can you make a sentence, like "I like ${lower}"?`, '');
    return pack(`Great choice! You can also say, "My favorite thing is ${lower} because it's cool!" Want to try?`, '');
  }
  const topics = ageEnglishTopics[tier];
  const [phrase, guide] = topics[index % topics.length];
  return pack(phrase, guide);
}

export function storyContext(snapshot) {
  if (!snapshot?.player) return;
  const album = snapshot.mode === 'album' ? snapshot.playingAlbum : snapshot.voiceAlbum;
  const tracks = snapshot.mode === 'album' ? snapshot.albumTracks : snapshot.voiceTracks;
  const track = tracks?.[snapshot.player.index];
  if (!track || !album) return;
  const cues = voiceStories[track.id]?.cues || [];
  const elapsed = snapshot.currentMs != null ? snapshot.currentMs / 1000 : snapshot.player.elapsed;
  const heard = cues.filter(cue => cue.start <= elapsed);
  return { track, album: brief(album), elapsed, heard, cue: heard.at(-1), upcoming: cues.slice(heard.length) };
}

export function resolveVoiceWords(query, { albums, demos, age, pending, context, allowedAlbum = () => true, turns = [], englishMode = false, englishTopicIndex = 0, lastEnglishPhrase = '' }) {
  const words = normalize(query);
  if (!words) return { outcome: 'no-speech' };
  const reading = query.match(/^朗读[：:]\s*(.+)$/u)?.[1]?.trim();
  if (reading) return answerTurn(query, reading, { verbatim: true });
  if (englishMode && /说中文|换回中文|切回中文|退出英语|中文聊|不练了|switchtochinese|speakchinese/.test(words)) {
    return answerTurn(query, '好呀，我们切回中文聊天啦！', { englishMode: false, englishTopicIndex: 0 });
  }
  const matchCue = cues => (cues || []).flatMap(cue => [cue.title, ...(cue.keywords || [])]
    .filter(keyword => words.includes(normalize(keyword)))
    .map(keyword => ({ cue, length: keyword.length }))).sort((a, b) => b.length - a.length || b.cue.start - a.cue.start)[0]?.cue;
  const mentioned = matchCue(context?.heard);
  const upcomingMentioned = !mentioned ? matchCue(context?.upcoming) : null;
  const namedAlbum = albums.find(album => words.includes(normalize(album.title)));
  const playDemo = [
    [/蒲公英|种子旅行|吹气魔法/, 'play-seed'],
  ].find(([pattern]) => pattern.test(words))?.[1];
  if (playDemo) {
    const demo = demos[playDemo];
    return answerTurn(query, demo.answer, { demoId: playDemo, command: demo.command });
  }
  if (/调音瓶|声音豆/.test(words)) return answerTurn(query, '来合成一颗声音豆吧！', { command: { kind: 'play', mode: 'sound-bean' } });
  if (/看看这是什么|帮我看看|拍照识图|这是什么东西/.test(words)) return answerTurn(query, '一起看看吧！', { command: { kind: 'camera' } });
  if (/^(?:波波)?我(?:有点|有一点|真的|很|好)?(?:生气|不开心)(?:了|啦|呢)?$/.test(words)) {
    return answerTurn(query, '我们一起吹口气，送颗小种子去找好朋友开心一下吧！', { command: { kind: 'play', mode: 'play-blow', scene: 'flower' } });
  }
  if (/晚安|要睡觉|该睡了/.test(words)) return answerTurn(query, '好，我们一起听睡前故事。', { command: { kind: 'bedtime' } });
  const explicitEnglish = /练英语|学英语|说英语|教我读单词|英语陪练|english/i.test(query);
  const pureEnglishUtterance = !/[\u3400-\u9fff]/.test(query) && /[a-z]{2,}/i.test(query) && !/^(vip|ip|ai|ok|app|sos|4g|wifi)$/i.test(words);
  if (englishMode || explicitEnglish || pureEnglishUtterance) {
    return englishTurn(query, { active: englishMode, index: englishTopicIndex, age, lastPhrase: lastEnglishPhrase });
  }
  if (/^(好(的|呀|啊|吧|哦|哇)?|嗯(嗯)?|想听|听吧|要听|可以|行|播放吧|接着听|继续听)(呀|吧|啦|啊)?$/.test(words)) {
    const album = pending && albums.find(item => item.id === pending);
    if (album) return selectAlbum(query, album);
    if (context) return answerTurn(query, '好，咱们接着听。', { command: { kind: 'resume' } });
  }
  if (pending && /不想听|不要|换一个|不听/.test(words)) return answerTurn(query, '好呀，你想聊什么？');
  if (context && /重听|再听.{0,3}(遍|次)|刚才那段|倒回.{0,3}听/.test(words)) {
    if (!mentioned && matchCue(context.upcoming)) return answerTurn(query, '这段还没听到呢。咱们接着听好不好？', { demoId: 'story-qa', album: context.album });
    const cue = mentioned || context.cue;
    if (!cue) {
      return answerTurn(query, '好呀，我帮你倒回 15 秒再听一遍！', { album: context.album, command: { kind: 'seek', delta: -15 } });
    }
    return answerTurn(query, '我找到啦，这就倒回去听！', { clip: cue, album: context.album, duration: context.track.duration, command: { kind: 'replay', start: cue.start } });
  }
  if (!context && /刚才|刚刚|再听一遍/.test(words)) return answerTurn(query, '先选一个故事开始听，再问我刚才的片段吧。');
  if (namedAlbum && (/(播放|听听|点播|我要听|我想听|听)/.test(words) || words === normalize(namedAlbum.title))) return selectAlbum(query, namedAlbum);
  const questionAboutStory = !!mentioned || !!upcomingMentioned || /刚才|刚刚|讲了什么|发生了什么|这个故事|这一段|后面|后来|结局/.test(words)
    || (/为什么|怎么|是谁/.test(words) && [context?.cue?.title, context?.cue?.answer, upcomingMentioned?.title, upcomingMentioned?.answer].some(material =>
      material && Array.from(words.slice(0, -1), (_, i) => words.slice(i, i + 2)).some(pair => !['为什么', '什么', '怎么', '为什', '的是'].includes(pair) && material.includes(pair))));
  if (context && questionAboutStory) {
    const cue = mentioned || upcomingMentioned || context.cue;
    const details = { demoId: 'story-qa', album: context.album, clip: mentioned || context.cue };
    if (cue) {
      const next = upcomingMentioned ? '咱们接着听就能听到这段啦！' : '咱们接着听好不好？';
      return answerTurn(query, cue.answer + ' ' + next, details);
    }
    const mins = Math.floor(context.elapsed / 60);
    const secs = Math.floor(context.elapsed % 60);
    const timeCopy = mins > 0 ? `${mins} 分 ${secs} 秒` : `${secs} 秒`;
    const intro = `咱们正在听《${context.album.title}》`;
    const tip = '想重听刚才那句，可以按 A 键说“快退十五秒”。';
    const answer = `${intro}的「${context.track.title}」，已经听到 ${timeCopy} 啦！${tip}`;
    // Reuse the same album, episode and clock recordings at every playback position.
    const parts = [intro, `第${context.track.number}集，已经听到`, mins ? `${mins} 分` : '', `${secs} 秒啦！`, tip];
    return answerTurn(query, answer, { ...details, segments: parts.map(text => ({ text })) });
  }
  if (/雷|闪电/.test(words)) {
    const related = !context && albums.find(album => album.id === 'science-why' && allowedAlbum(album.id));
    return answerTurn(query, '闪电把空气一下子加热了。空气迅速膨胀、振动，就发出了轰隆隆的雷声。' + (related ? '要听听《十万个为什么》里的雷声故事吗？' : ''), { recommendation: related && brief(related), ...(context ? { album: context.album } : {}) });
  }
  const sample = Object.entries(demos).find(([, demo]) => demo.outcome && normalize(demo.query) === words);
  let key = sample?.[0];
  if (!key && /快进|快退|倒退/.test(words)) key = /快进/.test(words) ? 'seek-forward' : 'seek-backward';
  if (!key && /科普/.test(words)) key = 'audio';
  if (!key && /他师父|他的师父/.test(words)) key = 'follow-up';
  if (key) {
    const demo = demos[key];
    if (demo.outcome === 'seek') return answerTurn(query, context ? '好，现在帮你调整进度。' : '先选一个故事开始听吧。', context ? { command: { kind: 'seek', delta: demo.delta } } : {});
    const reply = key === 'follow-up' && !turns.some(turn => /孙悟空/.test(turn.q + turn.a)) ? demo.firstTurn : demo;
    return { outcome: demo.outcome, query, demoId: key, answer: reply.answers?.[age] || reply.answer, command: demo.command,
      results: (demo.albumIds || []).map(id => albums.find(album => album.id === id)).filter(Boolean).map(brief) };
  }
  if (/播放|想听|我要听/.test(words)) {
    const title = words.replace(/^(请|波波|我想|我要|帮我|给我|播放|听听|听)+/, '');
    const matches = title && albums.filter(album => normalize(album.title).includes(title));
    return matches?.length ? { outcome: 'audio', query, results: matches.map(brief) } : { outcome: 'not-found', query };
  }
  return answerTurn(query, '这个问题我还不会。你可以问我“为什么会打雷”，也可以告诉我想听哪本书。');
}
