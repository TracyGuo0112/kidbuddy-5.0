import { readCompanion, recordSeedTravel, setActiveGuest } from '../shared/growth-ledger.js';
import { ipFriends, renderIpAvatar } from '../shared/ip-friends.js';
import { renderScreenHeader } from './utility-view.js';

const seedScene = {
  title: '种子旅行',
  prompt: ['flower', '吹口气，送小种子去旅行！'],
  win: ['seedwin', '小种子，出发啦！'],
  effect: 'seeds',
};
const goal = 1500;
const qualify = 500;
const asset = name => `./assets/blow-magic/${name}.m4a`;
const btn = (action, label, style = '') => `<button type="button" class="${style}" data-action="magic-${action}">${label}</button>`;
const seeds = Array.from({ length: 15 }, (_, i) => `<i style="--a:${i * 24}deg;--i:${i}"></i>`).join('');
const seedArt = () => `<span class="pm-plant"></span><span class="pm-seeds">${seeds}</span>`;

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
  let reward;
  let arrival, returningArrival, arrivalTimer;
  let idleUntil = 0;
  let meter = createBreathMeter();
  let classify = createAirflowGate();
  let micStatus = 'off';
  let heldBy = null;
  let input, context, wind, windGain, filter, source;
  let analysers = [];
  let frame = 0;
  let lastTime = 0;
  let generation = 0;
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
  function reset() {
    heldBy = null;
    clearTimeout(arrivalTimer);
    arrival = null;
    closeInput();
    stopVoice();
    stopEffect();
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
    heldBy = null;
    meter.result.wind = 0;
    closeInput();
    stopVoice();
    playEffect(seedScene.effect, () => {
      if (playing() && won()) playEffect('chime');
    });
    navigator.vibrate?.(55);
    const visited = readCompanion().seedTravels;
    const friend = ipFriends.find(item => !visited.includes(item.id)) || ipFriends[Math.floor(Math.random() * ipFriends.length)];
    reward = recordSeedTravel(friend.id, { online: Boolean(state.device.network) });
    arrivalTimer = setTimeout(() => {
      if (!playing()) return;
      arrival = { friend, reward };
      speak(friend.greeting, undefined, { rate: friend.rate });
      render();
    }, 1100);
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
    const signal = heldBy !== null ? 2 : analysers.length && !voice ? classify(readPressure(), dt) : 0;
    const assisted = meter.result.assisted;
    const value = meter.update(signal, dt, now);
    if (windGain) {
      filter.frequency.setTargetAtTime(540 + 900 * value.wind, context.currentTime, .07);
      windGain.gain.setTargetAtTime(.22 * value.wind * volume(), context.currentTime, .045);
    }
    if (won()) return finish();
    if (value.assisted && !hintSpoken && !signal) {
      hintSpoken = true;
      say(['more', '再轻轻吹一小口，小种子就飞起来啦！']);
    }
    if (value.assisted !== assisted) render();
    paint();
    if (heldBy !== null || analysers.length || value.waiting) frame = requestAnimationFrame(advance);
    else lastTime = 0;
  }
  const animate = () => { if (!frame) frame = requestAnimationFrame(advance); };

  function holdWind(id) {
    if (!playing() || won() || heldBy !== null) return;
    heldBy = id;
    animate();
  }
  function releaseWind(id) {
    if (heldBy === id) heldBy = null;
  }
  // The round screen is re-rendered when microphone permission resolves mid-press.
  document.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !event.target.closest('.pm-simulate')) return;
    event.target.closest('.round-screen').setPointerCapture(event.pointerId);
    holdWind(event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(type, event => releaseWind(event.pointerId));
  }
  document.addEventListener('keydown', event => {
    if (!event.target.matches('.pm-simulate') || !['Space', 'Enter'].includes(event.code)) return;
    event.preventDefault();
    if (!event.repeat) holdWind(event.code);
  });
  window.addEventListener('keyup', event => releaseWind(event.code));
  window.addEventListener('blur', () => { heldBy = null; });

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
        closeInput(); micStatus = 'unavailable';
        if (heldBy !== null) animate();
        render();
      };
      classify = createAirflowGate();
      micStatus = 'ready';
      animate();
    } catch {
      if (generation !== token) return;
      closeInput();
      micStatus = 'unavailable';
      if (heldBy !== null) animate();
    }
    render();
  }
  function start() {
    reset();
    const token = generation;
    say(seedScene.prompt, () => {
      if (generation === token && playing() && !won()) mic();
    });
  }
  function openScene() {
    if (!available()) return false;
    idleUntil = 0;
    returningArrival = null;
    if (state.mode === 'play-blow') { start(); render(); }
    else navigate('play-blow');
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
          ${renderIpAvatar(friend, 'pm-friend-avatar')}
          ${reward.newlyUnlocked ? '<span class="pm-new-tag">✨ 新朋友</span>' : ''}
          <i class="pm-friend-audio" aria-hidden="true">🔊</i>
        </button>
        <div class="pm-trip-badges"><span>${friend.name}</span>${reward.energyDelta > 0 ? `<span>⚡ +${reward.energyDelta}</span>` : ''}</div>
        <div class="pm-arrival-actions">
          ${btn('open-album', '▶ 听故事', 'pm-primary')}
          ${btn('invite-guest', '请它做客')}
        </div>
      </section>`;
    }
    const { progress, wind: flow, assisted } = meter.result;
    const done = won();
    const tip = done
      ? seedScene.win[1]
      : micStatus === 'unavailable'
        ? '麦克风暂时打不开'
        : assisted
          ? '再轻轻吹一小口！'
          : micStatus === 'ready'
            ? '对着麦克风吹口气吧'
            : '吹口气，送小种子去旅行！';
    const actionHtml = done
      ? btn('again', '再吹一颗', 'pm-primary')
      : micStatus === 'ready'
        ? '<span class="pm-mic-live">🎤 正在感应吹气…</span>'
        : micStatus === 'pending'
          ? '<span class="pm-mic-live">🎤 正在打开麦克风…</span>'
          : btn('mic', micStatus === 'unavailable' ? '重新打开麦克风' : '🎤 打开麦克风吹气', 'pm-primary');
    return `<section class="pm-panel pm-blow pm-flower${done ? ' pm-won' : ''}" style="--progress:${progress / goal};--tilt:${flow * 25}deg;--wind:${flow}">
      ${renderScreenHeader(seedScene.title)}<div class="pm-art" aria-hidden="true">${seedArt()}</div>
      <p class="pm-tip" role="status">${tip}${reward?.energyDelta > 0 ? `<small>⚡ +${reward.energyDelta} 能量</small>` : ''}</p>
      <progress value="${progress}" max="${goal}" aria-label="吹气进度"></progress>
      <div class="pm-actions">${actionHtml}${done ? '' : '<button type="button" class="pm-simulate">💨 按住模拟吹气</button>'}</div>
    </section>`;
  }
  function action(name) {
    if (!available()) return false;
    if (name === 'magic-hint' && idleUntil > Date.now() && state.mode === 'home') return openScene();
    if (!playing()) return false;
    if (name === 'magic-open-album' && arrival) {
      returningArrival = arrival;
      openAlbum(arrival.friend.albumId);
    } else if (name === 'magic-replay-letter' && arrival) {
      const { friend } = arrival;
      speak(friend.greeting, undefined, { rate: friend.rate });
    } else if (name === 'magic-invite-guest' && arrival) {
      const { friend } = arrival;
      setActiveGuest(friend.id);
      navigate('home');
      toast(`已请${friend.name}来做客！`);
    } else if (name === 'magic-mic') mic();
    else if (name === 'magic-again') openScene();
    else return false;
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
      if (!['play-blow', 'album'].includes(state.mode)) returningArrival = null;
    },
    enter(mode) {
      if (mode !== 'play-blow') return;
      if (returningArrival) {
        reset();
        arrival = returningArrival;
        meter.result.progress = goal;
        returningArrival = null;
      } else start();
    },
    leave(mode) {
      if (mode === 'home') dismissHint();
      if (mode !== 'play-blow') return;
      if (state.mode === 'play-blow' && arrival) returningArrival = arrival;
      reset();
    },
    key() {
      return false;
    },
    offerIdle() {
      if (!available() || state.mode !== 'home' || idleUntil) return false;
      idleUntil = Date.now() + 10000;
      say(seedScene.prompt, undefined, () => available() && state.mode === 'home' && idleUntil > Date.now());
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
