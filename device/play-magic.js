import { readControls } from '../shared/device-controls.js';
import { readFamilySetup } from '../shared/demo-reset.js';

const blowScenes = {
  cloud: { title: '吹走小乌云', prompt: '向小乌云轻轻吹一口气吧！', win: '哇，太阳出来啦！' },
  cake: { title: '吹生日蜡烛', prompt: '许个心愿，吹灭蜡烛吧！', win: '生日快乐，心愿收好啦！' },
  flower: { title: '吹飞蒲公英', prompt: '吹口气，送小种子去旅行！', win: '小种子出发啦！' },
};
const skies = {
  rain: { icon: '☔', title: '雨滴的旅行', label: '小雨', greeting: '下雨啦，一起来听雨滴的旅行吧！', story: '小雨滴啪嗒一声，跳上了荷叶。青蛙撑起一把绿伞，送它去池塘看彩虹。' },
  snow: { icon: '❄️', title: '雪花邮递员', label: '飘雪', greeting: '小雪花来了！听听它给谁送信吧。', story: '一片雪花轻轻落在兔子的鼻尖。兔子眨眨眼，把冬爷爷的信，捂成了一滴亮晶晶的水珠。' },
  morning: { icon: '☀️', title: '太阳的早班车', label: '清晨', greeting: '早上好！听听太阳的早班车吧。', story: '天刚亮，小松鼠就搭上了第一束阳光。它掠过草尖，把每一颗露珠都叫醒了。' },
  noon: { icon: '🌻', title: '向日葵打个盹', label: '午间', greeting: '午休啦，向日葵也要打个盹。', story: '蜜蜂停下了翅膀。向日葵低下金色的脑袋，悄悄送来一小片阴凉。' },
  afternoon: { icon: '⛅', title: '云朵散步', label: '午后', greeting: '午后好！我们陪云朵散散步吧。', story: '一朵白云走累啦，趴在小山顶上。山羊踮起脚尖，以为天空送来了一团棉花糖。' },
  evening: { icon: '🌅', title: '落日捉迷藏', label: '晚霞', greeting: '傍晚好，一起找找躲起来的太阳吧。', story: '小山偷偷把太阳藏在身后。小鸟一眼就找到了，因为太阳把半边天空都染成了橘子色。' },
  night: { icon: '🌙', title: '月亮的小船', label: '夜晚', greeting: '晚安啦，要坐上月亮的小船吗？', story: '月亮摇着弯弯的小船。小熊把一个哈欠放进船舱，让星星替它送到梦里。' },
  birthday: { icon: '🎂', title: '吹生日蜡烛', label: '生日', greeting: '生日快乐！许个心愿，一起吹蜡烛吧。' },
};

const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
});
const dailyKey = 'kidbuddy.play-greetings.v1';
const previewSkies = ['rain', 'snow', 'evening', 'birthday'];
const weatherMoment = () => {
  const { year, month, day, hour } = Object.fromEntries(clock.formatToParts(new Date()).map(part => [part.type, part.value]));
  const birthday = readFamilySetup().profile?.birthday;
  const period = hour < 5 || hour >= 21 ? 'night' : hour < 11 ? 'morning' : hour < 14 ? 'noon' : hour < 18 ? 'afternoon' : 'evening';
  return { date: `${year}-${month}-${day}`, sky: birthday?.slice(-5) === `${month}-${day}` ? 'birthday' : period };
};

const btn = (action, label, style = '') => `<button type="button" class="${style}" data-action="magic-${action}">${label}</button>`;
const flakes = Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
const flower = Array.from({ length: 15 }, (_, i) => `<i style="--a:${i * 24}deg;--i:${i}"></i>`).join('');
const art = (scene, won) => scene === 'cake'
  ? '<span class="pm-cupcake">🧁</span><span class="pm-candle"><i></i></span>'
  : scene === 'flower' ? `<span class="pm-plant"></span><span class="pm-seeds">${flower}</span>`
  : won ? '<span class="pm-rainbow">🌈</span>' : '<span class="pm-cloud"><i></i><b></b></span><span class="pm-bolt">ϟ</span>';

export function createMagicPlay({ state, render, navigate, speak, stopSpeech, tone }) {
  let scene = 'cloud';
  let sky = 'rain';
  let requestedScene = null;
  let requestedSky = null;
  let inStory = false;
  let hint = null;
  let greetings = readControls(dailyKey);
  let checkedMinute = -1;
  let micStatus = 'off';
  let stream, context, analyser, samples, wind, windGain;
  let generation = 0;
  let frame = 0;
  let manual = false;
  let progress = 0;
  let strength = 0;
  let streak = 0;
  let firstEffort = 0;
  let soft = false;
  let ambient = 0.012;
  let quiet = 0;
  let warmup = 0;
  let previous = 0;
  let nextChime;

  const available = () => state.device.powered && state.device.activated && !state.device.booting && !state.device.shuttingDown && !state.device.locked && !state.device.disabled && !state.device.limitReached && !state.overlay && !state.paywall;
  const win = () => progress >= 1500;
  const paint = () => {
    const panel = document.querySelector('#device-screen .pm-blow');
    if (!panel) return;
    panel.style.setProperty('--progress', progress / 1500);
    panel.style.setProperty('--tilt', `${Math.round(strength * 20)}deg`);
    panel.querySelector('progress').value = progress;
  };
  function releaseMic() {
    generation++;
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    quiet = 0;
    streak = 0;
    manual = false;
    strength = 0;
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    wind?.stop();
    wind = windGain = null;
    context?.close().catch(() => {});
    context = analyser = samples = null;
    micStatus = 'off';
  }
  function armWind() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || wind) return;
    context ||= new Audio();
    context.resume().catch(() => {});
    const buf = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const noise = buf.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    wind = context.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    windGain = context.createGain();
    windGain.gain.value = 0;
    wind.connect(filter).connect(windGain).connect(context.destination);
    wind.start();
  }
  function finish() {
    releaseMic();
    tone(659, .18);
    nextChime = setTimeout(() => tone(988, .3), 150);
    navigator.vibrate?.(60);
    speak(blowScenes[scene].win);
    render();
  }
  function advance(now) {
    frame = 0;
    if (state.mode !== 'play-blow' || !available() || document.hidden) { releaseMic(); return; }
    const dt = previous ? Math.min(100, now - previous) : 0;
    previous = now;
    let level = 0;
    if (analyser) {
      analyser.getFloatTimeDomainData(samples);
      let energy = 0;
      for (const value of samples) energy += value * value;
      const rms = Math.sqrt(energy / samples.length);
      const threshold = Math.max(soft ? .012 : .024, ambient * (soft ? 1.65 : 2.5));
      if (warmup > 0) {
        // Learn the room noise before looking for the near-field rise.
        warmup -= dt;
        ambient += (rms - ambient) * .15;
      } else if (rms < threshold) {
        quiet = Math.min(400, quiet + dt);
        ambient += (rms - ambient) * .04;
      } else if (quiet >= 190) level = Math.min(1, rms / (threshold * 3));
    }
    if (manual) level = .8;
    strength = level;
    if (level) {
      firstEffort ||= now;
      const before = streak;
      streak += dt;
      // A short transient should never move the scene; qualifying breaths retain their first half-second.
      if (streak >= 500) progress = Math.min(1500, progress + (before < 500 ? streak : dt));
    } else {
      if (streak) quiet = 0;
      streak = 0;
    }
    windGain?.gain.setTargetAtTime(streak >= 500 ? .08 * level * (state.device.volume / 100) : 0, context.currentTime, .06);
    if (win()) { finish(); return; }
    if (!soft && firstEffort && now - firstEffort >= 3000) {
      soft = true;
      render();
    }
    paint();
    if (manual || analyser) frame = requestAnimationFrame(advance);
    else previous = 0;
  }
  const animate = () => { if (!frame) frame = requestAnimationFrame(advance); };

  function freshBlow(next) {
    releaseMic();
    clearTimeout(nextChime);
    scene = next;
    progress = firstEffort = 0;
    soft = false;
    ambient = .012;
  }
  async function mic() {
    if (micStatus === 'ready' || micStatus === 'pending' || win()) return;
    const token = ++generation;
    micStatus = 'pending';
    stopSpeech();
    render();
    try {
      armWind();
      if (!context) throw Error('No audio input');
      const input = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (token !== generation || state.mode !== 'play-blow' || !available()) {
        input.getTracks().forEach(track => track.stop());
        if (token === generation) releaseMic();
        return;
      }
      stream = input;
      analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      samples = new Float32Array(analyser.fftSize);
      context.createMediaStreamSource(input).connect(analyser);
      micStatus = 'ready';
      warmup = 320;
      animate();
    } catch {
      if (token !== generation) return;
      releaseMic();
      micStatus = 'unavailable';
    }
    render();
  }
  function simulate() {
    if (win()) return;
    stopSpeech();
    try { armWind(); } catch { /* Visual feedback also works with silent audio output. */ }
    manual = true;
    animate();
  }

  function blowView() {
    const text = blowScenes[scene];
    const done = win();
    const tip = done ? text.win : soft ? '再吹一小口，就快好啦！' : micStatus === 'ready' ? '先静一静，再朝麦克风吹气' : micStatus === 'unavailable' ? '麦克风未开启，可模拟吹气' : '开麦轻吹，或按住 A 模拟';
    return `<section class="pm-panel pm-blow pm-${scene}${done ? ' pm-won' : ''}" style="--progress:${progress / 1500};--tilt:${strength * 20}deg">
      <h3>${text.title}</h3><div class="pm-art" aria-hidden="true">${art(scene, done)}</div>
      <p class="pm-tip" role="status">${tip}</p>
      <progress value="${progress}" max="1500" aria-label="吹气进度"></progress>
      <div class="pm-actions">${done ? btn('again','再玩一次','pm-primary') : `${btn('mic',micStatus === 'pending' ? '等待授权' : micStatus === 'ready' ? '已收音' : '开麦吹气','pm-primary')}${btn('demo','模拟吹气')}`}</div>
      ${btn('object','换个魔法 ›','pm-link')}
    </section>`;
  }
  function weatherView() {
    const item = skies[sky];
    return `<section class="pm-panel pm-weather pm-${sky}${inStory ? ' pm-story' : ''}">
      <div class="pm-fall" aria-hidden="true">${flakes}</div>
      <h3>${inStory ? item.title : '天气彩蛋'}</h3>
      <div class="pm-portrait" aria-hidden="true"><img src="./assets/children-mascot-transparent.png" alt=""><span>${item.icon}</span></div>
      ${inStory ? `<p class="pm-text">${item.story}</p>${btn('open','再听一遍','pm-primary')}` : `<p class="pm-weather-title"><small>${previewSkies.includes(sky) && !requestedSky ? '场景预览' : '此刻'} · ${item.label}</small><b>${item.title}</b></p>${btn('open',sky === 'birthday' ? 'A　吹蜡烛' : 'A　听故事','pm-primary')}`}
      ${btn('sky','换个天气 ›','pm-link')}
    </section>`;
  }
  function openWeather() {
    if (sky === 'birthday') {
      requestedScene = 'cake';
      navigate('play-blow');
      return;
    }
    inStory = true;
    render();
    speak(`${skies[sky].title}。${skies[sky].story}`);
  }
  function openHint() {
    if (!hint || !available() || state.mode !== 'home') return false;
    const next = hint.sky;
    hint = null;
    if (next === 'birthday') {
      requestedScene = 'cake';
      navigate('play-blow');
    } else {
      requestedSky = next;
      navigate('play-weather');
    }
    return true;
  }

  function action(name) {
    if (!available()) return false;
    if (name === 'magic-hint') return openHint();
    if (state.mode === 'play-blow') {
      if (name === 'magic-mic') mic();
      else if (name === 'magic-demo') simulate();
      else if (name === 'magic-again' || name === 'magic-object') {
        const scenes = Object.keys(blowScenes);
        freshBlow(name === 'magic-again' ? scene : scenes[(scenes.indexOf(scene) + 1) % scenes.length]);
        speak(blowScenes[scene].prompt);
        render();
      } else return false;
    } else if (state.mode === 'play-weather') {
      if (name === 'magic-open') openWeather();
      else if (name === 'magic-sky') {
        sky = previewSkies[(previewSkies.indexOf(sky) + 1) % previewSkies.length];
        inStory = false;
        speak(skies[sky].greeting);
        render();
      } else return false;
    } else return false;
    return true;
  }
  return {
    action,
    view(mode) { return mode === 'play-blow' ? blowView() : mode === 'play-weather' ? weatherView() : ''; },
    enter(mode) {
      if (mode === 'play-blow') {
        freshBlow(requestedScene || 'cloud');
        requestedScene = null;
        speak(blowScenes[scene].prompt);
      } else if (mode === 'play-weather') {
        sky = requestedSky || 'rain';
        inStory = Boolean(requestedSky);
        requestedSky = null;
        const item = skies[sky];
        speak(inStory ? `${item.title}。${item.story}` : item.greeting);
      }
    },
    leave(mode) {
      if (mode === 'home') { hint = null; checkedMinute = -1; }
      if (mode === 'play-blow') { releaseMic(); clearTimeout(nextChime); }
      if (mode === 'play-blow' || mode === 'play-weather') stopSpeech();
    },
    key(key, phase) {
      if (!available() || key !== 'A') return false;
      if (state.mode === 'home') return phase === 'press' && openHint();
      if (state.mode === 'play-weather') {
        if (phase === 'press') openWeather();
        return true;
      }
      if (state.mode !== 'play-blow') return false;
      if (phase === 'press') {
        if (win()) action('magic-again');
        else simulate();
      } else manual = false;
      return true;
    },
    homeHint() {
      if (!hint || !available()) return '';
      const item = skies[hint.sky];
      return `<button type="button" data-action="magic-hint" class="pm-home-hint"><span aria-hidden="true">${item.icon}</span> A · ${item.title}</button>`;
    },
    tick() {
      if (!available() || state.mode !== 'home') {
        if (hint) { hint = null; render(); }
        checkedMinute = -1;
        return;
      }
      const now = Date.now();
      if (hint && now >= hint.until) { hint = null; render(); }
      const minute = Math.floor(now / 60000);
      if (minute === checkedMinute) return;
      checkedMinute = minute;
      const { date, sky: tag } = weatherMoment();
      if (greetings.date !== date) greetings = { date, tags: [] };
      if (greetings.tags?.includes(tag)) return;
      greetings.tags = [...(greetings.tags || []), tag];
      try { localStorage.setItem(dailyKey, JSON.stringify(greetings)); } catch { /* Frequency limiting still works for this session. */ }
      hint = { sky: tag, until: now + 5000 };
      speak(skies[tag].greeting);
      render();
    },
  };
}
