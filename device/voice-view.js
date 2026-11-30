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
  const showFallbackInput = status === 'recording' && Boolean(payload.typing || payload.unavailable);
  const hasStory = Boolean(activeStory);
  const showLangSwitch = aiEnabled && !hasStory && !['results', 'announcing'].includes(status);
  const langSwitch = showLangSwitch
    ? `<div class="voice-lang-switch" role="group" aria-label="对话语言模式"><button type="button" data-action="voice-lang-mode" data-lang="zh" aria-pressed="${!practice}">中文</button><button type="button" data-action="voice-lang-mode" data-lang="en" aria-pressed="${practice}">ABC</button></div>`
    : '';
  const suggest = aiEnabled && !showFallbackInput && ['idle', 'recording'].includes(status) && hasStory;
  const guideLines = hasStory
    ? ['1. 刚才讲了什么', activeStory.cue ? `2. 再听一遍「${activeStory.cue.title}」` : '2. 倒回 15 秒再听一遍']
    : practice
      ? ['1. Good morning!', '2. I like blue']
      : ['1. 为什么会打雷', '2. 我想听科普故事'];
  const guideSubtitle = (lines, lead = '你可以说') =>
    `<div class="voice-guide-subtitle" role="note">${lead ? `<small>${text(lead)}</small>` : ''}${lines.map(line => `<span>${text(line)}</span>`).join('')}</div>`;
  const suggestions = suggest ? guideSubtitle(guideLines, '你可以说 1 或 2') : '';
  const aiNote = aiEnabled ? '<span class="voice-ai-note">内容由 AI 生成</span>' : '';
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
  const transcript = showTranscript
    ? `<details class="voice-caption"><summary>看字</summary><div>${query()}<p class="voice-answer">${text(payload.answer)}</p>${history}</div></details>`
    : '';
  if (status === 'speaking' || status === 'answered') {
    if (payload.command?.kind === 'replay' && payload.clip) {
      const percent = Math.max(0, Math.min(100, 100 * payload.clip.start / payload.duration));
      const width = Math.min(100 - percent, (payload.clip.end - payload.clip.start) / payload.duration * 100);
      content = ornament('replay', '找到这段啦', cover(payload.album), `<div class="voice-clip-line"><i style="left:${percent}%;width:${width}%"></i></div>
        <small>${time(payload.clip.start)}–${time(payload.clip.end)} · ${text(payload.clip.title)}</small>`);
    } else if (payload.recommendation && status === 'answered' && !payload.stopped) {
      content = ornament('recommend', '要听一听吗？', cover(payload.recommendation), `<strong>${text(payload.recommendation.title)}</strong><p class="voice-subtitle-hint">说“好呀”就可以听啦</p>`, transcript);
    } else {
      const inStory = Boolean(payload.album || chatReturn?.player);
      const isEnReply = Boolean(payload.englishPhrase);
      const footer = status === 'speaking'
        ? wave
        : `<p class="voice-subtitle-hint">${inStory ? `5 秒后继续听《${text(returnTitle)}》· 按 A 键追问` : isEnReply ? '按 A 键继续练 · 可说“慢一点”' : '按住右上按键继续聊'}</p>`;
      const art = isEnReply
        ? `<div class="english-hero">${character('')}<p class="english-phrase" lang="en">${payload.slowRepeat ? '<span class="english-slow-tag">0.78× 慢速</span>' : ''}${text(payload.englishPhrase)}</p></div>`
        : (inStory ? context : '') + character(inStory ? 'stories' : '');
      content = ornament(inStory ? 'context' : 'answer', inStory ? '关于这个故事' : status === 'speaking' ? '波波说' : payload.stopped ? '已停止播报' : '我说完啦',
        art, footer, transcript);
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
    const recommendation = session.recommendation ? payload.recommendedAlbum : null;
    const input = showFallbackInput ? `<form class="voice-text-form"><input class="voice-text-input" name="words" placeholder="${hasStory ? '输入问题，或输入 1 / 2' : practice ? 'Try: Good morning! / 1 / 2' : '无麦降级 · 输入一句话'}" aria-label="输入你想说的话" maxlength="100" autocomplete="off" required><button type="submit">发送</button></form>`
      : recommendation ? '<p class="voice-subtitle-hint">说“好呀”就可以听啦</p>'
      : practice ? '<p class="voice-subtitle-hint">Say: Good morning! · I like blue</p>'
      : !suggest ? '<p class="voice-subtitle-hint">可以说 1 为什么会打雷 · 2 听科普</p>' : '';
    content = ornament('listen', recommendation ? '要听一听吗？' : '我在听', recommendation ? cover(recommendation) : context + character(''), wave + input);
  } else if (status === 'thinking') {
    content = ornament('think', '想一想', character('explore'), dots);
  } else if (errorStates.has(status)) {
    const weak = ['offline', 'timeout'].includes(status);
    const missed = status === 'no-speech';
    const title = weak ? '信号有点弱' : missed ? '再说一遍？' : '没找到这个故事';
    const hint = weak && payload.cached ? '可以去听已下载的故事'
      : missed ? '按住右上按键再说一次吧'
      : '换个名字再问问波波吧';
    content = ornament(weak ? 'offline' : 'miss', title, character(''), `<p class="voice-subtitle-hint">${hint}</p>`);
  } else if (!aiEnabled) {
    content = `<div class="voice-idle-content">${mascot('voice-idle-mascot')}<p class="voice-examples-title device-subtitle">聊天已休息</p><div class="voice-idle-chips">${cameraEnabled ? `<button class="voice-chip" data-action="voice-camera" type="button"><span>${icon('camera')}</span>拍一拍</button>` : ''}<button class="voice-chip" data-action="voice-stories" type="button"><span>${icon('book')}</span>听故事</button></div></div>`;
  } else {
    content = `<div class="voice-idle-content">
      ${mascot('voice-idle-mascot')}
      ${!suggest ? guideSubtitle(guideLines, '按住右上按键，你可以说') : ''}
    </div>`;
  }

  return `<section class="voice-view voice-${text(status)} voice-age-${text(ageGroup)}${practice ? ' is-practicing' : ''}${suggest ? ' has-suggestions' : ''}${showLangSwitch ? ' has-lang-switch' : ''}" aria-label="${text(title)}语音对话">${langSwitch}${content}${suggestions}${aiNote}</section>`;
}
