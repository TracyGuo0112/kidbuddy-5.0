import { renderScreenHeader } from './utility-view.js';

const errorStates = new Set(['not-found', 'no-speech', 'timeout', 'offline']);
export function renderVoiceView({ status = 'idle', payload = {}, artwork = {}, examples = [], title = 'AI问问', examplesTitle = '按一下 A 键说话', chatReturn = null, activeStory, session = {}, introduction = '', aiEnabled = true, cameraEnabled = true, ageGroup = '3-6', icon, escapeHTML, accessBadge = () => '' }) {
  if (!aiEnabled) status = 'idle';
  const text = (value) => escapeHTML(value ?? '');
  const image = (className, src, alt) => `<img class="${className}" src="${text(src)}" alt="${text(alt)}" draggable="false">`;
  const mascot = (className) => image(className, artwork.src, artwork.alt);
  const query = (className = 'voice-query') => payload.query ? `<p class="${className}">${text(payload.query)}</p>` : '';
  let heading = status === 'results' ? '找到好声音啦' : title;
  const previousTurns = (session.turns || []).slice(-5);
  const lastTurn = previousTurns.at(-1);
  // The current reply already has its own bubble, so history should not repeat it.
  if (lastTurn?.q === payload.query && lastTurn?.a === payload.answer) previousTurns.pop();
  const showTranscript = ['6-9', '9-12'].includes(ageGroup);
  const history = showTranscript && previousTurns.length ? `<details class="voice-history"><summary>前面聊过 · ${previousTurns.length}轮</summary><ol>${previousTurns.map((turn) => `<li><p class="voice-history-query">${text(turn.q)}</p><p>${text(turn.a)}</p></li>`).join('')}</ol></details>` : '';
  const returnAlbum = chatReturn?.mode === 'album' ? chatReturn.playingAlbum : chatReturn?.voiceAlbum;
  const returnSeconds = Math.max(0, Math.floor(chatReturn?.player?.elapsed || 0));
  const returnTime = `${String(Math.floor(returnSeconds / 60)).padStart(2, '0')}:${String(returnSeconds % 60).padStart(2, '0')}`;
  const returnTitle = returnAlbum?.title || '故事';
  const returnChip = chatReturn?.player ? `<button class="voice-story-return" data-action="story-return" type="button" aria-label="回到${text(returnTitle)}，${returnTime}继续听">${icon('play')}<span>继续听《${text(returnTitle)}》<time>${returnTime}</time></span></button>` : '';
  const cameraButton = cameraEnabled ? `<button class="voice-example voice-camera-entry" data-action="voice-camera" type="button"><span>${icon('camera')}</span>拍照识图</button>` : '';
  const practice = session.englishMode && aiEnabled;
  const practiceBar = practice ? '<div class="english-practice"><b>ABC 英语陪练</b><button type="button" data-action="voice-exit-english">切回中文</button></div>' : '';
  const suggest = aiEnabled && !practice && ['idle', 'recording'].includes(status) && activeStory?.heard?.length;
  const suggestions = suggest ? `<div class="story-suggestions">${['刚才讲了什么？', '再听一遍「' + activeStory.cue.title + '」'].map(prompt =>
    `<button type="button" data-action="voice-suggestion" data-prompt="${text(prompt)}" title="${text(prompt)}">${text(prompt)}</button>`).join('')}</div>` : '';
  let content;

  const time = seconds => [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(n => String(n).padStart(2, '0')).join(':');
  const action = (key, label) => `<button class="voice-pill" type="button" data-action="${key}">${label}</button>`;
  const cover = (album, small = false) => image(small ? 'voice-corner-cover' : 'voice-featured-cover', album.cover, album.title);
  const ornament = (kind, label, art, footer, detail = '') => {
    heading = label;
    return `<div class="voice-scene voice-scene-${kind}">
    <div class="voice-art">${art}</div><div class="voice-scene-footer">${footer}</div>${detail}</div>`;
  };
  const wave = '<div class="voice-wave" aria-hidden="true">' + '<i></i>'.repeat(13) + '</div>';
  const dots = '<div class="voice-dots" aria-hidden="true"><i></i><i></i><i></i></div>';
  const context = returnAlbum ? cover(returnAlbum, true) : '';
  const character = name => image('voice-character', name ? './assets/bobo-modes/' + name + '.webp' : artwork.src, artwork.alt);
  const transcript = `<details class="voice-caption"><summary>文字</summary><div>${showTranscript ? query() : ''}<p class="voice-answer">${text(payload.answer)}</p>${returnChip}${history}</div></details>`;
  if (status === 'speaking' || status === 'answered') {
    if (payload.command?.kind === 'replay' && payload.clip) {
      const percent = Math.max(0, Math.min(100, 100 * payload.clip.start / payload.duration));
      const width = Math.min(100 - percent, (payload.clip.end - payload.clip.start) / payload.duration * 100);
      content = ornament('replay', '找到这段啦', cover(payload.album), `<div class="voice-clip-line"><i style="left:${percent}%;width:${width}%"></i></div>
        <small>${time(payload.clip.start)}–${time(payload.clip.end)} · ${text(payload.clip.title)}</small>`);
    } else if (payload.recommendation && status === 'answered' && !payload.stopped) {
      content = ornament('recommend', '要听一听吗？', cover(payload.recommendation), `<strong>${text(payload.recommendation.title)}</strong>${action('voice-accept', '▶　好呀，听听看')}`, transcript);
    } else {
      const inStory = !!payload.album;
      content = ornament(inStory ? 'context' : 'answer', inStory ? '关于这个故事' : status === 'speaking' ? '啵啵说' : payload.stopped ? '已停止播报' : '我说完啦',
        payload.englishPhrase ? `<p class="english-phrase" lang="en">${text(payload.englishPhrase)}</p>` : (inStory ? context : '') + character(inStory ? 'stories' : ''), status === 'speaking' ? wave + action('voice-stop', '停止播报') : inStory ? returnChip : action('voice-retry', '再聊一句'), transcript);
    }
  } else if (status === 'results') {
    const results = payload.results || [];
    content = `${query('voice-results-query')}
      <div class="voice-results-scroll queue-scroll" role="region" aria-label="内容候选列表，可上下滑动"><ul class="voice-results-list">${results.map((result) => `<li><button class="voice-result" data-action="choose-voice-result" data-album-id="${text(result.id)}" type="button" aria-label="选择${text(result.title)}">
        <span class="voice-result-art">${image('voice-result-cover', result.cover, `${result.title}封面`)}${accessBadge(result)}</span><span class="voice-result-copy"><strong class="album-name">${text(result.title)}</strong></span><span class="voice-result-play" aria-hidden="true">${icon('play')}</span>
        </button></li>`).join('')}</ul></div>`;
  } else if (status === 'announcing') {
    content = ornament('match', '找到啦', cover(payload), `<strong>${text(payload.title)}</strong><small>▶　开始播放</small>`);
  } else if (status === 'recording') {
    const input = payload.typing ? `<form class="voice-text-form"><input class="voice-text-input" name="words" placeholder="输入你想说的话" aria-label="输入你想说的话" maxlength="100" autocomplete="off" required><button>发送</button></form>` : action('voice-enter-text', payload.unavailable ? '改用文字体验' : '输入一句话');
    const recommendation = session.recommendation ? payload.recommendedAlbum : null;
    content = ornament('listen', recommendation ? '要听一听吗？' : payload.awaitingResume ? '要接着听吗？' : '我在听', recommendation ? cover(recommendation) : context + character(''), wave + (recommendation ? action('voice-accept', '▶　好呀') : '') + input);
  } else if (status === 'thinking') {
    content = ornament('think', '想一想', character('explore'), dots);
  } else if (errorStates.has(status)) {
    const weak = ['offline', 'timeout'].includes(status);
    const missed = status === 'no-speech';
    const title = weak ? '信号有点弱' : missed ? '再说一遍？' : '没找到这个故事';
    let buttons = '';
    if (weak && payload.cached) buttons = action('voice-cached', '▶　听已下载的故事');
    else if (missed && payload.retryStory) buttons = returnChip || (payload.cached ? action('voice-cached', '▶　先听个故事') : action('voice-stories', '去听故事'));
    if (payload.typingAvailable) buttons += action('voice-offline-text', '改用文字体验');
    if (!weak || !payload.cached) buttons += action('voice-retry', missed ? '再说一次' : '再试一次');
    content = ornament(weak ? 'offline' : 'miss', title, character(''), buttons);
  } else if (!aiEnabled) {
    content = `<div class="voice-idle-content">${mascot('voice-idle-mascot')}<p class="voice-examples-title device-subtitle">家长已关闭 AI 对话</p><div class="voice-examples">${cameraButton}</div></div>`;
  } else if (introduction && suggest) {
    content = '<div class="voice-idle-content"><h4 class="voice-examples-title">可以问问刚听到的故事</h4><button class="voice-retry" data-action="voice-intro-confirm" type="button">我来说</button></div>';
  } else if (introduction) {
    content = `<div class="voice-introduction">${mascot('voice-idle-mascot')}<p>${text(introduction)}</p><button class="voice-retry" data-action="voice-intro-confirm" type="button">知道啦</button></div>`;
  } else {
    content = `<div class="voice-idle-content">${mascot('voice-idle-mascot')}<h4 class="voice-examples-title device-subtitle">${text(examplesTitle)}</h4>
      <div class="voice-examples">${examples.slice(0, 2).map((example) => `<button class="voice-example" data-action="voice-example" data-demo-id="${text(example.id)}" type="button" aria-label="${text(example.label)}"><span aria-hidden="true">${icon('mic')}</span>${text(example.label)}</button>`).join('')}${cameraButton}</div></div>`;
  }

  return `<section class="voice-view voice-${text(status)} voice-age-${text(ageGroup)}${practice ? ' is-practicing' : ''}${suggest ? ' has-suggestions' : ''}" aria-label="${text(title)}语音对话">${renderScreenHeader(heading)}${practiceBar}${content}${suggestions}</section>`;
}
