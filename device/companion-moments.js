import { finishMoment, intimacyStage, readCompanion, releaseCollectionMoments, visitCompanion } from './companion-progress.js';
import { companionGreeting, companionStages } from './companion-view.js';
import { soundCards } from './sound-cards.js';
import { createNarrator } from './narration.js';

const ceremonyArt = { 2: 'good-partner', 3: 'best-friend' };

export function createCompanionMoments({ state, render, childName, previousStory, lastPlayedAt, hasHomeGreeting }) {
  const narrator = createNarrator(() => state.device.volume);
  const story = new Audio('./assets/companion/star-letter.m4a');
  story.preload = 'none';
  let active = null;
  let deadline;
  let greetingTimer;
  let welcomeDeadline;
  let listening = false;
  let eligibleWake = false;
  let welcome = false;
  let oldMode;
  let oldVisible = false;

  function eligible() {
    return !document.hidden && state.device.powered && state.device.activated && !state.device.booting && !state.device.shuttingDown
      && !state.device.locked && !state.device.disabled && !state.device.limitReached && !state.device.fading
      && !state.overlay && !state.paywall && !state.listeningSession && !state.voicePlaying && state.call.state === 'idle'
      && !['boot', 'off', 'bind', 'camera'].includes(state.mode)
      && !['recording', 'thinking', 'speaking', 'announcing'].includes(state.chat);
  }

  function speakingAllowed() {
    return !Object.values(state.players).some(player => player.playing) && !listening;
  }

  function stopMoment() {
    clearTimeout(deadline);
    if (active) narrator.stopSpeech();
    active = null;
  }

  function dismiss() {
    if (!active) return false;
    finishMoment(active.id);
    stopMoment();
    render();
    return true;
  }

  function clearWelcome() {
    clearTimeout(greetingTimer);
    clearTimeout(welcomeDeadline);
    if (!active) narrator.stopSpeech();
    welcome = false;
  }

  function sync() {
    const visible = state.device.powered && !state.device.booting && !state.device.shuttingDown && state.device.activated;
    const available = visible && !state.device.locked;
    const justWoke = visible && !oldVisible || available && !eligibleWake;
    const changedPage = state.mode !== oldMode;
    const progression = readCompanion();
    oldVisible = visible;
    eligibleWake = available;
    oldMode = state.mode;

    if (changedPage && ['bobo-growth', 'sound-collection'].includes(state.mode) && available) releaseCollectionMoments();
    if (state.mode !== 'companion-story' || !eligible()) {
      if (!story.paused) story.pause();
      if (state.mode !== 'companion-story' && story.currentTime) story.currentTime = 0;
      listening = false;
    } else story.volume = state.device.volume / 100;

    if (!visible || state.overlay || state.paywall || state.listeningSession || state.call.state !== 'idle' || !['home', 'lock'].includes(state.mode)) clearWelcome();
    if (justWoke && ['home', 'lock'].includes(state.mode) && !state.overlay && !state.listeningSession && !document.hidden) {
      const missed = visitCompanion(lastPlayedAt());
      if (missed || available && !welcome && speakingAllowed() && eligible()) {
        const name = childName();
        const title = previousStory();
        const message = missed ? (name ? name + '，' : '') + '好想你呀！' + (title ? '还记得我们一起听的《' + title + '》吗？' : '今天也一起去听故事吧。')
          : companionGreeting(intimacyStage(progression.points), name, title);
        if (missed) welcome = true;
        clearTimeout(greetingTimer);
        greetingTimer = setTimeout(() => {
          if ((!missed && (!eligible() || hasHomeGreeting?.())) || !speakingAllowed() || active) return;
          narrator.speak(message);
        }, 300);
        if (missed) {
          clearTimeout(welcomeDeadline);
          welcomeDeadline = setTimeout(() => { clearWelcome(); render(); }, 10000);
        }
      }
    }

    if (!eligible()) {
      stopMoment();
      if (!welcome) narrator.stopSpeech();
      return;
    }
    const next = readCompanion().moments.find(moment => !moment.deferred && (moment.stage || soundCards.some(card => card.id === moment.card)));
    if (!next) { stopMoment(); return; }
    if (active?.id === next.id) return;
    stopMoment();
    clearWelcome();
    active = next;
    const card = soundCards.find(item => item.id === next.card);
    const message = next.stage ? '太棒啦！我们成为' + companionStages[next.stage - 1] + '啦！' : '你发现了' + card.title + '的声音！';
    if (speakingAllowed()) narrator.speak(message);
    deadline = setTimeout(dismiss, 3000);
  }

  function markup() {
    if (!active) return '';
    const card = soundCards.find(item => item.id === active.card);
    const art = active.stage ? ceremonyArt[active.stage] : card.id === 'frog' ? 'new-frog' : 'new-card';
    const label = active.stage ? companionStages[active.stage - 1] : '新声音，' + card.title;
    const cardContent = card && card.id !== 'frog' ? `<span class="ceremony-card"><b>${card.symbol}</b><strong>${card.title}</strong></span>` : '';
    return `<button class="bond-ceremony" type="button" data-action="dismiss-companion" aria-label="${label}，轻点跳过"><img src="./assets/companion/${art}.webp" alt=""><span class="ceremony-glint" aria-hidden="true">✦</span>${cardContent}</button>`;
  }

  async function toggleStory() {
    if (state.mode !== 'companion-story' || !eligible() || intimacyStage(readCompanion().points) < 3) return;
    if (listening) { story.pause(); listening = false; }
    else {
      narrator.stopSpeech();
      story.volume = state.device.volume / 100;
      try { await story.play(); listening = !story.paused; }
      catch { listening = false; }
    }
    render();
  }
  story.addEventListener('ended', () => { listening = false; render(); });
  return { sync, dismiss, markup, toggleStory, get active() { return Boolean(active); }, get listening() { return listening; }, get welcome() { return welcome; } };
}
