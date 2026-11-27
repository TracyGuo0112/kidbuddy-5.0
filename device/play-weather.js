import { renderScreenHeader } from './utility-view.js';
import { readControls } from '../shared/device-controls.js';
import { createWeatherEnvironment, greetingKey, skies } from './weather-environment.js';

const previews = ['rain', 'snow', 'evening', 'birthday', 'auto'];
const flakes = Array.from({ length: 10 }, (_, i) => '<i style="--i:' + i + '"></i>').join('');
const raincoat = '<img src="./assets/weather/raincoat.webp" alt="">';
const portrait = sky => sky === 'rain' ? raincoat : '<img src="./assets/bobo-front-still.webp" alt=""><span>' + skies[sky].icon + '</span>';

export function createWeatherPlay({ state, render, navigate, speak, stopSpeech, openCake }) {
  const environment = createWeatherEnvironment(state.device);
  let greetings = readControls(greetingKey);
  let current;
  let hint;
  let pendingStory;
  let timeout;
  let audio;
  let inStory = false;
  let ended = false;
  let preview = 'rain';

  function stopStory() {
    if (audio) {
      audio.onended = audio.onerror = null;
      audio.pause();
      audio = null;
    }
    stopSpeech();
  }
  function dismissHint() {
    clearTimeout(timeout);
    if (hint) stopSpeech();
    hint = null;
  }
  function startStory() {
    const sky = current.sky;
    if (sky === 'birthday') { openCake(); return; }
    stopStory();
    inStory = true;
    ended = false;
    const item = skies[sky];
    const player = new Audio('./assets/weather/' + sky + '.m4a');
    audio = player;
    const complete = () => { if (audio === player) { ended = true; render(); } };
    const fallback = () => {
      if (audio !== player || state.mode !== 'play-weather') return;
      player.onerror = null;
      speak(item.title + '。' + item.story, complete);
    };
    player.volume = state.device.volume / 100;
    player.onended = complete;
    player.play().catch(fallback);
    render();
  }
  function acceptHint() {
    if (!hint || state.mode !== 'home') return false;
    const selected = hint;
    dismissHint();
    if (selected.sky === 'birthday') openCake();
    else { pendingStory = selected; navigate('play-weather'); }
    return true;
  }
  function seen(moment) {
    return greetings.date === moment.date && Array.isArray(greetings.tags) && greetings.tags.includes(moment.sky);
  }
  function tickHome() {
    const moment = environment.current();
    if (hint && (hint.sky !== moment.sky || hint.source !== moment.source)) { dismissHint(); render(); }
    if (hint || seen(moment)) return;
    greetings = { date: moment.date, tags: [...(greetings.date === moment.date && Array.isArray(greetings.tags) ? greetings.tags : []), moment.sky] };
    try { localStorage.setItem(greetingKey, JSON.stringify(greetings)); } catch { /* Keep the frequency limit for this visit. */ }
    hint = moment;
    timeout = setTimeout(() => { if (hint === moment) { dismissHint(); render(); } }, 5000);
    speak(skies[moment.sky].greeting);
    render();
  }
  function choosePreview() {
    stopStory(); inStory = ended = false;
    const next = previews[(previews.indexOf(preview) + 1) % previews.length];
    preview = next;
    environment.setPreview(next);
    current = environment.current();
    if (state.device.network && next !== 'auto' && current.source !== '本地时间') current = { ...current, sky: next };
    speak(skies[current.sky].greeting);
    render();
  }
  return {
    enter() {
      if (pendingStory) { current = pendingStory; pendingStory = null; startStory(); return; }
      inStory = ended = false;
      current = environment.current();
      preview = previews.includes(current.sky) ? current.sky : 'auto';
      speak(skies[current.sky].greeting);
    },
    leave() { stopStory(); inStory = ended = false; },
    view() {
      const moment = current || environment.current(), { sky } = moment, item = skies[sky];
      const skySwap = '<button type="button" class="utility-action-right" data-action="weather-sky" aria-label="换个天气" title="换个天气">☁️</button>';
      const storyWave = ended ? '' : '<div class="pm-story-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>';
      return `<section class="pm-panel pm-weather pm-${sky}${inStory ? ' pm-story' : ''}"><div class="pm-fall" aria-hidden="true">${flakes}</div>
        ${renderScreenHeader(inStory ? item.title : '天气彩蛋', { rightHtml: skySwap })}<div class="pm-portrait" aria-hidden="true">${portrait(sky)}</div>
        ${inStory ? `${storyWave}<button type="button" data-action="weather-open" class="pm-primary">${ended ? '再听一遍' : '从头听'}</button>` :
          `<p class="pm-weather-title"><small>${moment.source ? `${moment.source} · ` : ''}${item.label}</small><b>${item.title}</b></p><button type="button" data-action="weather-open" class="pm-primary">${sky === 'birthday' ? '🎂 吹蜡烛' : '▶ 听故事'}</button>`}</section>`;
    },
    action(name) {
      if (name === 'weather-hint') return acceptHint();
      if (state.mode !== 'play-weather') return false;
      if (name === 'weather-open') startStory();
      else if (name === 'weather-sky') choosePreview();
      else return false;
      return true;
    },
    key(key, phase) {
      if (key !== 'A') return false;
      if (state.mode === 'home') return phase === 'press' && acceptHint();
      if (state.mode !== 'play-weather') return false;
      if (phase === 'press') startStory();
      return true;
    },
    tickHome, dismissHint,
    needsGreeting: () => !seen(environment.current()),
    hasHint: () => Boolean(hint),
    homeTag: () => hint?.sky || '',
    homeFace: () => hint?.sky === 'rain' ? raincoat : '',
    homeHint() {
      if (!hint) return '';
      const item = skies[hint.sky];
      return `<div class="weather-home-art pm-${hint.sky}" aria-hidden="true"><div class="pm-fall">${flakes}</div>${hint.sky !== 'rain' ? '<span>' + item.icon + '</span>' : ''}</div><button type="button" data-action="weather-hint" class="pm-home-hint">${item.icon} ${item.title}</button>`;
    },
  };
}
