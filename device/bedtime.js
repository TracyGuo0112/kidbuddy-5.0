import { createVoiceOutput } from './voice-output.js';

const dimDuration = 30000;
const gentleVolume = 26;

export function createBedtime({ state, sleepDisplay, render, startPlayback, syncAudio, finishPlayback, completed, announce, hasTrackAudio = () => true }) {
  const greeting = createVoiceOutput(() => Math.min(state.device.volume, 32));

  function begin(albumId, episodeId, minutes, duration) {
    cancel();
    state.listeningSession = {
      albumId, episodeId, remaining: minutes * 60, introVisible: true, startedAt: Date.now(), greetingActive: true,
      volumeFadeSeconds: Math.min(20, Math.max(4, (duration || 30) / 2)),
      originalVolume: state.device.volume, appliedVolume: state.device.volume, playedSeconds: 0,
    };
    const session = state.listeningSession;
    greeting.speak('晚安啦宝贝，闭上眼睛，波波陪你听着故事慢慢睡着哦。', () => {
      if (state.listeningSession !== session) return;
      session.greetingActive = false;
      session.readyToPlay = true;
      startWhenReady(session);
    }, 'goodnight');
    announce('晚安啦，波波陪你听故事');
    render();
  }

  function suspendGreeting() {
    const session = state.listeningSession;
    if (!session?.greetingActive) return;
    greeting.stop();
    session.greetingActive = false;
    session.readyToPlay = true;
  }

  function cancel() {
    const session = state.listeningSession;
    if (!session) return;
    clearInterval(session.ramp);
    greeting.stop();
    if (state.device.volume === session.appliedVolume) {
      state.device.volume = session.originalVolume;
      syncAudio();
    }
    state.listeningSession = null;
  }

  function setLevel(session, level) {
    session.appliedVolume = state.device.volume = Math.round(level);
    syncAudio();
  }

  function startWhenReady(session) {
    if (session.readyToPlay && !session.ramp && !state.overlay && !state.device.disabled && !state.device.limitReached) {
      session.readyToPlay = false;
      startPlayback();
    }
  }

  function dimFactor() {
    const session = state.listeningSession;
    return session?.introVisible ? Math.max(0, 1 - (Date.now() - session.startedAt) / dimDuration) : 1;
  }

  function leaveIntro() {
    if (!state.listeningSession?.introVisible) return false;
    state.listeningSession.introVisible = false;
    render();
    return true;
  }

  function end(natural = false) {
    const session = state.listeningSession;
    if (!session || session.ramp || session.finished) return;
    const volume = state.device.volume;
    const start = Date.now();
    session.ramp = setInterval(() => {
      if (state.overlay || state.device.disabled || !state.device.powered) return;
      const progress = Math.min(1, (Date.now() - start) / 3000);
      setLevel(session, volume * (1 - progress));
      if (progress < 1) return;
      if (session.finished) return;
      session.finished = true;
      clearInterval(session.ramp);
      session.ramp = null;
      if (!session.audioStopped) {
        session.audioStopped = true;
        finishPlayback(session.albumId);
      }
      if (natural) {
        session.introVisible = false;
        sleepDisplay();
      }
      const reward = natural && session.playedSeconds > 0;
      cancel();
      if (reward) completed();
      render();
    }, 150);
  }

  function tick() {
    const session = state.listeningSession;
    if (!session || state.overlay || state.paywall || !state.device.powered || state.device.disabled || state.device.limitReached) return;
    startWhenReady(session);
    if (session.introVisible) {
      const factor = dimFactor();
      if (factor === 0) {
        session.introVisible = false;
        sleepDisplay();
      } else {
        const brightness = .35 + state.device.brightness * .0065;
        document.querySelectorAll('.round-screen[data-mode="bedtime"]').forEach(screen => { screen.style.filter = `brightness(${factor * brightness})`; });
      }
    }
    if (!state.players.album.playing || !hasTrackAudio() || session.ramp) return;
    session.playedSeconds += 1;
    if (state.device.volume !== session.appliedVolume) {
      // A child or parent can still set the desired level during a bedtime session.
      session.originalVolume = session.appliedVolume = state.device.volume;
      session.volumeOverridden = true;
    }
    if (!session.volumeOverridden) {
      const target = Math.min(session.originalVolume, gentleVolume);
      setLevel(session, target + (session.originalVolume - target) * Math.max(0, 1 - session.playedSeconds / session.volumeFadeSeconds));
    }
    session.remaining -= 1;
    if (session.remaining <= 0) end(true);
  }

  return { begin, cancel, end, tick, dimFactor, leaveIntro, suspendGreeting };
}
