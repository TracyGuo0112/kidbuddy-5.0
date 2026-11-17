const errorStates = new Set(['not-found', 'no-speech', 'timeout', 'offline']);
const defaultLabels = {
  recording: ['正在听你说', '松手发送'],
  thinking: ['想一想…'],
  'not-found': ['没找到这个内容，', '换一个试试吧'],
  'no-speech': ['我没听清', '可以再说一次'],
  timeout: ['等得有点久，', '再试一次吧'],
  offline: ['暂时没网', '可以回去听故事'],
};

const voiceSymbol = (content) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
const thinkingSymbol = voiceSymbol('<circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/>');
const speakingSymbol = voiceSymbol('<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="M17 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>');
const cameraSymbol = voiceSymbol('<path d="M8 6l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3Z"/><circle cx="12" cy="13" r="4"/>');

export function renderVoiceView({ status = 'idle', payload = {}, artwork = {}, labels = {}, examples = [], title = 'AI问问', examplesTitle = '按住 AI 键说话', chatReturn = null, session = {}, introduction = '', cameraEnabled = true, ageGroup = '3-5', icon, escapeHTML, accessBadge = () => '' }) {
  const text = (value) => escapeHTML(value ?? '');
  const image = (className, src, alt) => `<img class="${className}" src="${text(src)}" alt="${text(alt)}" draggable="false">`;
  const mascot = (className) => image(className, artwork.src, artwork.alt);
  const query = (className = 'voice-query') => payload.query ? `<p class="${className}">${text(payload.query)}</p>` : '';
  const heading = status === 'results' || status === 'announcing' ? `<h3 class="voice-heading device-title page-title">${status === 'results' ? '找到好声音啦' : '准备播放'}</h3>` : '';
  const previousTurns = (session.turns || []).slice(-5);
  const lastTurn = previousTurns.at(-1);
  // The current reply already has its own bubble, so history should not repeat it.
  if (lastTurn?.q === payload.query && lastTurn?.a === payload.answer) previousTurns.pop();
  const history = ageGroup === '6-9' && previousTurns.length ? `<details class="voice-history"><summary>前面聊过 · ${previousTurns.length}轮</summary><ol>${previousTurns.map((turn) => `<li><p class="voice-history-query">${text(turn.q)}</p><p>${text(turn.a)}</p></li>`).join('')}</ol></details>` : '';
  const returnAlbum = chatReturn?.mode === 'album' ? chatReturn.playingAlbum : chatReturn?.voiceAlbum;
  const returnSeconds = Math.max(0, Math.floor(chatReturn?.player?.elapsed || 0));
  const returnTime = `${String(Math.floor(returnSeconds / 60)).padStart(2, '0')}:${String(returnSeconds % 60).padStart(2, '0')}`;
  const returnTitle = returnAlbum?.title || '故事';
  const returnChip = chatReturn?.player ? `<button class="voice-story-return" data-action="story-return" type="button" aria-label="回到${text(returnTitle)}，${returnTime}继续听">${icon('play')}<span>继续听《${text(returnTitle)}》<time>${returnTime}</time></span></button>` : '';
  let content;

  if (status === 'speaking' || status === 'answered') {
    content = `<div class="voice-answer-heading" role="status"><span class="voice-state-symbol">${status === 'speaking' ? speakingSymbol : icon('check')}</span><strong>${status === 'speaking' ? '正在回答' : payload.stopped ? '已停止播报' : '回答完啦'}</strong></div>
      <div class="voice-answer-scroll queue-scroll" role="region" aria-label="你的问题和 AI 回答，可上下滑动">
      ${ageGroup === '6-9' ? query() : ''}<div class="voice-answer${payload.demoId === 'safety' ? ' voice-safe-answer' : ''}"><p>${text(payload.answer)}</p></div>${returnChip}${history}
      </div>${status === 'speaking' ? `<button class="voice-stop" data-action="voice-stop" type="button">${icon('pause')}<span>停止播报</span></button>` : ''}`;
  } else if (status === 'results') {
    const results = payload.results || [];
    content = `${query('voice-results-query')}
      <div class="voice-results-scroll queue-scroll" role="region" aria-label="内容候选列表，可上下滑动"><ul class="voice-results-list">${results.map((result) => `<li><button class="voice-result" data-action="choose-voice-result" data-album-id="${text(result.id)}" type="button" aria-label="选择${text(result.title)}">
        <span class="voice-result-art">${image('voice-result-cover', result.cover, `${result.title}封面`)}${accessBadge(result)}</span><span class="voice-result-copy"><strong class="album-name">${text(result.title)}</strong></span><span class="voice-result-play" aria-hidden="true">${icon('play')}</span>
        </button></li>`).join('')}</ul></div>`;
  } else if (status === 'announcing') {
    content = `<div class="voice-announcement">${image('voice-chosen-cover', payload.cover, `${payload.title || ''}封面`)}
      <p class="voice-tts" role="status">${text(payload.ttsText)}</p></div>`;
  } else if (status === 'recording' || status === 'thinking' || errorStates.has(status)) {
    const copy = labels[status] || defaultLabels[status];
    const lines = Array.isArray(copy) ? copy : [copy];
    const hint = lines[1] || defaultLabels[status][1];
    const statusCopy = `<div class="voice-status-copy" role="status"><p class="device-subtitle">${text(lines[0])}</p>${hint ? `<small>${text(hint)}</small>` : ''}</div>`;
    content = `<div class="voice-status-content${errorStates.has(status) ? ' voice-error-content' : ''}">${mascot('voice-status-mascot')}
      ${status === 'recording' || status === 'thinking' ? `<span class="voice-state-symbol">${status === 'recording' ? icon('mic') : thinkingSymbol}</span>` : ''}
      ${status === 'recording' ? '<div class="voice-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' : ''}
      ${statusCopy}
      ${status === 'thinking' && payload.query ? `<p class="voice-thinking-query">${text(payload.query)}</p>` : ''}
      ${status === 'offline' ? returnChip || `<button class="voice-retry" data-action="voice-stories" type="button">${icon('book')}去听故事</button>` : errorStates.has(status) ? `<button class="voice-retry" data-action="voice-retry" type="button">${status === 'no-speech' ? '再说一次' : '再试一次'}</button>` : ''}</div>`;
  } else if (introduction) {
    content = `<div class="voice-introduction">${mascot('voice-idle-mascot')}<p>${text(introduction)}</p><button class="voice-retry" data-action="voice-intro-confirm" type="button">知道啦</button></div>`;
  } else {
    content = `<div class="voice-idle-content">${mascot('voice-idle-mascot')}<h4 class="voice-examples-title device-subtitle">${text(examplesTitle)}</h4>
      <div class="voice-examples">${examples.slice(0, 2).map((example) => `<button class="voice-example" data-action="voice-example" data-demo-id="${text(example.id)}" type="button" aria-label="${text(example.label)}"><span aria-hidden="true">${icon('mic')}</span>${text(example.label)}</button>`).join('')}${cameraEnabled ? `<button class="voice-example voice-camera-entry" data-action="voice-camera" type="button"><span>${cameraSymbol}</span>看一看</button>` : ''}</div></div>`;
  }

  return `<section class="voice-view voice-${text(status)} voice-age-${text(ageGroup)}" aria-label="${text(title)}语音对话">${heading}${content}</section>`;
}
