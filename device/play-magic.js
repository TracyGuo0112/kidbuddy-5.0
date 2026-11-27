import { readCompanion, recordBlowCompletion, recordSeedTravel, setActiveGuest } from '../shared/growth-ledger.js';
import { ipFriends } from '../shared/ip-friends.js';
import { renderScreenHeader } from './utility-view.js';
const scenes = {
  cloud: { title: '吹走小乌云', prompt: ['guide', '深吸一口气，对着我的小嘴巴吹，把乌云吹跑吧！'], win: ['sun', '哇，太阳出来啦！'], effect: 'chime' },
  cake: { title: '吹生日蜡烛', prompt: ['cake', '生日快乐！许个心愿，一起吹蜡烛吧。'], win: ['cakewin', '心愿收好啦！'], effect: 'snuff' },
  flower: { title: '种子旅行', prompt: ['flower', '吹口气，送小种子去旅行！'], win: ['seedwin', '小种子，出发啦！'], effect: 'seeds' },
};
const goal = 1500;
const qualify = 500;
const asset = name => `./assets/blow-magic/${name}.m4a`;
const btn = (action, label, style = '') => `<button type="button" class="${style}" data-action="magic-${action}">${label}</button>`;
const seeds = Array.from({ length: 15 }, (_, i) => `<i style="--a:${i * 24}deg;--i:${i}"></i>`).join('');
const art = (scene, won) => scene === 'cake'
  ? '<span class="pm-cupcake">🧁</span><span class="pm-candle"><i></i></span>'
  : scene === 'flower' ? `<span class="pm-plant"></span><span class="pm-seeds">${seeds}</span>`
  : won ? '<span class="pm-rainbow">🌈<i>☀️</i></span>' : '<span class="pm-cloud"><i></i><b></b></span><span class="pm-bolt">ϟ</span>';

// A room can be loud and still quiet in the sense that its noise floor is steady.
export function createAirflowGate() {
  let floor = .012;
  let recent = floor;
  let calibration = 320;
  let quiet = 0;
  let burst = false;
  return (rms, dt) => {
    const prior = recent;
    recent += (rms - recent) * (1 - Math.exp(-dt / 100));
    if (calibration > 0) {
      calibration -= dt;
      floor += (rms - floor) * (1 - Math.exp(-dt / 65));
      return 0;
    }
    const softThreshold = Math.max(.009, floor * 1.65 + .003);
    const threshold = Math.max(.028, floor * 2.6 + .005);
    if (rms < softThreshold * (burst ? .82 : 1)) {
      if (burst) quiet = 0;
      burst = false;
      quiet += dt;
      floor += (rms - floor) * (1 - Math.exp(-dt / 230));
      return 0;
    }
    if (!burst && quiet >= 160 && rms - prior >= Math.max(.003, prior * .32)) burst = true;
    if (!burst) {
      quiet = 0;
      floor += (rms - floor) * (1 - Math.exp(-dt / 230));
      return 0;
    }
    return rms / threshold;
  };
}

// Before the retry a single continuous breath wins. The retry lets small, qualified breaths add up.
export function createBreathMeter() {
  let qualified = 0;
  let near = 0;
  let firstTry = null;
  let saved = 0;
  const result = { progress: 0, wind: 0, assisted: false, waiting: false };
  return {
    result,
    update(signal, dt, now) {
      near = signal > 0 ? near + dt : 0;
      if (near >= qualify && firstTry === null) firstTry = now - near;
      if (firstTry !== null && now - firstTry >= 3000) result.assisted = true;
      const active = result.assisted ? signal > 0 : signal >= 1;
      if (active) qualified += dt;
      else {
        if (qualified >= qualify) saved = result.assisted ? Math.min(goal, saved + qualified) : Math.max(saved, qualified);
        qualified = 0;
      }
      const current = qualified >= qualify ? qualified : 0;
      result.progress = Math.min(goal, result.assisted ? saved + current : Math.max(saved, current));
      result.wind = current ? Math.min(1, .1 + .36 * signal) : 0;
      result.waiting = firstTry !== null && !result.assisted;
      return result;
    },
  };
}

export function createMagicPlay({ state, render, navigate, speak, stopSpeech, toast, openAlbum }) {
  let scene = 'cloud';
  let requestedScene;
  let reward;
  let arrival, returningArrival, arrivalTimer;
  let idleUntil = 0;
  let meter = createBreathMeter();
  let classify = createAirflowGate();
  let micStatus = 'off';
  let input, context, wind, windGain, filter, source;
  let analysers = [];
  let frame = 0;
  let lastTime = 0;
  let generation = 0;
  let manualStart = null;
  let manualUntil = 0;
  let voice;
  let effect;
  let hintSpoken = false;
  const available = () => !document.hidden && state.device.powered && state.device.activated && !state.device.booting && !state.device.shuttingDown && !state.device.locked && !state.device.disabled && !state.device.limitReached && !state.overlay && !state.paywall;
  const playing = () => available() && state.mode === 'play-blow';
  const won = () => meter.result.progress >= goal;
  const volume = () => Math.min(1, Math.max(0, state.device.volume / 100));

  function stopVoice() {
    if (voice) { voice.onended = voice.onerror = null; voice.pause(); voice = null; }
    stopSpeech();
  }
  function say([name, text], done, allowed = playing) {
    stopVoice();
    if (!volume()) { done?.(); return; }
    const current = new Audio(asset(name));
    const token = generation;
    voice = current;
    current.volume = volume();
    current.onended = () => { if (voice === current) { voice = null; done?.(); } };
    const fallback = () => {
      if (token !== generation || voice !== current || !allowed()) return;
      voice = null;
      speak(text, done);
    };
    current.onerror = fallback;
    current.play().catch(fallback);
  }
  function stopEffect() {
    if (effect) { effect.onended = null; effect.pause(); }
    effect = null;
  }
  function playEffect(name, done) {
    stopEffect();
    if (!volume()) return;
    effect = new Audio(asset(name));
    effect.volume = volume() * .81;
    effect.onended = done || null;
    effect.play().catch(() => {});
  }
  function closeInput() {
    ++generation;
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
    manualStart = null;
    manualUntil = 0;
    input?.getTracks().forEach(track => { track.onended = null; track.stop(); });
    input = null;
    analysers = [];
    if (wind) { wind.stop(); wind.disconnect(); }
    wind = windGain = filter = null;
    source?.disconnect();
    source = null;
    context?.close().catch(() => {});
    context = null;
    micStatus = 'off';
  }
  function reset(sceneName) {
    clearTimeout(arrivalTimer);
    arrival = null;
    closeInput();
    stopVoice();
    stopEffect();
    scene = sceneName;
    reward = null;
    meter = createBreathMeter();
    classify = createAirflowGate();
    hintSpoken = false;
  }
  function armWind() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context ||= new AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
    if (wind) return;
    const buf = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const noise = buf.getChannelData(0);
    for (let i = 0; i < noise.length; ++i) noise[i] = Math.random() * 2 - 1;
    filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 630;
    filter.Q.value = .66;
    wind = context.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    windGain = context.createGain();
    windGain.gain.value = 0;
    wind.connect(filter).connect(windGain).connect(context.destination);
    wind.start();
  }
  function paint() {
    const { progress, wind: flow } = meter.result;
    document.querySelectorAll('#device-screen .pm-blow').forEach(panel => {
      panel.style.setProperty('--progress', progress / goal);
      panel.style.setProperty('--tilt', `${Math.round(flow * 25)}deg`);
      panel.style.setProperty('--wind', flow);
      panel.querySelector('progress').value = progress;
    });
  }
  function finish() {
    const assisted = meter.result.assisted;
    meter.result.wind = 0;
    closeInput();
    stopVoice();
    playEffect(scenes[scene].effect, () => {
      if (scene !== 'cloud' && playing() && won()) playEffect('chime');
    });
    navigator.vibrate?.(55);
    if (scene === 'flower') {
      const visited = readCompanion().seedTravels;
      const friend = ipFriends.find(item => !visited.includes(item.id)) || ipFriends[Math.floor(Math.random() * ipFriends.length)];
      reward = recordSeedTravel(friend.id);
      arrivalTimer = setTimeout(() => {
        if (!playing()) return;
        arrival = { friend, reward };
        speak(friend.greeting, undefined, { pitch: friend.pitch, rate: friend.rate });
        render();
      }, 1100);
    } else {
      reward = recordBlowCompletion(scene);
      say(assisted && scene === 'cloud' ? ['win2', '你看，这一小口也吹出彩虹啦！'] : scenes[scene].win);
    }
    render();
  }
  function readPressure() {
    let peak = 0;
    for (const { analyser, samples } of analysers) {
      analyser.getFloatTimeDomainData(samples);
      let energy = 0;
      for (const value of samples) energy += value * value;
      peak = Math.max(peak, Math.sqrt(energy / samples.length));
    }
    return peak;
  }
  function advance(now) {
    frame = 0;
    if (!playing() || won()) { closeInput(); return; }
    const dt = lastTime ? Math.min(100, now - lastTime) : 0;
    lastTime = now;
    if (manualStart !== null && manualUntil && now >= manualUntil) manualStart = null;
    const signal = manualStart !== null ? 1.08 + Math.min(1.2, (now - manualStart) / 1050) : analysers.length && !voice ? classify(readPressure(), dt) : 0;
    const assisted = meter.result.assisted;
    const value = meter.update(signal, dt, now);
    if (windGain) {
      filter.frequency.setTargetAtTime(540 + 900 * value.wind, context.currentTime, .07);
      windGain.gain.setTargetAtTime(.22 * value.wind * volume(), context.currentTime, .045);
    }
    if (won()) return finish();
    if (value.assisted && !hintSpoken && !signal) {
      hintSpoken = true;
      say(scene === 'cloud' ? ['retry', '再用力吹一小口，乌云马上就跑掉啦！'] : ['more', '再轻轻吹一小口，就快好啦！']);
    }
    if (value.assisted !== assisted) render();
    paint();
    if (manualStart !== null || analysers.length || value.waiting) frame = requestAnimationFrame(advance);
    else lastTime = 0;
  }
  const animate = () => { if (!frame) frame = requestAnimationFrame(advance); };

  async function mic() {
    if (!playing() || won() || micStatus === 'ready' || micStatus === 'pending') return;
    const token = generation;
    micStatus = 'pending';
    stopVoice();
    render();
    try {
      armWind();
      if (!context || !navigator.mediaDevices?.getUserMedia) throw Error('No audio input');
      const capture = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: { ideal: 2 }, echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
      if (generation !== token || !playing() || won()) {
        capture.getTracks().forEach(track => track.stop());
        if (generation === token) closeInput();
        return;
      }
      input = capture;
      source = context.createMediaStreamSource(input);
      const count = Math.min(2, input.getAudioTracks()[0]?.getSettings?.().channelCount || 1);
      const splitter = context.createChannelSplitter(count);
      source.connect(splitter);
      analysers = Array.from({ length: count }, (_, channel) => {
        const analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        splitter.connect(analyser, channel);
        return { analyser, samples: new Float32Array(analyser.fftSize) };
      });
      for (const track of input.getAudioTracks()) track.onended = () => {
        if (generation !== token) return;
        closeInput(); micStatus = 'unavailable'; render();
      };
      classify = createAirflowGate();
      micStatus = 'ready';
      animate();
    } catch {
      if (generation !== token) return;
      closeInput();
      micStatus = 'unavailable';
    }
    render();
  }
  function simulate(once) {
    if (!playing() || won()) return;
    if (micStatus === 'pending') closeInput();
    stopVoice();
    try { armWind(); } catch { /* The same gesture still animates when audio output is unavailable. */ }
    manualStart = performance.now();
    manualUntil = once ? manualStart + 1660 : 0;
    animate();
  }
  function start(next) {
    reset(next);
    if (scene === 'cloud') playEffect('rumble');
    const token = generation;
    say(scenes[scene].prompt, async () => {
      // A previously granted mic can open after the guide without echoing its prompt or showing a new permission dialog.
      try {
        const permission = await navigator.permissions?.query({ name: 'microphone' });
        if (permission?.state === 'granted' && generation === token && playing() && !won()) mic();
      } catch { /* Other browsers use the existing explicit microphone button. */ }
    });
  }
  function openScene(next = 'cloud') {
    if (!Object.hasOwn(scenes, next) || !available()) return false;
    idleUntil = 0;
    returningArrival = null;
    if (state.mode === 'play-blow') { start(next); render(); }
    else { requestedScene = next; navigate('play-blow'); }
    return true;
  }
  function view(mode) {
    if (mode !== 'play-blow') return '';
    if (arrival) {
      const { friend, reward } = arrival;
      const againBtn = '<button type="button" class="utility-action-right" data-action="magic-again" aria-label="再吹一颗种子" title="再吹一颗种子">↻</button>';
      return `<section class="pm-panel pm-flower pm-arrival">
        ${renderScreenHeader(friend.homeland, { rightHtml: againBtn })}
        <button type="button" class="pm-friend-hero" data-action="magic-replay-letter" aria-label="重听${friend.name}的来信">
          <span class="pm-friend-icon" aria-hidden="true">${friend.icon}</span>
          ${reward.newlyUnlocked ? '<span class="pm-new-tag">✨ 新家园</span>' : ''}
          <i class="pm-friend-audio" aria-hidden="true">🔊</i>
        </button>
        <div class="pm-trip-badges"><span>${friend.name}</span><span>❤️ +${reward.pointsDelta}</span><span>⚡ +${reward.energyDelta}</span></div>
        <div class="pm-arrival-actions">
          ${btn('open-album', '▶ 听故事', 'pm-primary')}
          ${btn('invite-guest', '请它做客')}
        </div>
      </section>`;
    }
    const text = scenes[scene];
    const { progress, wind: flow, assisted } = meter.result;
    const done = won();
    const tip = done ? text.win[1] : assisted ? '再吹一小口！' : micStatus === 'ready' ? '轻轻吹口气吧' : '吹口气，变魔法！';
    const swapBtn = '<button type="button" class="utility-action-right" data-action="magic-object" aria-label="换个魔法" title="换个魔法">✨</button>';
    return `<section class="pm-panel pm-blow pm-${scene}${done ? ' pm-won' : ''}" style="--progress:${progress / goal};--tilt:${flow * 25}deg;--wind:${flow}">
      ${renderScreenHeader(text.title, { rightHtml: swapBtn })}<div class="pm-art" aria-hidden="true">${art(scene, done)}</div>
      <p class="pm-tip" role="status">${tip}${reward ? `<small>❤️ +${reward.pointsDelta} · ⚡ +${reward.energyDelta}</small>` : ''}</p>
      <progress value="${progress}" max="${goal}" aria-label="吹气进度"></progress>
      <div class="pm-actions">${done ? btn('again','再玩一次','pm-primary') : `${btn('mic',micStatus === 'pending' ? '准备中…' : micStatus === 'ready' ? '🎤 吹吧' : '🎤 吹口气','pm-primary')}${btn('demo','💨 帮我吹')}`}</div>
    </section>`;
  }
  function action(name) {
    if (!available()) return false;
    if (name === 'magic-hint' && idleUntil > Date.now() && state.mode === 'home') return openScene('flower');
    if (!playing()) return false;
    if (name === 'magic-open-album' && arrival) {
      returningArrival = arrival;
      openAlbum(arrival.friend.albumId);
    } else if (name === 'magic-replay-letter' && arrival) {
      const { friend } = arrival;
      speak(friend.greeting, undefined, { pitch: friend.pitch, rate: friend.rate });
    } else if (name === 'magic-invite-guest' && arrival) {
      const { friend } = arrival;
      setActiveGuest(friend.id);
      navigate('home');
      toast(`已请${friend.name}来做客！`);
    } else if (name === 'magic-mic') mic();
    else if (name === 'magic-demo') simulate(true);
    else if (name === 'magic-again') openScene(scene);
    else if (name === 'magic-object') {
      const names = Object.keys(scenes);
      openScene(names[(names.indexOf(scene) + 1) % names.length]);
    } else return false;
    return true;
  }
  function dismissHint() {
    if (!idleUntil) return;
    idleUntil = 0;
    stopVoice();
  }
  return {
    openScene, action, view,
    syncRoute() {
      if (!['play-blow', 'album', 'play-theatre'].includes(state.mode)) returningArrival = null;
    },
    enter(mode) {
      if (mode !== 'play-blow') return;
      if (returningArrival && !requestedScene) {
        reset('flower');
        arrival = returningArrival;
        meter.result.progress = goal;
        returningArrival = null;
      } else start(requestedScene || 'cloud');
      requestedScene = null;
    },
    leave(mode) {
      if (mode === 'home') dismissHint();
      if (mode !== 'play-blow') return;
      if (state.mode === 'play-blow' && arrival) returningArrival = arrival;
      reset(scene);
    },
    key(key, phase) {
      if (!available() || key !== 'A') return false;
      if (state.mode === 'home') return phase === 'press' && action('magic-hint');
      if (!playing()) return false;
      if (phase === 'press') { if (won()) openScene(scene); else simulate(false); }
      else if (manualStart !== null) { manualStart = null; animate(); }
      return true;
    },
    offerIdle() {
      if (!available() || state.mode !== 'home' || idleUntil) return false;
      idleUntil = Date.now() + 10000;
      say(scenes.flower.prompt, undefined, () => available() && state.mode === 'home' && idleUntil > Date.now());
      render();
      return true;
    },
    dismissHint,
    tick() {
      if (idleUntil && (Date.now() >= idleUntil || !available() || state.mode !== 'home')) { dismissHint(); render(); }
    },
    homeHint() {
      return idleUntil > Date.now() && state.mode === 'home' && available() ? '<button type="button" data-action="magic-hint" class="pm-home-hint">🌱 吹种子去旅行</button>' : '';
    },
  };
}
