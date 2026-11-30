import { createHardwarePress } from './hardware-press.js';
import { appendVoiceMessage, readVoiceThread } from '../shared/voice-thread.js';
import { normalizeAgeGroup } from './config.js';
import { stepQuickLevel, quickLevelLabel } from './quick-levels.js';
import { guardDate, hasReachedDailyLimit, isDailyLimit, rememberCameraDiscovery, rememberSosEvent, saveGuardUsage } from '../shared/guard-activity.js';
import { recordCameraDiscovery, syncCompanionAtlas } from '../shared/growth-ledger.js';
import { beanAlbumEnabled, syncBeans } from '../shared/sound-bean.js';
import { cameraItems } from './camera-art.js';
import { createLiveCamera } from './live-camera.js';
import { createNarrator } from './narration.js';
import { deviceWhitelistKey, normalizeWhitelist, writeWhitelist } from '../shared/content-whitelist.js';
import { commandNameOf } from '../shared/protocol.js';
import { deviceScheduleKey, normalizeSchedule, writeSchedule } from '../shared/listening-schedule.js';
import { currentFocusSlot, deviceFocusKey, writeFocusPlan } from '../shared/focus-plan.js';
import { deviceAgeGroupKey, deviceControlsKey, saveControl } from '../shared/device-controls.js';
import { firmwareLatestVersion, firmwareVersionKey } from '../shared/demo-version.js';
import { familyMemberLimit, normalizeFamilyMembers } from '../shared/family-members.js';
import { readDevicePreferences } from '../shared/device-preferences.js';
import { readFamilySetup } from '../shared/demo-reset.js';

export function createSystemController({ state, render, syncModeControls, announce, postReview, pausePlayers,
  voice, clearHold, resetChatSession, goBack, cancelStoryReturn, onSettingsClose, onPlayB, loadAudio,
  startBedtime, endListening, leaveBedtimeIntro, openStories, onCameraAsk, onCameraStory, onCameraPracticeWord, onWhitelistChange,
  onFirstMeetTalk, onFirstMeetDone, onSosLocationRefresh, getLocationName, playVoiceMessage, stopVoicePlayback, cancelVoiceInboxRecording }) {
  const timers = new Map();
  const cameraNarrator = createNarrator(() => state.device.volume);
  const bindNarrator = createNarrator(() => state.device.volume);
  const camera = createLiveCamera(() => {
    state.camera.feed = camera.kind;
    queueMicrotask(() => { if (state.mode === 'camera' && !document.hidden) render(); });
  });
  let quickSwipe;
  const quickDirection = { volume: 1, brightness: 1 };
  const pressedKeys = new Map();
  let sosChord;
  const stop = (key) => { clearTimeout(timers.get(key)); timers.delete(key); };
  const later = (key, delay, effect) => {
    stop(key);
    const timer = setTimeout(() => { if (timers.get(key) !== timer) return; timers.delete(key); effect(); }, delay);
    timers.set(key, timer);
  };
  const stopAll = () => { for (const key of timers.keys()) stop(key); bindNarrator.stopSpeech(); };
  const refresh = (options) => { syncModeControls(); render(options); };
  const activity = () => { state.device.lastActivity = Date.now(); };
  const updating = () => state.overlay?.type === 'ota' && ['downloading', 'done'].includes(state.overlay.payload.phase);
  const canOpenSettings = () => state.device.powered && !state.device.locked && !state.overlay && !state.paywall && state.mode !== 'bind';
  const restrictionNotice = () => state.device.disabled ? '现在在上课哦，下课再聊' : state.device.limitReached ? '今天的使用时间到啦，明天再玩吧' : '';
  const unavailable = ({ allowRestricted = false, allowLocked = false } = {}) => !state.device.powered || (!allowLocked && state.device.locked) || state.mode === 'bind' || Boolean(state.overlay) || (!allowRestricted && Boolean(restrictionNotice()));
  function toast(text, tone = '', duration = 1500) {
    state.toast = { text, tone };
    announce(text);
    render();
    later('toast', duration, () => { state.toast = null; render(); });
  }
  function blocked({ allowRestricted = false } = {}) {
    activity();
    if (unavailable({ allowRestricted: true })) return true;
    const notice = !allowRestricted && restrictionNotice();
    if (notice) { toast(notice); return true; }
    return false;
  }
  function finishBoot() {
    if (!state.device.booting) return;
    stop('boot');
    Object.assign(state.device, { powered: true, booting: false, locked: false });
    if (state.bind.step === 'done') return showBindingSuccess();
    state.mode = state.device.activated ? 'home' : 'bind';
    activity();
    refresh();
  }
  function boot(bindStep = state.device.activated ? 'qr' : state.bind.step) {
    stopAll();
    cancelStoryReturn();
    clearHold();
    cancelVoiceInboxRecording?.({ render: false });
    pausePlayers();
    state.overlay = null;
    state.paywall = null;
    state.toast = null;
    state.interrupted = null;
    state.call.state = 'idle';
    state.device.fading = false;
    // 开屏默认最亮：每次开机都把亮度拉满，之后再按孩子自己的调整走。
    Object.assign(state.device, { powered: false, booting: true, shuttingDown: false, locked: false, brightness: 100 });
    state.mode = 'boot';
    state.bind.step = bindStep;
    resetChatSession();
    voice.reset();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finishBoot();
    refresh({ restartBoot: true });
    // Keep the demo usable if autoplay is blocked or the video stalls.
    later('boot', 5000, finishBoot);
  }
  function setActivation(activated) {
    state.device.activated = activated;
    if (!activated) state.family = [];
    document.querySelector('#demo-activated').value = String(activated);
    postReview({ type: 'device-bind-state', activated });
  }
  function restartWithActivation(activated) {
    if (state.call.state !== 'idle') endCall();
    setActivation(activated);
    boot('qr');
  }
  function finishFirstMeet({ toChat = false, silent = false } = {}) {
    stop('bind');
    bindNarrator.stopSpeech();
    if (state.mode === 'bind' && state.bind.step === 'first-meet') {
      state.bind.step = 'done';
      state.mode = 'home';
      onFirstMeetDone?.();
      if (!silent) refresh();
    }
    if (toChat) onFirstMeetTalk?.();
  }
  function startFirstMeet() {
    if (!state.device.powered || !state.device.activated || state.overlay || state.call.state !== 'idle') {
      return finishFirstMeet();
    }
    const name = state.bind.babyName || readFamilySetup().profile?.name || '小宝贝';
    state.bind.babyName = name;
    state.mode = 'bind';
    state.bind.step = 'first-meet';
    onFirstMeetDone?.();
    activity();
    refresh();
    const greeting = `嗨，${name}！我是波波，按住右上物理键和我开始对话！`;
    announce(greeting);
    bindNarrator.speak(greeting);
    later('bind', 20000, () => finishFirstMeet());
  }
  function promptBindQr() {
    if (state.mode !== 'bind' || state.bind.step !== 'qr' || !state.device.network) return;
    bindNarrator.speak('请爸爸妈妈打开喜马拉雅儿童 App，扫描屏幕上的二维码绑定我吧');
  }
  function showBindingSuccess() {
    state.mode = 'bind';
    activity();
    refresh();
    later('bind', 1200, startFirstMeet);
  }
  function bindingUnavailable() {
    const { booting, powered, network } = state.device;
    if (booting) return '设备正在开机，请稍后重试。';
    if (!powered) return '设备未开机，请开机后重试。';
    if (!network) return '设备已断网，请恢复联网后重试。';
    if (updating()) return '设备正在升级，请稍后重试。';
    return '';
  }
  function scanBinding({ requestId, code }) {
    const reason = bindingUnavailable()
      || (state.device.activated ? '设备已经绑定。请在手机上查看守护页。' : '')
      || (state.mode !== 'bind' || !['qr', 'scanned'].includes(state.bind.step) ? '设备还未显示绑定二维码，请稍后重试。' : '')
      || (code !== state.bind.code ? '二维码与当前设备不匹配，请重新扫码。' : '');
    if (reason) return postReview({ type: 'device-binding-scan-result', requestId, ok: false, reason });
    state.bind.step = 'scanned';
    render();
    postReview({ type: 'device-binding-scan-result', requestId, ok: true, code: state.bind.code });
  }
  function completeBinding({ requestId, babyName, ageGroup } = {}) {
    const reason = bindingUnavailable()
      || (!state.device.activated && state.bind.step !== 'scanned' ? '请先扫描当前设备的绑定二维码。' : '');
    if (reason) {
      postReview({ type: 'device-bind-result', requestId, ok: false, reason });
      if (state.device.powered) toast(reason);
      return;
    }
    const resolvedName = typeof babyName === 'string' && babyName.trim() ? babyName.trim() : (readFamilySetup().profile?.name || '');
    if (resolvedName) state.bind.babyName = resolvedName;
    if (ageGroup) {
      state.ageGroup = normalizeAgeGroup(ageGroup);
      try { localStorage.setItem(deviceAgeGroupKey, state.ageGroup); } catch { /* Preview may block storage. */ }
    }
    if (state.device.activated) {
      postReview({ type: 'device-bind-state', activated: true });
    } else {
      state.bind.step = 'done';
      setActivation(true);
      showBindingSuccess();
    }
    postReview({ type: 'device-bind-result', requestId, ok: true });
  }
  function shutdown() {
    if (updating()) return;
    stopCamera();
    if (state.call.state !== 'idle') reportCallEnd();
    stopAll();
    clearHold();
    cancelStoryReturn();
    cancelVoiceInboxRecording?.({ render: false });
    pausePlayers();
    state.overlay = null;
    state.paywall = null;
    state.interrupted = null;
    state.toast = null;
    state.call.state = 'idle';
    state.camera.phase = 'idle';
    state.device.fading = false;
    Object.assign(state.device, { powered: false, booting: false, shuttingDown: true, locked: false });
    voice.reset();
    render();
    later('shutdown', 1000, () => { state.device.shuttingDown = false; render(); });
  }
  function unlockToHome() {
    wakeDisplay();
    state.mode = 'home';
    state.chatReturn = null;
    refresh();
  }
  function wakeDisplay() {
    stop('display');
    state.device.locked = false;
    state.device.lockView = 'wallpaper';
    activity();
  }
  function sleepDisplay() {
    if (!state.device.powered || state.overlay || state.mode === 'bind') return;
    stop('display');
    clearHold();
    cancelStoryReturn();
    state.device.locked = true;
    state.device.lockView = 'off';
    if (state.mode === 'chat') voice.reset();
    refresh();
  }
  function toggleLock() {
    if (!state.device.powered || state.overlay || state.mode === 'bind') return;
    if (state.device.locked) return unlockToHome();
    if (state.mode === 'camera') return exitCamera();
    clearHold();
    cancelStoryReturn();
    state.device.locked = true;
    state.device.lockView = 'wallpaper';
    if (state.mode === 'chat') voice.reset();
    activity();
    refresh();
    later('display', 5000, sleepDisplay);
  }
  function setBattery(value) {
    state.device.battery = value;
    stop('low-battery');
    if (value <= 3 && !state.device.charging && state.device.powered) {
      toast('马上要关机啦', 'danger', 1500);
      later('low-battery', 1500, shutdown);
    } else if (value <= 20) toast(value <= 10 ? '电量很低啦，记得充电哦' : '电量不多了，记得充电哦', value <= 10 ? 'danger' : 'warning', 3000);
    else render();
  }
  function setNetwork(value) {
    const recovered = value && !state.device.network;
    state.device.network = value;
    const control = document.querySelector('#demo-network');
    if (control) control.value = value ? 'true' : 'false';
    if (!value && state.mode === 'chat' && ['recording', 'thinking', 'speaking', 'announcing'].includes(state.chat)) {
      voice.reset(); voice.start(); voice.release('offline');
    }
    if (recovered && state.device.activated && state.device.powered) {
      syncBeans();
      syncCompanionAtlas();
    }
    if (recovered && state.mode === 'chat' && ['offline', 'timeout'].includes(state.chat)) voice.reset();
    render();
  }
  function applyDisabled(value, until = null) {
    state.device.disabled = value;
    state.device.disabledUntil = value ? until : null;
    document.querySelector('#demo-disabled').checked = value;
    if (restrictionNotice()) restrictUse(!state.device.limitReached);
    else { stop('fade'); state.device.fading = false; }
    refresh();
  }
  // 手动开关（演示控制台）与作息时段取并集：任一生效就算上课时间。
  function syncRestriction() {
    const slot = currentFocusSlot(state.focusPlan);
    const next = Boolean(slot) || state.device.manualDisabled;
    const until = slot?.end || null;
    if (next === state.device.disabled && until === state.device.disabledUntil) return;
    applyDisabled(next, until);
  }
  function setManualDisabled(value) {
    state.device.manualDisabled = value;
    document.querySelector('#demo-disabled').checked = value;
    syncRestriction();
  }
  function restrictUse(fade) {
    stop('fade');
    state.device.fading = fade && Object.values(state.players).some((player) => player.playing);
    cancelStoryReturn(); clearHold();
    if (state.mode === 'chat') voice.reset();
    if (state.mode === 'camera' || state.overlay?.type === 'camera-result') exitCamera();
    if (state.device.fading) later('fade', 3000, () => { pausePlayers(); state.device.fading = false; render(); });
    else pausePlayers();
  }
  function updateUsage(dailyLimit, active = false) {
    const previous = state.device.usage;
    const date = guardDate();
    const usedSeconds = (previous.date === date ? previous.usedSeconds : 0) + Number(active);
    const usage = { date, usedSeconds, dailyLimit };
    if (date !== previous.date || usedSeconds !== previous.usedSeconds || dailyLimit !== previous.dailyLimit) {
      state.device.usage = usage;
      saveGuardUsage(usage);
    }
    const reached = hasReachedDailyLimit(usage);
    if (reached === state.device.limitReached) return;
    state.device.limitReached = reached;
    if (reached) restrictUse(false);
    render();
  }
  function suspend() {
    stopCamera();
    if (state.device.locked && state.device.lockView !== 'off') {
      stop('display');
      state.device.lockView = 'off';
    }
    state.interrupted = { players: structuredClone(state.players), locked: state.device.locked, overlay: state.overlay, previous: state.interrupted };
    clearHold(); cancelStoryReturn(); cancelVoiceInboxRecording?.({ render: false }); pausePlayers({ keepBedtime: true });
    if (['recording', 'thinking', 'speaking', 'announcing'].includes(state.chat)) voice.reset();
    stop('camera-shoot'); stop('camera-recognize'); stop('camera-result');
    state.camera.phase = 'idle';
    state.device.locked = false;
  }
  function resume() {
    const snapshot = state.interrupted;
    state.interrupted = snapshot?.previous ?? null;
    state.overlay = snapshot?.overlay ?? null;
    if (snapshot && typeof snapshot.locked === 'boolean') state.device.locked = snapshot.locked;
    if (snapshot && state.device.powered && !restrictionNotice()) {
      state.players = snapshot.players;
      for (const [mode, player] of Object.entries(state.players)) {
        if (player.mediaStatus === 'loading') loadAudio(mode, { autoplay: player.resumeAfterLoad });
      }
    }
    activity();
    render();
  }
  function openCamera(mode = 'object') {
    if (blocked()) return;
    if (!state.camera.enabled) return toast('家长关闭了拍照');
    if (state.device.battery <= 10) return toast('先充会儿电再拍吧');
    stop('camera-shoot'); stop('camera-recognize'); stop('camera-result');
    if (state.mode === 'chat' && state.chatReturn?.mode === 'camera') {
      state.camera.phase = 'idle';
      return goBack();
    }
    clearHold(); cancelStoryReturn(); pausePlayers();
    if (state.mode !== 'camera') state.camera.origin = state.mode;
    state.mode = 'camera';
    state.camera.mode = mode === 'word' ? 'word' : 'object';
    state.camera.phase = 'idle';
    voice.reset();
    refresh();
  }
  function stopCamera() {
    stop('camera-shoot'); stop('camera-recognize');
    if (camera.kind !== 'off') camera.stop();
    cameraNarrator.stopSpeech();
    state.camera.feed = 'off';
    state.camera.phase = 'idle';
    if (state.overlay?.type === 'camera-result') state.overlay.payload.speaking = false;
  }
  function syncCamera() {
    const active = state.mode === 'camera' && state.camera.enabled && !document.hidden && !state.paywall &&
      !state.device.booting && !state.device.shuttingDown && !unavailable();
    if (!active) {
      if (state.overlay?.type !== 'camera-result' || document.hidden || !state.device.powered) stopCamera();
      else if (camera.kind !== 'off') {
        camera.stop();
        state.camera.feed = 'off';
      }
      return;
    }
    if (camera.kind === 'off') camera.start();
    camera.attach(document.querySelector('#device-screen .camera-live-feed'));
  }
  window.addEventListener('pagehide', stopCamera);
  function exitCamera(destination = state.camera.origin || 'home', redraw = true) {
    stopCamera();
    if (state.overlay?.type === 'camera-result') state.overlay = null;
    state.camera.phase = 'idle';
    state.camera.origin = null;
    state.mode = destination;
    if (destination === 'home') state.chatReturn = null;
    if (redraw) refresh();
  }
  function cameraAgain() {
    cameraNarrator.stopSpeech(); state.overlay = null; state.camera.phase = 'idle'; render();
  }
  function setCameraEnabled(enabled) {
    state.camera.enabled = enabled;
    saveControl(deviceControlsKey, 'camera', enabled);
    if (!enabled) {
      for (let saved = state.interrupted; saved; saved = saved.previous) {
        if (saved.overlay?.type === 'camera-result') saved.overlay = null;
      }
      if (state.mode === 'camera') exitCamera();
    }
    refresh();
  }
  function followDiscovery(open) {
    if (state.overlay?.type !== 'camera-result') return;
    const result = cameraItems[state.overlay.payload.item];
    if (!result?.cardId) return;
    const origin = state.camera.origin || 'explore-tools';
    exitCamera(origin, false);
    open(result, origin);
  }
  function cycleSubject() {
    if (state.mode !== 'camera' || state.camera.phase !== 'idle' || state.overlay) return;
    const items = Object.keys(cameraItems);
    state.camera.item = items[(items.indexOf(state.camera.item) + 1) % items.length];
    document.querySelector('#demo-camera-item').value = state.camera.item;
    render();
  }
  function replayCameraExplanation() {
    if (state.overlay?.type !== 'camera-result') return;
    const payload = state.overlay.payload;
    const result = cameraItems[payload?.item];
    if (!result) return;
    const isWord = (payload.cameraMode || state.camera.mode) === 'word';
    const age = normalizeAgeGroup(state.ageGroup);
    const answer = result.answers[age];
    const spoken = result.cardId
      ? (isWord
          ? `${result.shortEnglish || result.english}，中文是${result.label}。跟我读一遍，${result.shortEnglish || result.english}！`
          : ['6-9', '9-12'].includes(age) && (result.shortEnglish || result.english)
            ? `${result.label}，${result.shortEnglish || result.english}。${answer}`
            : `${result.label}。${answer}`)
      : answer;
    payload.speaking = true;
    render();
    cameraNarrator.speak(spoken, () => {
      if (state.overlay?.payload === payload) { payload.speaking = false; render(); }
    });
  }
  function shoot() {
    if (blocked() || state.camera.phase !== 'idle') return;
    if (!state.device.network) { exitCamera(); return toast('流量年卡已过期，请让爸爸妈妈在 App 充值续费哦'); }
    const item = state.camera.item;
    const cameraMode = state.camera.mode === 'word' ? 'word' : 'object';
    const photo = item !== 'unclear' && beanAlbumEnabled() ? camera.photo() : null;
    state.camera.phase = 'shooting'; render();
    later('camera-shoot', 400, () => {
      if (state.mode !== 'camera' || state.overlay) return;
      state.camera.phase = 'recognizing'; render();
      later('camera-recognize', 1200, () => {
        if (state.mode !== 'camera' || state.overlay) return;
        if (!state.device.network) { exitCamera(); return toast('流量年卡已过期，请让爸爸妈妈在 App 充值续费哦'); }
        state.camera.phase = 'idle';
        const result = cameraItems[item] || cameraItems.unclear;
        const age = normalizeAgeGroup(state.ageGroup);
        const answer = result.answers[age];
        const isWord = cameraMode === 'word';
        const payload = { item, cameraMode, speaking: Boolean(result.cardId) };
        state.overlay = { type: 'camera-result', payload };
        if (result.cardId) {
          const at = Date.now();
          const discovery = recordCameraDiscovery({ item, cardId: result.cardId, mode: cameraMode });
          payload.newlyUnlocked = discovery.newlyUnlocked;
          payload.energyDelta = discovery.energyDelta;
          if (discovery.energyDelta > 0) toast(`⚡ 能量 +${discovery.energyDelta}`, '', 1800);
          rememberCameraDiscovery({ id: crypto.randomUUID(), at, item, mode: cameraMode, label: result.label, english: result.english,
            answer, photo: beanAlbumEnabled() ? photo : null, cardId: result.cardId, albumId: result.albumId, albumTitle: result.albumTitle });
          const spoken = isWord
            ? `${result.shortEnglish || result.english}，中文是${result.label}。跟我读一遍，${result.shortEnglish || result.english}！`
            : ['6-9', '9-12'].includes(age) && (result.shortEnglish || result.english)
              ? `${result.label}，${result.shortEnglish || result.english}。${answer}`
              : `${result.label}。${answer}`;
          cameraNarrator.speak(spoken, () => {
            if (state.overlay?.payload === payload) { payload.speaking = false; render(); }
          });
        }
        postReview({ type: 'device-camera-result', label: result.label, mode: cameraMode });
        render();
      });
    });
  }
  const callDuration = () => state.call.startedAt ? Math.floor((Date.now() - state.call.startedAt) / 1000) : 0;
  const primaryContact = () => state.family[0] || '家长';
  function setProactive(enabled) {
    state.device.proactiveEnabled = enabled;
    saveControl(deviceControlsKey, 'proactive', enabled);
    refresh();
  }

  function setFamily(members) {
    if (!state.device.activated || !state.device.powered || !state.device.network || !Array.isArray(members)) return;
    const next = normalizeFamilyMembers(members).slice(0, familyMemberLimit);
    if (next.length === state.family.length && next.every((name, index) => name === state.family[index])) return;
    state.family = next;
    render();
  }
  function startCall(caller, outgoing = false) {
    if (!state.device.activated) return toast('设备还没绑定，先让家长扫码绑定吧');
    if (!state.device.powered || updating() || state.call.state !== 'idle') return;
    if (state.overlay?.type === 'sos' && state.sos.phase !== 'result') return;
    const contact = caller || primaryContact();
    // Only the child can dial a contact other than the paired parent.
    if (outgoing && !state.family.includes(contact)) return toast(`${contact}不在通讯录里，不能拨打哦`);
    if (!state.device.network) return toast('流量年卡已过期，请让爸爸妈妈在 App 充值续费哦');
    if (state.overlay?.type === 'sos' && state.sos.phase === 'result') finishSOS();
    if (state.mode === 'bind' && state.bind.step === 'first-meet') finishFirstMeet();
    suspend();
    state.call = { state: outgoing ? 'outgoing' : 'incoming', outgoing, caller: contact, startedAt: 0 };
    state.overlay = { type: 'incoming-call', payload: { caller, outgoing } };
    if (!outgoing && readDevicePreferences().autoAnswer) return answerCall();
    postReview({ type: 'device-call-state', state: outgoing ? 'outgoing' : 'incoming', duration: 0 });
    render();
    later('call', 30000, () => endCall(true));
  }
  function answerCall() {
    if (!['incoming', 'outgoing'].includes(state.call.state)) return;
    stop('call');
    state.call.state = 'active'; state.call.startedAt = Date.now();
    state.overlay = { type: 'call-active', payload: { caller: state.call.caller } };
    postReview({ type: 'device-call-state', state: 'active', duration: 0 });
    render();
  }
  function reportCallEnd() {
    postReview({ type: 'device-call-state', state: 'ended', duration: callDuration(),
      direction: state.call.outgoing ? 'out' : 'in', caller: state.call.caller, missed: state.call.state !== 'active' });
  }
  function endCall(missed = false) {
    if (state.call.state === 'idle') return;
    stop('call');
    reportCallEnd();
    state.call.state = 'idle';
    resume();
    if (missed) later('missed', 1000, () => toast('未接来电', '', 3000));
  }
  const sosDuration = () => state.sos.startedAt ? Math.max(0, Math.floor((Date.now() - state.sos.startedAt) / 1000)) : 0;
  function cancelSOS() {
    if (state.overlay?.type !== 'sos') return;
    if (state.sos.phase === 'connected') {
      stop('sos');
      reportSOSResult('connected', state.sos.location || 'sent', sosDuration());
      return;
    }
    if (!['countdown', 'calling'].includes(state.sos.phase)) return;
    stop('sos');
    postReview({ type: 'device-sos', phase: 'canceled' });
    finishSOS();
  }
  function finishSOS() {
    if (state.overlay?.type !== 'sos') return;
    resume();
    syncModeControls();
  }
  function reportSOSResult(call, location, duration = 0) {
    stop('sos');
    const locationName = state.sos.locationName || getLocationName?.() || '阳光幼儿园';
    Object.assign(state.sos, { phase: 'result', call, location, locationName, duration });
    if (state.overlay?.payload) state.overlay.payload.phase = 'result';
    const saved = rememberSosEvent({ at: Date.now(), call, location, locationName, duration });
    announce({
      connected: '紧急通话已结束',
      unanswered: '家长未接通，位置已发给家长',
      unavailable: '流量年卡已过期，暂时无法呼叫',
    }[call]);
    postReview({ type: 'device-sos', id: saved?.id, phase: 'result', call, location, locationName, duration });
    render();
  }
  function answerSOS() {
    if (state.overlay?.type !== 'sos' || state.sos.phase !== 'calling') return;
    stop('sos');
    state.sos.phase = 'connected';
    state.sos.startedAt = Date.now();
    state.overlay.payload.phase = 'connected';
    announce('紧急通话已接通');
    postReview({ type: 'device-sos', phase: 'connected', location: state.sos.location || 'sent', locationName: state.sos.locationName || getLocationName?.() || '阳光幼儿园' });
    render();
  }
  function declineSOS() {
    if (state.overlay?.type !== 'sos') return;
    if (state.sos.phase === 'connected') return reportSOSResult('connected', state.sos.location || 'sent', sosDuration());
    if (state.sos.phase === 'calling') return reportSOSResult('unanswered', state.sos.location || 'sent', 0);
  }
  function startSOS() {
    if (!state.device.activated) return toast('设备还没绑定，暂时联系不到家长');
    if (!state.device.powered || updating() || (state.overlay?.type === 'sos' && state.sos.phase !== 'result')) return;
    if (state.device.locked) state.device.locked = false;
    if (state.call.state !== 'idle') endCall();
    if (state.mode === 'bind' && state.bind.step === 'first-meet') finishFirstMeet();
    if (state.overlay?.type !== 'sos') suspend();
    const locationName = getLocationName?.() || '阳光幼儿园';
    state.sos = { phase: 'countdown', countdown: 5, startedAt: 0, locationName };
    state.overlay = { type: 'sos', payload: { phase: 'countdown' } };
    postReview({ type: 'device-sos', phase: 'countdown', locationName });
    announce('5 秒后发起紧急呼叫，可以取消');
    render();
    const count = () => {
      state.sos.countdown -= 1;
      if (state.sos.countdown > 0) { render(); return later('sos', 1000, count); }
      if (!state.device.network) return reportSOSResult('unavailable', 'failed', 0);
      onSosLocationRefresh?.();
      const latestName = getLocationName?.() || locationName;
      Object.assign(state.sos, { phase: 'calling', location: 'sent', locationName: latestName, startedAt: 0 });
      state.overlay.payload.phase = 'calling';
      render();
      announce('正在紧急呼叫家长，位置已发送');
      postReview({ type: 'device-sos', phase: 'calling', location: 'sent', locationName: latestName });
      later('sos', 30000, () => {
        if (!state.device.network) return reportSOSResult('unavailable', 'failed', 0);
        reportSOSResult('unanswered', 'sent', 0);
      });
    };
    later('sos', 1000, count);
  }
  function powerSingleBack() {
    if (updating() || !state.device.powered) return;
    if (state.device.locked) unlockToHome();
    else if (!onPlayB?.()) goBack();
  }
  function powerShort() {
    if (updating() || !state.device.powered) return;
    if (state.device.locked) return unlockToHome();
    if (timers.has('b-tap')) {
      stop('b-tap');
      toggleLock();
      return;
    }
    later('b-tap', 260, powerSingleBack);
  }
  const powerPress = createHardwarePress({ delay: 3000, onShortPress: powerShort,
    onLongPressStart: () => {
      if (updating() || state.overlay?.type === 'sos' || state.device.booting || state.device.shuttingDown) return;
      if (state.device.powered) shutdown();
      else boot();
    },
  });
  function otaPrompt() {
    if (!state.device.powered || state.overlay || state.mode === 'bind') return;
    if (state.ota.version === firmwareLatestVersion) return toast('已经是最新版本啦');
    if (state.device.battery <= 20 && !state.device.charging) return toast('电量低于 20%，先充会儿电再升级吧', 'warning', 2500);
    suspend(); state.ota.available = true;
    state.overlay = { type: 'ota', payload: { phase: 'prompt', progress: 0 } }; render();
  }
  function otaStart() {
    const phase = state.overlay?.payload?.phase;
    if (state.overlay?.type !== 'ota' || !['prompt', 'failed'].includes(phase)) return;
    if (!state.device.network) return toast('网络不太好，等会儿再升级');
    state.overlay.payload.phase = 'downloading'; state.ota.progress = 0; render();
    const advance = () => {
      state.ota.progress = Math.min(100, state.ota.progress + 2.5);
      state.overlay.payload.progress = state.ota.progress;
      if (!state.device.network) { state.overlay.payload.phase = 'failed'; render(); return; }
      if (state.ota.progress === 100) {
        state.overlay.payload.phase = 'done'; state.ota.version = firmwareLatestVersion; state.ota.available = false;
        try { localStorage.setItem(firmwareVersionKey, firmwareLatestVersion); } catch { /* The upgrade remains active in this preview. */ }
        render(); later('ota', 1000, boot);
      } else { render(); later('ota', 100, advance); }
    };
    later('ota', 100, advance);
  }
  function receiveVoice(message) {
    if (!state.device.activated || !state.device.powered) return;
    const duration = Math.max(1, Number(message?.duration) || 3);
    const sender = message?.caller || message?.sender || primaryContact();
    // The frame can receive the alert before the matching storage event.
    let messages = readVoiceThread().messages;
    let entry = message?.id ? messages.find((item) => item.id === message.id) : null;
    if (!entry) {
      const appended = appendVoiceMessage({
        from: 'parent',
        sender,
        role: 'family',
        seconds: duration,
        ...(message?.clipId ? { clipId: message.clipId } : {}),
      });
      entry = appended.message;
      messages = appended.thread.messages;
    }
    state.voiceThread = messages;
    state.voiceMessage = {
      id: entry.id,
      clipId: entry.clipId || message?.clipId || '',
      playing: false,
      duration: entry.seconds || duration,
      sender: entry.sender || sender,
    };
    render();
  }
  function playVoice() {
    if (blocked() || !state.voiceMessage) return;
    playVoiceMessage?.(state.voiceMessage, { fromHome: true });
  }
  function showAiDisabled() {
    if (state.overlay) return;
    state.overlay = { type: 'ai-disabled' };
    announce('家长已关闭聊天，还可以听故事');
    render();
  }
  function beforeAI({ allowPlay = false } = {}) {
    activity();
    if (!state.device.powered || (state.device.locked && state.call.state === 'idle') || state.mode === 'bind' || updating() || (state.paywall && !state.overlay)) return true;
    const notice = restrictionNotice();
    if (!state.overlay && notice) { toast(notice); return true; }
    if (!allowPlay && !state.device.aiEnabled && !state.overlay && state.mode !== 'camera') { showAiDisabled(); return true; }
    return false;
  }
  function aiShort() {
    if (state.overlay?.type === 'sos') return true;
    // 通话中不做 A 键接听/挂断，全靠圆屏触屏按钮操作。
    if (state.call.state !== 'idle') return true;
    if (blocked()) return true;
    if (state.mode === 'camera') return true;
    if (!state.device.aiEnabled) { showAiDisabled(); return true; }
    return false;
  }
  function back() {
    if (state.overlay?.type === 'ai-disabled') {
      state.overlay = null;
      if (state.mode === 'chat') goBack();
      else render();
      return true;
    }
    if (!state.overlay && leaveBedtimeIntro()) return true;
    if (state.overlay?.type === 'quick-settings') { closeSettings(); return true; }
    if (state.overlay?.type === 'disabled') { state.overlay = null; render(); return true; }
    if (state.overlay?.type === 'sos') {
      if (state.sos.phase === 'result') finishSOS();
      else cancelSOS();
      return true;
    }
    if (state.call.state !== 'idle') { endCall(); return true; }
    if (state.mode === 'bind' && state.bind.step === 'first-meet') { finishFirstMeet(); return true; }
    if (state.mode === 'bind' && state.bind.step === 'scanned' && !state.device.activated) { state.bind.step = 'qr'; render(); return true; }
    if (state.overlay?.type === 'camera-result') { cameraAgain(); return true; }
    if (state.overlay?.type === 'ota' && !updating()) { resume(); return true; }
    if (['factory-reset-confirm', 'screen-timeout', 'device-info', 'power-confirm'].includes(state.overlay?.type)) { state.overlay = null; render(); return true; }
    if (state.overlay?.type === 'voice-inbox') { cancelVoiceInboxRecording?.({ render: false }); stopVoicePlayback?.(); state.overlay = null; state.voicePlaying = null; render(); return true; }
    if (blocked({ allowRestricted: true })) return true;
    if (state.mode === 'camera') { exitCamera(); return true; }
    return false;
  }
  function closeSettings() {
    if (state.overlay?.type !== 'quick-settings') return;
    state.overlay = null;
    onSettingsClose?.();
    render();
  }
  function adjustSetting(name) {
    if (state.overlay?.type !== 'quick-settings') return;
    const previous = state.device[name];
    let next = stepQuickLevel(name, previous, quickDirection[name]);
    if (next === undefined) {
      quickDirection[name] *= -1;
      next = stepQuickLevel(name, previous, quickDirection[name]);
    }
    const label = name === 'volume' ? '声音' : '亮度';
    state.device[name] = next;
    announce(`${label} ${quickLevelLabel(name, next)}`);
    render();
  }
  function handleAction(action, details = {}) {
    if (!action) return false;
    if (['push-to-talk', 'power'].includes(action)) return true;
    if (updating()) return true;
    const actions = {
      'device-back': () => goBack(),
      'ai-disabled-stories': () => { if (state.overlay?.type === 'ai-disabled') { state.overlay = null; openStories(); } },
      'family-call': () => { if (state.mode === 'family-contacts' && details.contact && !blocked({ allowRestricted: true })) startCall(details.contact, true); },
      'quick-volume': () => adjustSetting('volume'),
      'quick-brightness': () => adjustSetting('brightness'),
      'quick-settings-open': () => { if (canOpenSettings()) { if (state.mode === 'camera') { stop('camera-shoot'); stop('camera-recognize'); state.camera.phase = 'idle'; } state.overlay = { type: 'quick-settings', payload: {} }; render(); } },
      'quick-settings-close': closeSettings,
      'boot-skip': finishBoot, 'demo-power': () => state.device.powered ? shutdown() : boot(), 'demo-lock': toggleLock,
      'demo-incoming-call': () => startCall(primaryContact()), 'demo-outgoing-call': () => startCall(primaryContact(), true), 'demo-ota': otaPrompt, 'demo-voice-message': receiveVoice, 'demo-sos': startSOS, 'demo-end-listening': () => endListening?.(),
      'demo-schedule': () => startBedtime(),
      'bind-reset': () => { state.bind.step = 'qr'; render(); },
      'bind-reconnect': () => { setNetwork(true); toast('4G 网络已连接'); },
      'first-meet-talk': () => finishFirstMeet({ toChat: true }),
      'camera-shutter': shoot, 'camera-again': cameraAgain, 'camera-exit': () => exitCamera(), 'camera-replay': replayCameraExplanation,
      'camera-subject': cycleSubject, 'camera-ask': () => followDiscovery(onCameraAsk), 'camera-story': () => followDiscovery(onCameraStory), 'camera-practice-word': () => followDiscovery(onCameraPracticeWord),
      'call-answer': answerCall, 'call-end': () => endCall(), 'sos-cancel': cancelSOS, 'sos-retry': startSOS, 'sos-done': finishSOS,
      'ota-start': otaStart,
      'settings-screen-timeout': () => { state.overlay = { type: 'screen-timeout' }; render(); },
      'screen-timeout-pick': () => {
        const sec = Number(details.seconds) || 30;
        state.device.screenTimeoutSec = sec;
        state.device.autoLock = true;
        const box = document.querySelector('#demo-auto-lock');
        if (box) box.checked = true;
        state.overlay = null;
        const label = sec < 60 ? `${sec} 秒` : `${Math.round(sec / 60)} 分钟`;
        toast(`息屏时间：${label}`);
      },
      'settings-device-info': () => { state.overlay = { type: 'device-info' }; render(); },
      'settings-software-update': otaPrompt,
      'settings-reboot': () => { state.overlay = { type: 'power-confirm', payload: { kind: 'reboot' } }; render(); },
      'settings-shutdown': () => { state.overlay = { type: 'power-confirm', payload: { kind: 'shutdown' } }; render(); },
      'power-confirm-reboot': () => { state.overlay = null; boot(); },
      'power-confirm-shutdown': () => { state.overlay = null; shutdown(); },
      'overlay-close': () => state.overlay?.type === 'camera-result' ? cameraAgain() : ['factory-reset-confirm', 'screen-timeout', 'device-info', 'power-confirm'].includes(state.overlay?.type) ? (state.overlay = null, render()) : state.overlay?.type === 'voice-inbox' ? (cancelVoiceInboxRecording?.({ render: false }), stopVoicePlayback?.(), state.overlay = null, state.voicePlaying = null, render()) : resume(),
      'voice-message-play': playVoice,
    };
    if (!actions[action]) return false;
    activity(); actions[action](); return true;
  }
  function handleMessage(message) {
    // 命令表来自 shared/protocol.js，不再本地维护第二份。
    const name = commandNameOf(message?.type);
    const commandId = typeof message?.commandId === 'string' ? message.commandId : '';
    // 命令没带 commandId 时家长端永远等不到回执，这里显式告警而不是静默忽略。
    if (name && !commandId) console.warn(`[kidbuddy] 命令缺少 commandId，无法回执：${message.type}`, message);
    if (name && commandId && (!state.device.powered || !state.device.network || updating())) {
      const offline = !state.device.powered || !state.device.network;
      postReview({ type: 'device-command-result', commandId, name, status: 'rejected', reasonCode: offline ? 'offline' : 'updating',
        reason: offline ? '设备离线' : '正在升级，请稍后重试' });
      return true;
    }
    if (name === 'whitelist' && (typeof message.value?.enabled !== 'boolean' ||
        (message.value.enabled && !normalizeWhitelist(message.value).enabled))) {
      if (commandId) postReview({ type: 'device-command-result', commandId, name, status: 'rejected', reason: '开启白名单时至少选择一个分类' });
      return true;
    }
    if (name === 'schedule' && !normalizeSchedule(message.value)) {
      if (commandId) postReview({ type: 'device-command-result', commandId, name, status: 'rejected', reason: '定时设置不完整' });
      return true;
    }
    if (name === 'dailyLimit' && (!state.device.activated || !isDailyLimit(message.value))) {
      if (commandId) postReview({ type: 'device-command-result', commandId, name, status: 'rejected',
        reason: state.device.activated ? '无效的使用时长' : '请先绑定设备' });
      return true;
    }
    const handlers = {
      'device-set-volume': () => { state.device.volume = Math.max(0, Math.min(100, Number(message.value) || 0)); render(); },
      'device-set-brightness': () => { state.device.brightness = Math.max(0, Math.min(100, Number(message.value) || 0)); render(); },
      'device-set-daily-limit': () => { updateUsage(message.value); render(); },
      'device-set-schedule': () => { state.schedule = writeSchedule(deviceScheduleKey, message.value); render(); },
      'device-incoming-call': () => startCall(message.caller), 'device-call-end': () => endCall(), 'device-call-answer': answerCall, 'device-sos-answer': answerSOS, 'device-sos-decline': declineSOS, 'device-family': () => setFamily(message.members),
      'device-set-disabled': () => { setManualDisabled(Boolean(message.value)); saveControl(deviceControlsKey, 'focus', state.device.manualDisabled); }, 'device-voice-message': () => receiveVoice(message), 'device-ota-available': otaPrompt,
      'device-set-focus': () => { state.focusPlan = writeFocusPlan(deviceFocusKey, message.value); syncRestriction(); render(); },
      'device-set-whitelist': () => {
        state.whitelist = writeWhitelist(deviceWhitelistKey, message.value);
        onWhitelistChange();
      },
      'device-set-proactive': () => setProactive(Boolean(message.value)),
      'device-set-ai': () => {
        state.device.aiEnabled = Boolean(message.value);
        saveControl(deviceControlsKey, 'ai', state.device.aiEnabled);
        if (!state.device.aiEnabled && state.mode === 'chat') {
          clearHold();
          cancelStoryReturn();
          voice.reset();
          if (!state.device.locked) showAiDisabled();
        }
        if (state.device.aiEnabled && state.overlay?.type === 'ai-disabled') state.overlay = null;
        render();
      },
      'device-set-age': () => { state.ageGroup = normalizeAgeGroup(message.value); try { localStorage.setItem(deviceAgeGroupKey, state.ageGroup); } catch { /* The preview can continue without storage. */ } render(); },
      'device-set-camera-enabled': () => setCameraEnabled(Boolean(message.value)),
      'device-binding-scan': () => scanBinding(message),
      'device-bind-complete': () => completeBinding(message),
      'device-start-binding': () => restartWithActivation(false),
      'device-set-network': () => { if (typeof message.online === 'boolean') setNetwork(message.online); },
    };
    if (!handlers[message?.type]) return false;
    handlers[message.type]();
    if (name && commandId) {
      const values = { whitelist: state.whitelist, proactive: state.device.proactiveEnabled, focusPlan: state.focusPlan, focus: state.device.manualDisabled, camera: state.camera.enabled,
        dailyLimit: state.device.usage.dailyLimit, schedule: state.schedule, ai: state.device.aiEnabled, ageGroup: state.ageGroup };
      const value = Object.hasOwn(values, name) ? values[name] : state.device[name];
      postReview({ type: 'device-command-result', commandId, name, value, status: 'applied', appliedAt: Date.now() });
    }
    return true;
  }
  document.addEventListener('change', (event) => {
    if (updating()) { render(); return; }
    const { id, value, checked } = event.target;
    const changes = {
      'demo-signal': () => { state.device.signal = Number(value); },
      'demo-battery': () => setBattery(Number(value)),
      'demo-charging': () => {
        state.device.charging = checked;
        if (checked && state.device.powered) toast(`⚡ 正在充电 ${state.device.battery}%`, '', 2000);
        setBattery(state.device.battery);
      },
      'demo-activated': () => {
        if (value === 'true' && !state.device.activated) return refresh();
        restartWithActivation(value === 'true');
      },
      'demo-network': () => setNetwork(value === 'true'), 'demo-disabled': () => setManualDisabled(checked),
      'demo-camera-item': () => { state.camera.item = value; }, 'demo-age': () => { state.ageGroup = normalizeAgeGroup(value); },
      'demo-auto-lock': () => { state.device.autoLock = checked; state.device.screenTimeoutSec = checked ? (state.device.screenTimeoutSec || 30) : 0; activity(); },
      'demo-proactive': () => setProactive(checked),
      'demo-camera-enabled': () => setCameraEnabled(checked),
    };
    if (changes[id]) { changes[id](); render(); }
  });
  function beginPhysicalPress(id, key) {
    pressedKeys.set(id, key);
    if (sosChord) return true;
    if (!state.device.powered || updating() || ![...pressedKeys.values()].includes('power') || ![...pressedKeys.values()].includes('ai')) return false;
    sosChord = true;
    powerPress.cancel();
    clearHold();
    later('sos-chord', 2000, startSOS);
    return true;
  }
  function endPhysicalPress(id) {
    const consumed = sosChord && pressedKeys.has(id);
    pressedKeys.delete(id);
    if (consumed) stop('sos-chord');
    if (!pressedKeys.size) sosChord = false;
    return consumed;
  }
  // A two-key hold must suppress both single-key actions, including the first key released.
  document.addEventListener('pointerdown', (event) => {
    const key = event.target.closest?.('#device-shell .hardware-key');
    if (!key || event.button !== 0) return;
    if (!beginPhysicalPress(event.pointerId, key.dataset.action === 'power' ? 'power' : 'ai')) return;
    event.preventDefault();
    key.setPointerCapture(event.pointerId);
    event.stopImmediatePropagation();
  }, true);
  for (const name of ['pointerup', 'pointercancel']) document.addEventListener(name, (event) => {
    if (endPhysicalPress(event.pointerId)) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('pointerdown', (event) => {
    activity();
    const key = event.target.closest?.('[data-action="power"]');
    if (key && event.button === 0 && event.isPrimary) { event.preventDefault(); key.setPointerCapture(event.pointerId); powerPress.start(); }
    const screen = event.target.closest?.('.round-screen');
    if (!screen || !event.isPrimary || event.button !== 0 || !state.device.powered || state.mode === 'bind' || event.target.closest?.('input')) return;
    const panel = state.overlay?.type === 'quick-settings';
    if (!panel && !canOpenSettings()) return;
    if (!panel && event.clientY > screen.getBoundingClientRect().top + screen.clientHeight * .22) return;
    const target = event.target.closest?.('button') || screen;
    quickSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY, screen, target, panel };
    target.setPointerCapture(event.pointerId);
  });
  document.addEventListener('pointerup', (event) => {
    if (quickSwipe?.id !== event.pointerId) return;
    const swipe = quickSwipe;
    quickSwipe = null;
    if (swipe.target.hasPointerCapture(event.pointerId)) swipe.target.releasePointerCapture(event.pointerId);
    const dy = event.clientY - swipe.y;
    if (Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(event.clientX - swipe.x) * 1.5) {
      handleAction(swipe.panel && dy < 0 ? 'quick-settings-close' : !swipe.panel && dy > 0 ? 'quick-settings-open' : null);
    }
  });
  for (const name of ['pointercancel', 'lostpointercapture']) document.addEventListener(name, (event) => { if (quickSwipe?.id === event.pointerId) quickSwipe = null; });
  document.addEventListener('pointerup', (event) => { if (event.target.closest?.('[data-action="power"]')) powerPress.release(); });
  for (const name of ['pointercancel', 'lostpointercapture']) document.addEventListener(name, (event) => { if (event.target.closest?.('[data-action="power"]')) powerPress.cancel(); });
  window.addEventListener('blur', () => { pressedKeys.clear(); sosChord = false; stop('sos-chord'); powerPress.cancel(); });
  const keyboardKey = (event) => event.code === 'KeyP' || (event.target.matches?.('[data-action="power"]') && ['Space', 'Enter'].includes(event.code)) ? 'power'
    : (['Space', 'Enter'].includes(event.code) && (event.target.matches?.('#device-shell [data-action="push-to-talk"]') || pressedKeys.get('KeyP') === 'power')) ? 'ai' : null;
  const handleKeyDown = (event) => {
    activity();
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!event.repeat) powerSingleBack();
      return true;
    }
    if (event.target.matches?.('input,textarea,select')) return false;
    const key = keyboardKey(event);
    if (!key) return false;
    const consumed = event.repeat ? sosChord : beginPhysicalPress(event.code, key);
    if (consumed || key === 'power') { event.preventDefault(); if (!consumed && !event.repeat) powerPress.start(); return true; }
    return false;
  };
  const handleKeyUp = (event) => {
    const key = pressedKeys.get(event.code);
    if (endPhysicalPress(event.code)) { event.preventDefault(); return true; }
    if (key !== 'power') return false;
    event.preventDefault(); powerPress.release(); return true;
  };
  function tick() {
    syncRestriction();
    const activeChat = state.mode === 'chat' && ['recording', 'thinking', 'speaking', 'announcing'].includes(state.chat);
    const activePlayback = Object.values(state.players).some((player) => player.playing);
    updateUsage(state.device.usage.dailyLimit,
      state.device.powered && state.device.activated && !restrictionNotice() && (activeChat || activePlayback));
    const sleepMs = state.device.autoLock ? (state.device.screenTimeoutSec || 30) * 1000 : 0;
    if (sleepMs > 0 && !activeChat && !state.listeningSession?.introVisible && state.device.powered && !state.device.locked && !state.overlay && state.mode !== 'bind' && Date.now() - state.device.lastActivity >= sleepMs) toggleLock();
    if (state.chatSession.id && Date.now() - state.chatSession.lastTurnAt >= 600000) resetChatSession();
    document.querySelectorAll('.call-duration').forEach((el) => { const seconds = callDuration(); el.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; });
    document.querySelectorAll('.sos-duration').forEach((el) => { const seconds = sosDuration(); el.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; });
  }
  return { boot, finishBoot, finishFirstMeet, promptBindQr, blocked, unavailable, beforeAI, aiShort, back, handleAction, handleMessage, handleKeyDown, handleKeyUp,
    openCamera, syncCamera, startCall, setNetwork, sleepDisplay, wakeDisplay, startBedtime, showAiDisabled, toast, tick };
}
