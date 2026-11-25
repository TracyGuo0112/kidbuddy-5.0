import { voiceStories } from './voice-stories.js';

const normalize = value => String(value || '').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
const answerTurn = (query, answer, extra = {}) => ({ outcome: 'talk', query, answer, ...extra });
const brief = album => ({ id: album.id, title: album.title, cover: album.cover });
const selectAlbum = (query, album) => ({ outcome: 'audio', query, results: [brief(album)] });
const practiceTopics = [
  ['Good morning! How are you?', '早上好！试着问声好。'],
  ['Elephant. I see an elephant!', 'Elephant 是大象，跟我读一遍。'],
  ['Rainbow. I see a rainbow!', 'Rainbow 是彩虹。你看到几种颜色？'],
  ['Star. Look at the little star!', 'Star 是星星。我们一起读这句话。'],
];

function englishTurn(query, active, index) {
  const word = query.match(/\b(red|blue|yellow|green|apple|dog|cat|dino)\b/i)?.[1];
  let phrase, guide;
  if (!active) {
    phrase = "Hi! Let's practice English together! Good morning!";
    guide = '跟我读 Good morning，早上好！';
  } else if (/\b(hello|hi|good morning)\b/i.test(query)) {
    phrase = 'Great job! What color do you like? You can say, I like blue!';
    guide = '你喜欢什么颜色？试着用英语回答。';
  } else if (word) {
    phrase = `You said ${word}! Now try, I love stories!`;
    guide = '接着试试「我爱听故事」。';
  } else [phrase, guide] = practiceTopics[index % practiceTopics.length];
  return answerTurn(query, phrase + ' ' + guide, { englishMode: true, englishPhrase: phrase, englishTopicIndex: active ? index + 1 : 0 });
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

export function resolveVoiceWords(query, { albums, demos, age, pending, context, allowedAlbum = () => true, turns = [], englishMode = false, englishTopicIndex = 0 }) {
  const words = normalize(query);
  if (!words) return { outcome: 'no-speech' };
  if (englishMode && /说中文|换回中文|切回中文|退出英语|中文聊|不练了|switchtochinese|speakchinese/.test(words)) {
    return answerTurn(query, '好呀，我们切回中文聊天啦！', { englishMode: false, englishTopicIndex: 0 });
  }
  const matchCue = cues => (cues || []).flatMap(cue => [cue.title, ...(cue.keywords || [])]
    .filter(keyword => words.includes(normalize(keyword)))
    .map(keyword => ({ cue, length: keyword.length }))).sort((a, b) => b.length - a.length || b.cue.start - a.cue.start)[0]?.cue;
  const mentioned = matchCue(context?.heard);
  const namedAlbum = albums.find(album => words.includes(normalize(album.title)));
  const playDemo = [
    [/消防员/, 'play-fire'], [/小医生|当医生/, 'play-doctor'], [/宇航员|航天员/, 'play-space'],
    [/蒲公英|种子旅行|吹气魔法/, 'play-seed'], [/恐龙岛|互动剧场|分支剧场/, 'play-island'],
  ].find(([pattern]) => pattern.test(words))?.[1];
  if (playDemo) {
    const demo = demos[playDemo];
    return answerTurn(query, demo.answer, { demoId: playDemo, command: demo.command });
  }
  if (/调音瓶|声音豆/.test(words)) return answerTurn(query, '来合成一颗声音豆吧！', { command: { kind: 'play', mode: 'sound-bean' } });
  if (/看看这是什么|帮我看看|拍照识图|这是什么东西/.test(words)) return answerTurn(query, '一起看看吧！', { command: { kind: 'camera' } });
  if (/^(?:啵啵|波波)?我(?:有点|有一点|真的|很|好)?(?:生气|不开心)(?:了|啦|呢)?$/.test(words)) {
    return answerTurn(query, '我们一起把小乌云吹跑吧。', { command: { kind: 'play', mode: 'play-blow' } });
  }
  const habitWords = words.match(/^(?:啵啵|波波)?我(?:现在)?(?:要|想|准备|该)(?:开始)?(刷牙|收拾玩具|收玩具)(?:了|啦|咯)?$/);
  if (habitWords) {
    const brush = habitWords[1] === '刷牙';
    return answerTurn(query, brush ? '一起打败牙齿怪兽！' : '一起送玩具回家吧！', { command: { kind: 'play', mode: 'play-habit', action: brush ? 'familyplay-brush' : 'familyplay-tidy' } });
  }
  if (/晚安|要睡觉|该睡了/.test(words)) return answerTurn(query, '好，我们一起听睡前故事。', { command: { kind: 'bedtime' } });
  if (englishMode || /练英语|学英语|说英语|教我读单词|英语陪练|[a-z]{2,}/i.test(query)) {
    return englishTurn(query, englishMode, englishTopicIndex);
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
    if (!cue) return answerTurn(query, '这集还没有片段标记。可以接着听，也可以说“快退十五秒”。');
    return answerTurn(query, '我找到啦，这就倒回去听！', { clip: cue, album: context.album, duration: context.track.duration, command: { kind: 'replay', start: cue.start } });
  }
  if (!context && /刚才|刚刚|再听一遍/.test(words)) return answerTurn(query, '先选一个故事开始听，再问我刚才的片段吧。');
  if (namedAlbum && (/(播放|听听|点播|我要听|我想听|听)/.test(words) || words === normalize(namedAlbum.title))) return selectAlbum(query, namedAlbum);
  const questionAboutStory = !!mentioned || /刚才|刚刚|讲了什么|发生了什么|这个故事|这一段/.test(words)
    || (/为什么|怎么|是谁/.test(words) && [context?.cue?.title, context?.cue?.answer].some(material =>
      material && Array.from(words.slice(0, -1), (_, i) => words.slice(i, i + 2)).some(pair => !['为什么', '什么', '怎么', '为什', '的是'].includes(pair) && material.includes(pair))));
  if (context && questionAboutStory) {
    const cue = mentioned || context.cue;
    const answer = cue ? cue.answer : '这集还没有标注刚才的情节。你可以说“快退十五秒”，再听听前面讲了什么。';
    return answerTurn(query, answer + '咱们接着听好不好？', { demoId: 'story-qa', album: context.album, clip: cue });
  }
  if (/雷|闪电/.test(words)) {
    const related = albums.find(album => album.id === 'science-why' && allowedAlbum(album.id));
    return answerTurn(query, '闪电把空气一下子加热了。空气迅速膨胀、振动，就发出了轰隆隆的雷声。' + (related ? '要听听《十万个为什么》里的雷声故事吗？' : ''), { recommendation: related && brief(related) });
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
    const title = words.replace(/^(请|啵啵|我想|我要|帮我|给我|播放|听听|听)+/, '');
    const matches = title && albums.filter(album => normalize(album.title).includes(title));
    return matches?.length ? { outcome: 'audio', query, results: matches.map(brief) } : { outcome: 'not-found', query };
  }
  return answerTurn(query, '这个问题我还不会。你可以问我“为什么会打雷”，也可以告诉我想听哪本书。');
}
