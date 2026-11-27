import { finishMoment, readCompanion, releaseCollectionMoments, stageProgress, visitCompanion } from './companion-progress.js';
import { companionGreeting, companionStages } from './companion-view.js';
import { soundCards } from './sound-cards.js';
import { createNarrator } from './narration.js';
import { isQuietHours } from './weather-environment.js';

const ceremonyArt = { 2: 'good-partner', 3: 'good-partner', 4: 'good-partner', 5: 'best-friend' };
const secretBaseScript = '欢迎来到波波的秘密基地！这里藏着我收集的所有小秘密：下雨时树叶沙沙唱歌，夜晚星星轻轻眨眼。谢谢你陪我一起听故事、去花园玩，你是我超棒的好搭档！';

export function createCompanionMoments({ state, render, childName, previousStory, lastPlayedAt, hasHomeGreeting }) {
  const narrator = createNarrator(() => state.device.volume);
  const story = new Audio('./assets/companion/star-letter.m4a');
  story.preload = 'none';
  let active = null;
  let deadline;
  let greetingTimer;
  let welcomeDeadline;
  let playingStoryId = null;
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
    return !Object.values(state.players).some(player => player.playing) && !playingStoryId;
  }

  function stopStory() {
    if (!story.paused) story.pause();
    if (story.currentTime) story.currentTime = 0;
    if (playingStoryId === 'secret-base') narrator.stopSpeech();
    playingStoryId = null;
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
    if (!active && !playingStoryId) narrator.stopSpeech();
    welcome = false;
  }

  function sync() {
    const visible = state.device.powered && !state.device.booting && !state.device.shuttingDown && state.device.activated;
    const available = visible && !state.device.locked;
    const justWoke = visible && !oldVisible || available && !eligibleWake;
    const changedPage = state.mode !== oldMode;
    const progression = readCompanion();
    const sp = stageProgress(progression);
    oldVisible = visible;
    eligibleWake = available;
    oldMode = state.mode;

    if (changedPage && ['bobo-growth', 'sound-collection'].includes(state.mode) && available) releaseCollectionMoments();
    if (state.mode !== 'companion-story' || !eligible()) {
      if (playingStoryId) stopStory();
    } else story.volume = state.device.volume / 100;

    if (!visible || state.overlay || state.paywall || state.listeningSession || state.call.state !== 'idle' || !['home', 'lock'].includes(state.mode)) clearWelcome();
    if (justWoke && ['home', 'lock'].includes(state.mode) && !state.overlay && !state.listeningSession && !document.hidden) {
      const missed = visitCompanion(lastPlayedAt());
      if (missed || available && !welcome && speakingAllowed() && eligible()) {
        const name = childName();
        const title = previousStory();
        const message = missed
          ? (sp.recovering
              ? (name ? name + '，' : '') + '好久不见，我们有点生疏啦！陪我玩一会儿，很快就能变回好伙伴哦。'
              : (name ? name + '，' : '') + '好想你呀！' + (title ? '还记得我们一起听的《' + title + '》吗？' : '今天也一起去听故事吧。'))
          : companionGreeting(sp.stage, name, title, { recovering: sp.recovering });
        if (missed) welcome = true;
        clearTimeout(greetingTimer);
        greetingTimer = setTimeout(() => {
          if (isQuietHours() || (!missed && (!eligible() || hasHomeGreeting?.())) || !speakingAllowed() || active) return;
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
      if (!welcome && !playingStoryId) narrator.stopSpeech();
      return;
    }
    const next = readCompanion().moments.find(moment => !moment.deferred && (moment.stage || soundCards.some(card => card.id === moment.card)));
    if (!next) { stopMoment(); return; }
    if (active?.id === next.id) return;
    stopMoment();
    clearWelcome();
    active = next;
    const card = soundCards.find(item => item.id === next.card);
    const stageName = next.stage ? companionStages[next.stage - 1] : '';
    const message = next.stage
      ? (next.stage >= 5
          ? '太棒啦！我们成为超级铁哥们啦！以后永远都不会生疏哦！'
          : '太棒啦！我们成为' + stageName + '啦！')
      : '你发现了' + card.title + '的声音！';
    if (speakingAllowed()) narrator.speak(message);
    deadline = setTimeout(dismiss, 3400);
  }

  function markup() {
    if (!active) return '';
    const card = soundCards.find(item => item.id === active.card);
    const art = active.stage ? (ceremonyArt[active.stage] || 'good-partner') : card.id === 'frog' ? 'new-frog' : 'new-card';
    const stageName = active.stage ? companionStages[active.stage - 1] : '';
    const label = active.stage ? `Lv.${active.stage} ${stageName}` : '新声音，' + card.title;
    const badge = active.stage
      ? `<span class="ceremony-stage-pill">Lv.${active.stage} ${stageName}${active.stage >= 5 ? ' · 永久保级' : ''}</span>`
      : '';
    const cardContent = card && card.id !== 'frog' ? `<span class="ceremony-card"><b>${card.symbol}</b><strong>${card.title}</strong></span>` : '';
    return `<button class="bond-ceremony" type="button" data-action="dismiss-companion" aria-label="${label}，轻点跳过"><img src="./assets/companion/${art}.webp" alt=""><span class="ceremony-glint" aria-hidden="true">✦</span>${badge}${cardContent}</button>`;
  }

  async function toggleStory(storyId = 'star-letter') {
    const progress = readCompanion();
    if (state.mode !== 'companion-story' || !eligible()) return;
    if (storyId === 'secret-base' && progress.highestStage < 3) return;
    if (storyId === 'star-letter' && progress.highestStage < 5) return;
    if (playingStoryId === storyId) {
      stopStory();
      render();
      return;
    }
    stopStory();
    if (storyId === 'secret-base') {
      playingStoryId = 'secret-base';
      render();
      narrator.speak(secretBaseScript, () => {
        if (playingStoryId === 'secret-base') {
          playingStoryId = null;
          render();
        }
      });
      return;
    }
    narrator.stopSpeech();
    story.volume = state.device.volume / 100;
    try {
      await story.play();
      playingStoryId = story.paused ? null : 'star-letter';
    } catch {
      playingStoryId = null;
    }
    render();
  }

  story.addEventListener('ended', () => {
    if (playingStoryId === 'star-letter') playingStoryId = null;
    render();
  });

  return {
    sync,
    dismiss,
    markup,
    toggleStory,
    get active() { return Boolean(active); },
    get listening() { return Boolean(playingStoryId); },
    get playingStoryId() { return playingStoryId; },
    get welcome() { return welcome; },
  };
}
