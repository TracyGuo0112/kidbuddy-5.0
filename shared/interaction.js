import { createCommerceStore, membershipStatus } from './commerce.js';
import { HOST_EVENTS, SHOWCASE_SCENES, isDeviceCommand, isPhoneMessage, isDeviceReply, isDeviceMessage, warnUnknown } from './protocol.js';
import { familyBinding, hasFamilySetup, readFamilySetup } from './demo-reset.js';
import { voiceThreadKey, readVoiceThread } from './voice-thread.js';
import { familySignalPrefix, readFamilyItem } from './family-play.js';
import { stageDemo, resetDemo, preparePlayPreview, prepareShowcaseFamily, demoReminders } from './demo-stage.js';

const phone = document.querySelector('#phone-preview');
const device = document.querySelector('#device-preview');
const RESET_CONFIRM_MS = 3500;
const resetButton = document.querySelector('#demo-reset');
const resetLabel = resetButton.textContent;
const noticeStep = document.querySelector('#interaction-step');
const noticeDetail = document.querySelector('#interaction-detail');
let resetDeadline = 0;
let resetTimer;
let currentNotice = [noticeStep.textContent, noticeDetail.textContent];
const networkToggle = document.querySelector('#demo-network-toggle');
const unbind = document.querySelector('#demo-unbind');
const restartSetup = document.querySelector('#demo-phone-setup');
const connectionStatus = document.querySelector('#connection-status');
const phoneShortcuts = document.querySelectorAll('[data-phone-screen]');
let phoneScreen = null;
const membershipScenarios = document.querySelectorAll('[data-scenario]');
// Scale the frame as a whole so resizing the host preserves the app's layout viewport.
const phoneViewport = phone.parentElement;
function scalePhone(width) {
  phoneViewport.style.setProperty('--phone-scale', width / phone.offsetWidth);
}
new ResizeObserver(([entry]) => {
  if (entry.contentRect.width > 0) scalePhone(entry.contentRect.width);
}).observe(phoneViewport);
const targetOrigin = location.origin;
function send(frame, message) {
  if (!HOST_EVENTS.has(message.type) && !isPhoneMessage(message.type) && !isDeviceReply(message.type)) {
    return warnUnknown('联调页', message);
  }
  frame.contentWindow.postMessage(message, targetOrigin);
}
const sendPhone = message => send(phone, message);
const sendDevice = message => send(device, message);
function renderNotice() {
  const [step, detail] = resetDeadline
    ? ['确认重置', `${RESET_CONFIRM_MS / 1000} 秒内再次点击以清空本地演示数据。`]
    : currentNotice;
  noticeStep.textContent = step;
  noticeDetail.textContent = detail;
  noticeDetail.hidden = !detail;
}
function notice(step, detail = '') {
  currentNotice = [step, detail];
  if (!resetDeadline) renderNotice();
}
const expiryDate = (expiresAt) => new Date(expiresAt).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' });
const render = (state) => {
  const membership = membershipStatus(state);
  membershipScenarios.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.scenario === membership.status)));
  document.querySelector('#scenario-expiry').textContent = membership.expiresAt
    ? `${membership.label} · ${expiryDate(membership.expiresAt)} 到期`
    : 'VIP未开通';
};
const params = new URLSearchParams(location.search);
const setupRequested = params.get('setup') === '1';
const fresh = params.get('fresh') === '1';
const stage = params.get('stage') === '1' || (!fresh && !setupRequested && !hasFamilySetup());
const storageError = () => notice('无法写入演示数据', '请允许本地存储后重试。');
if (stage) {
  if (!stageDemo()) storageError();
} else if (fresh && !resetDemo()) storageError();
const commerce = createCommerceStore({ onChange: render });
render(commerce.getState());
let pendingScenario = null;
let deviceStatus = null;
let phoneStep = null;
let queuedCast = params.get('cast');
let pendingCastId = null;
let openPlayRoom = !fresh && !setupRequested && params.get('play') === '1';
if (openPlayRoom) {
  preparePlayPreview();
  document.documentElement.classList.add('play-preview');
  document.title = '陪你玩 · Kid Buddy 联动演示';
  document.querySelector('.review-header h1').textContent = '陪你玩';
  document.querySelector('.review-description').textContent = '点圆屏选玩法，或在家长端「消息」对话框内寄出秘密信号。';
}
let phoneBinding = setupRequested ? 'unbound' : familyBinding(readFamilySetup());
function startDevice() {
  // Games preview preserves an existing family's incomplete pairing.
  device.src = `./interaction.html?frame=device&binding=${openPlayRoom ? 'bound' : phoneBinding}`;
}

// 演示布景：写本地状态后整页刷新，让两端按正常启动流程读出来。
const reload = () => location.reload();
document.querySelector('#demo-stage')?.addEventListener('click', () => {
  if (!stageDemo()) return notice('无法布景', '当前浏览器禁用了本地存储，请换普通窗口再试。');
  reload();
});
function setResetConfirmation(pending) {
  resetDeadline = pending ? performance.now() + RESET_CONFIRM_MS : 0;
  resetButton.toggleAttribute('data-confirming', pending);
  resetButton.textContent = pending ? '确认清空全部？' : resetLabel;
  renderNotice();
}
resetButton.addEventListener('click', () => {
  clearTimeout(resetTimer);
  if (performance.now() >= resetDeadline) {
    setResetConfirmation(true);
    resetTimer = setTimeout(() => setResetConfirmation(false), RESET_CONFIRM_MS);
    return;
  }
  location.replace('./interaction.html?fresh=1');
});

const sceneHints = {
  story: '点「刚才讲了什么」或按橙键 A，体验听中追问与原音回放。',
  english: '体验分龄英语陪练，试试点「I like blue」或「慢一点」。',
  bean: '对准实物或点「用演示色卡抓色」，合成声音豆并解锁专属故事。',
  seed: '对麦克风吹气或按住「模拟吹气」，飞向 31 位官方 IP 家园并请朋友做客。',
  secret: '点「埋好信号」，5 秒后在圆屏拆开紫金信封。',
  sos: '5 秒后家长端会弹出紧急求助和实时位置，可在设备上取消。',
  vip: '点设备下方「模拟扫码续费」或手机消息卡片，支付后 900 毫秒自动续播。',
  setup: '体验从零开箱，用喜马拉雅儿童 App 扫码建档的完整流程。',
};
const sceneButtons = document.querySelectorAll('[data-showcase]');
let currentScene = null;
function selectScene(scene) {
  currentScene = scene;
  sceneButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.showcase === scene)));
}
function guideScene(scene) {
  const label = document.querySelector(`[data-showcase="${scene}"]`).textContent.trim();
  notice(label, sceneHints[scene]);
}
const toggleTools = document.querySelector('#toggle-tools');
const reviewTools = document.querySelector('#review-tools');
const toggleShowcase = document.querySelector('#toggle-showcase');
function setExpanded(button, expanded) {
  document.getElementById(button.getAttribute('aria-controls')).hidden = !expanded;
  button.setAttribute('aria-expanded', String(expanded));
  setResetConfirmation(false);
}
for (const button of [toggleTools, toggleShowcase]) {
  button.onclick = () => setExpanded(button, button.getAttribute('aria-expanded') !== 'true');
}

const present = document.querySelector('#present');
const exitPresentation = document.querySelector('#exit-presentation');
const presenting = () => document.documentElement.classList.contains('presentation-mode');
function setPresentation(enabled) {
  document.documentElement.classList.toggle('presentation-mode', enabled);
  present.setAttribute('aria-pressed', String(enabled));
  exitPresentation.hidden = !enabled;
  sendDevice({ type: 'device-presentation', enabled });
  (enabled ? exitPresentation : present).focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
present.onclick = () => setPresentation(true);
exitPresentation.onclick = () => setPresentation(false);
function handleEscape(event) {
  if (event.key !== 'Escape' || (reviewTools.hidden && !presenting())) return;
  event.stopImmediatePropagation();
  event.preventDefault();
  if (presenting()) return setPresentation(false);
  setExpanded(toggleTools, false);
  toggleTools.focus({ preventScroll: true });
}
function dismissTools(event) {
  if (reviewTools.hidden || mobileLayout.matches) return;
  if (!reviewTools.contains(event.target) && !toggleTools.contains(event.target)) setExpanded(toggleTools, false);
}
// Pointer and keyboard events stay in their browsing context, including the phone's nested tabs.
function bindReviewDismissal(context) {
  context.addEventListener('keydown', handleEscape, true);
  context.addEventListener('click', dismissTools, true);
  for (const frame of context.document.querySelectorAll('iframe')) {
    frame.addEventListener('load', () => bindReviewDismissal(frame.contentWindow));
    if (frame.hasAttribute('src')) bindReviewDismissal(frame.contentWindow);
  }
}
window.addEventListener('keydown', handleEscape, true);
window.addEventListener('click', dismissTools, true);

const mobileLayout = matchMedia('(max-width: 740px)');
const shortMobileLayout = matchMedia('(max-width: 740px) and (max-height: 760px)');
const panels = document.querySelector('.linked-panels');
const panelButtons = document.querySelectorAll('[data-mobile-panel]');
const mobileJump = document.querySelector('#mobile-jump');
const MOBILE_JUMP_MS = 4500;
let jumpTimer;
let sosCalling = false;
function hideJump() {
  clearTimeout(jumpTimer);
  mobileJump.hidden = true;
}
function markRead(button) {
  button.removeAttribute('data-unread');
  button.removeAttribute('aria-description');
}
function showJump(target, text) {
  if (!mobileLayout.matches || panels.dataset.panel === target) return;
  const urgent = sosCalling && target === 'phone';
  const button = document.querySelector(`[data-mobile-panel="${target}"]`);
  button.setAttribute('data-unread', '');
  button.setAttribute('aria-description', '有新动态');
  clearTimeout(jumpTimer);
  mobileJump.dataset.target = target;
  mobileJump.toggleAttribute('data-sos', urgent);
  mobileJump.textContent = urgent ? '家长端收到紧急 SOS · 点此去接听 ›' : `${text} · 点此查看 ›`;
  mobileJump.hidden = false;
  if (!urgent) jumpTimer = setTimeout(hideJump, MOBILE_JUMP_MS);
}
function showPanel(target) {
  // A shortcut can move focus into a lazy iframe before its keyboard listeners are ready.
  if (!reviewTools.hidden) setExpanded(toggleTools, false);
  if (!mobileLayout.matches) return;
  panels.dataset.panel = target;
  for (const button of panelButtons) {
    const active = button.dataset.mobilePanel === target;
    button.setAttribute('aria-pressed', String(active));
    if (active) markRead(button);
  }
  if (mobileJump.dataset.target === target) hideJump();
  if (sosCalling && target === 'device') showJump('phone');
  window.scrollTo(0, 0);
  if (target === 'phone') {
    scalePhone(parseFloat(getComputedStyle(phoneViewport).width));
    if (shortMobileLayout.matches) document.querySelector('#mobile-panel-switch').scrollIntoView({ block: 'start' });
    else phoneViewport.scrollIntoView({ block: 'nearest' });
  }
}
for (const button of panelButtons) button.onclick = () => showPanel(button.dataset.mobilePanel);
mobileJump.onclick = () => showPanel(mobileJump.dataset.target);
function syncDeviceLayout() {
  const classes = device.contentDocument.documentElement.classList;
  classes.toggle('desktop-preview', !mobileLayout.matches);
  classes.toggle('short-mobile-preview', shortMobileLayout.matches);
}
function syncLayout() {
  syncDeviceLayout();
  if (mobileLayout.matches) {
    if (presenting()) setPresentation(false);
    setExpanded(toggleShowcase, true);
    showPanel(setupRequested ? 'phone' : 'device');
  } else {
    hideJump();
    panelButtons.forEach(markRead);
  }
}
mobileLayout.addEventListener('change', syncLayout);
shortMobileLayout.addEventListener('change', syncDeviceLayout);
syncLayout();

const SIGNAL_MS = 2600;
const signal = document.getElementById('link-signal');
let signalTimer;
function pulse(text, fromDevice = false) {
  clearTimeout(signalTimer);
  signal.firstElementChild.textContent = fromDevice ? `设备 → ${text} → 手机` : `手机 → ${text} → 设备`;
  showJump(fromDevice ? 'phone' : 'device', signal.firstElementChild.textContent);
  signal.dataset.direction = fromDevice ? 'left' : 'right';
  for (const animation of signal.getAnimations({ subtree: true })) animation.currentTime = 0;
  signalTimer = setTimeout(() => {
    delete signal.dataset.direction;
    signal.firstElementChild.textContent = '';
  }, SIGNAL_MS);
}
let lastVoiceId = readVoiceThread().messages.at(-1)?.id;
window.addEventListener('storage', ({ key }) => {
  if (key?.startsWith(familySignalPrefix) && readFamilyItem(key)?.status === 'waiting') pulse('秘密信号送达');
  if (key !== voiceThreadKey) return;
  const latest = readVoiceThread().messages.at(-1);
  if (latest?.from === 'child' && latest.id !== lastVoiceId) pulse(latest.secret ? '秘密回信' : '语音消息', true);
  lastVoiceId = latest?.id;
});

function castAlbum(albumId, episodeId) {
  if (!deviceStatus?.activated || !deviceStatus?.online) {
    notice('暂时无法投播', !deviceStatus?.activated ? '请先连接设备，再从手机选择专辑。'
      : deviceStatus.powered ? '4G 流量年卡已过期，请续费后重试。' : '设备未开机，请开机后重试。');
    return;
  }
  sendDevice({ type: 'cast-album', albumId, episodeId });
  selectScene(null);
  pendingCastId = albumId;
  notice('手机正在投播', '正在把所选专辑发送到设备。');
}

function flushCast() {
  if (!queuedCast || pendingScenario || phoneStep !== 'app' || !deviceStatus?.activated || !deviceStatus?.online) return;
  const albumId = queuedCast;
  queuedCast = null;
  castAlbum(albumId);
}

const connectionNotices = {
  unbound: ['设备待绑定', '在手机完成扫码和宝贝资料，等待设备确认绑定。'],
  online: ['设备已连接', '可在手机「守护」查看设备位置和今天的活动。'],
  offline: ['4G 流量年卡已过期', '「守护」显示上次同步的位置和活动，续费联网后会更新。'],
  waiting: ['设备未开机', '打开设备后，手机会同步最新状态。'],
};
const connectionState = (status) => !status.activated ? 'unbound' : status.online ? 'online' : status.powered ? 'offline' : 'waiting';
function syncConnection(status) {
  if (deviceStatus?.location && status.location?.updatedAt > deviceStatus.location.updatedAt) pulse('位置更新', true);
  deviceStatus = status;
  if (openPlayRoom && status.powered && status.activated && !status.disabled && !status.limitReached) {
    openPlayRoom = false;
    sendDevice({ type: 'device-navigate', mode: 'games' });
  }
  const state = connectionState(status);
  networkToggle.textContent = status.network ? '模拟 4G 年卡过期' : '恢复 4G 年卡';
  networkToggle.disabled = false;
  unbind.disabled = !status.powered || !status.activated;
  restartSetup.disabled = !status.powered;
  const [label, detail] = connectionNotices[state];
  connectionStatus.textContent = label;
  if (connectionStatus.parentElement.dataset.state !== state) {
    connectionStatus.parentElement.dataset.state = state;
    if (phoneStep === 'app' || !phoneStep) notice(label, detail);
  }
  flushCast();
}

function updateReviewControls() {
  sceneButtons.forEach(button => { button.disabled = !deviceStatus || !phoneStep || Boolean(pendingScenario); });
  const viewingApp = phoneStep === 'app';
  phoneShortcuts.forEach((button) => {
    const gated = phoneBinding !== 'bound' && button.hasAttribute('data-requires-binding');
    button.disabled = !viewingApp || gated;
    button.setAttribute('aria-pressed', String(!button.disabled && button.dataset.phoneScreen === phoneScreen));
  });
  membershipScenarios.forEach((button) => {
    button.disabled = !viewingApp || phoneBinding !== 'bound' || !deviceStatus?.online || Boolean(pendingScenario);
  });
}

const pairingHints = {
  scan: ['等待扫码', '在手机扫码页读取 Kid Buddy 设备的二维码。'],
  child: ['已识别设备', '请在手机上选择要绑定的宝贝。'],
  role: ['确认家庭身份', '请选择你与宝贝的关系。'],
  profile: ['完善宝贝信息', '保存后，手机会等待设备确认绑定。'],
  ready: ['绑定成功', '点「开始陪伴」进入手机守护页，查看设备状态。'],
};
const sendScenario = () => {
  const message = { type: 'review-scenario-change', requestId: pendingScenario.id, scene: pendingScenario.scene };
  sendPhone(message);
  sendDevice(message);
};
const applyScenario = () => {
  if (!pendingScenario || pendingScenario.ready.size < 2) return;
  const { status, scene } = pendingScenario;
  pendingScenario = null;
  if (status) commerce.setScenario(status, status === 'expired' ? demoReminders() : []);
  updateReviewControls();
  if (scene) {
    selectScene(scene);
    if (scene === 'setup') sendPhone({ type: 'phone-setup' });
    else if (scene === 'secret') sendPhone({ type: 'phone-open-secret-dialog' });
    else sendPhone({ type: 'phone-navigate', screen: scene === 'vip' ? 'messages' : 'home' });
    sendDevice({ type: 'device-showcase', scene });
    guideScene(scene);
    showPanel(['secret', 'setup'].includes(scene) ? 'phone' : 'device');
    return;
  }
  sendDevice({ type: 'device-navigate', mode: 'bobo-stories' });
  notice(status === 'active' ? 'VIP 在期' : 'VIP 已到期', status === 'active'
    ? 'VIP 内容可直接播放，手机点播后，设备同步进入播放器。'
    : '选择 VIP 内容后，设备显示二维码，家长可用手机扫码续费。');
  flushCast();
};

function startScenario({ status, scene }) {
  const restoreFamily = scene && scene !== 'setup' && phoneBinding !== 'bound';
  if (restoreFamily && !prepareShowcaseFamily()) return storageError();
  const id = globalThis.crypto?.randomUUID?.() || `scenario-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  pendingScenario = { id, status, scene, ready: new Set() };
  selectScene(null);
  setResetConfirmation(false);
  updateReviewControls();
  // A fragment-only change keeps the onboarding module's old unbound snapshot.
  if (restoreFamily) phone.contentWindow.location.replace('./interaction.html?frame=phone');
  else sendScenario();
}
membershipScenarios.forEach(button => button.addEventListener('click', () => startScenario({ status: button.dataset.scenario })));
sceneButtons.forEach(button => button.addEventListener('click', () => {
  const scene = button.dataset.showcase;
  if (!SHOWCASE_SCENES.has(scene)) return;
  if (mobileLayout.matches) button.scrollIntoView({
    inline: 'center', block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
  startScenario({ scene, status: scene === 'vip' ? 'expired' : null });
}));
phoneShortcuts.forEach((button) => button.addEventListener('click', () => {
  showPanel('phone');
  sendPhone({ type: 'phone-navigate', screen: button.dataset.phoneScreen });
}));
unbind.addEventListener('click', () => {
  showPanel('device');
  sendPhone({ type: 'phone-navigate', screen: 'home' });
  sendDevice({ type: 'device-start-binding' });
});
networkToggle.addEventListener('click', () => sendDevice({ type: 'device-set-network', online: !deviceStatus.network }));
restartSetup.addEventListener('click', () => {
  showPanel('phone');
  sendDevice({ type: 'device-set-network', online: true });
  sendDevice({ type: 'device-start-binding' });
  sendPhone({ type: 'phone-setup' });
  notice('重走新手引导', '已保留家庭语音、对话、收听记录和晚安计划，可在手机重新扫码绑定。');
});

window.addEventListener('message', (event) => {
  if (event.origin !== targetOrigin) return;
  if (pendingScenario && event.data?.type === 'review-scenario-ready' && event.data.requestId === pendingScenario.id) {
    if (event.source === phone.contentWindow) pendingScenario.ready.add('phone');
    if (event.source === device.contentWindow) pendingScenario.ready.add('device');
    applyScenario();
    return;
  }
  if (event.source === phone.contentWindow) {
    if (event.data?.type === 'phone-reload-demo') return reload();
    if (event.data?.type === 'phone-demo-ready') {
      phoneBinding = ['bound', 'scanned'].includes(event.data.binding) ? event.data.binding : 'unbound';
      updateReviewControls();
      if (!device.hasAttribute('src')) startDevice();
      if (deviceStatus) sendPhone(deviceStatus);
    }
    if (event.data?.type === 'phone-demo-stage') {
      const stepChanged = phoneStep !== event.data.step;
      phoneStep = event.data.step;
      phoneBinding = event.data.binding;
      phoneScreen = event.data.screen;
      updateReviewControls();
      const hint = pairingHints[phoneStep];
      if (phoneStep === 'scan' && currentScene === 'setup') guideScene('setup');
      else if (hint) notice(...hint);
      else if (phoneStep === 'app' && deviceStatus) {
        if (stepChanged && currentScene === 'setup') selectScene(null);
        if (stepChanged && !currentScene) notice(...connectionNotices[connectionState(deviceStatus)]);
        flushCast();
      }
    }
    if (event.data?.type === 'phone-forget-binding') sendDevice({ type: 'device-start-binding' });
    if (isPhoneMessage(event.data?.type)) {
      sendDevice(event.data);
      if (isDeviceCommand(event.data.type)) pulse('下发设置');
      if (event.data.type === 'device-incoming-call') pulse('发起通话');
      if (event.data.type === 'device-voice-message') pulse('语音消息');
      if (event.data.type === 'device-incoming-call') notice('家长正在呼叫', '等待设备接通。');
      if (event.data.type === 'device-set-disabled') notice('上课设置已下发', '等待设备确认。');
      if (event.data.type === 'device-voice-message') notice('语音消息已送达', `设备上出现${event.data.caller || '家长'}的语音提醒。`);
      if (event.data.type === 'device-bind-complete') notice('正在连接设备', '等待设备确认绑定。');
    }
    if (event.data?.type === 'cast-album' && typeof event.data.albumId === 'string') {
      castAlbum(event.data.albumId, event.data.episodeId);
    }
    if (event.data?.type?.startsWith('device-') && !isPhoneMessage(event.data.type)) warnUnknown('联调页（手机端）', event.data);
    if (event.data?.type === 'purchase-completed') {
      if (deviceStatus?.online) pulse('VIP 秒解锁');
      if (deviceStatus?.online) notice('支付成功', '手机会员已更新，设备将同步权益。');
      else notice(deviceStatus?.powered ? '支付成功 · 4G 流量年卡已过期' : '支付成功 · 设备未开机', '手机会员已更新，设备开机并联网后会同步权益。');
    }
  }
  if (event.source === device.contentWindow) {
    if (isDeviceReply(event.data?.type)) sendPhone(event.data);
    if (event.data?.type === 'device-camera-result') pulse('拍照识别', true);
    if (event.data?.type === 'device-call-state' && event.data.state === 'outgoing') pulse('发起通话', true);
    if (event.data?.type?.startsWith('device-') && !isDeviceMessage(event.data.type)) warnUnknown('联调页（设备端）', event.data);
    if (event.data?.type === 'device-status') {
      syncConnection(event.data);
      updateReviewControls();
    }
    if (event.data?.type === 'device-bind-result' && event.data.ok === false) notice('连接未完成', event.data.reason);
    if (event.data?.type === 'device-call-state') notice(
      event.data.state === 'active' ? '通话已接通' : event.data.state === 'incoming' ? '设备正在响铃' : event.data.state === 'outgoing' ? '设备正在呼叫家长' : '通话已结束',
      event.data.state === 'active' ? '短按返回键或点击挂断结束。' : '设备会恢复来电前的播放状态。');
    if (event.data?.type === 'device-command-result') notice(
      event.data.status === 'applied' ? '设置已生效' : '设备没有执行',
      event.data.status === 'applied' ? '' : (event.data.reason || '请稍后重试。'));
    if (event.data?.type === 'device-camera-result') notice('拍照识别完成', `设备认出了：${event.data.label}`);
    if (event.data?.type === 'device-sos') {
      const { phase, call, location } = event.data;
      if (mobileJump.hasAttribute('data-sos') && phase !== 'calling') hideJump();
      sosCalling = phase === 'calling';
      const result = { connected: '紧急通话已结束', unanswered: '家长未接通', unavailable: '流量年卡已过期，无法呼叫' };
      if (phase === 'result') notice(result[call] || 'SOS 已结束', location === 'sent' ? '位置已发给家长。' : '位置发送失败。');
      if (phase === 'calling') pulse('紧急 SOS', true);
      if (phase === 'countdown' && currentScene !== 'sos') notice('SOS 倒计时', '倒计时内可以在设备上取消。');
      if (phase === 'calling') notice('正在紧急呼叫家长', '已在家长端弹出紧急提醒，等待接听。');
      if (phase === 'connected') notice('紧急通话已接通', '可在双端任意一侧挂断。');
      if (phase === 'canceled') notice('已取消 SOS', '设备已返回原来的页面。');
    }
    if (event.data?.type === 'device-size' && Number.isFinite(event.data.height) && event.data.height >= 200 && event.data.height <= 3000) {
      // Apply the host breakpoints at first layout, before the shell artwork finishes loading.
      syncDeviceLayout();
      device.style.height = `${event.data.height}px`;
    }
    if (event.data?.type === 'open-purchase') {
      notice('已打开家长会员页', '家长确认后，设备同步解锁。');
      showPanel('phone');
      sendPhone({ type: 'open-purchase', albumId: event.data.albumId, renewal: event.data.renewal === true });
    }
    if (event.data?.type === 'device-paywall' && currentScene !== 'vip') notice('设备等待家长扫码', `《${event.data.title}》需要 VIP。点击设备下方「模拟扫码」打开手机会员页，也可以到家长消息查看对应专辑提醒。`);
    if (event.data?.type === 'device-membership') {
      if (event.data.phase === 'renewing') notice('等待扫码续费', '手机扫码续费后，手机和设备的会员有效期自动延长。');
      else if (event.data.continuation === 'playing') notice('购买成功 · 内容已解锁', '设备将自动接着播放。');
      else if (event.data.continuation === 'paused') notice('购买成功 · 内容已解锁', '设备将打开播放器，点播放键即可收听。');
      else {
        const membership = membershipStatus(commerce.getState());
        if (membership.active) notice('VIP 在期', `会员有效期至 ${expiryDate(membership.expiresAt)}，VIP 内容可以直接播放。`);
        else notice('VIP 已到期', '请扫码续费，续费后可继续收听 VIP 内容。');
      }
    }
    if (event.data?.type === 'device-schedule-result') {
      const phase = event.data.phase;
      const copy = {
        started: ['睡前故事开始', `播完自动停止，最长播放 ${event.data.minutes} 分钟。`],
        waiting: ['定时熏听等待会员权益', '计划时间后 10 分钟内开通会员，可自动补播。'],
        skipped: ['定时熏听已跳过', { focus: '当时在上课禁用时段。', limit: '当天使用时长已用完。', late: '已过补播时间，将等待下次计划。', 'no-recording': '原选专辑暂无录音，请在晚安安排中换选一本。' }[event.data.reason]],
        ended: ['定时熏听结束', '音量已渐弱并暂停，设备回到原状态。'],
      }[phase];
      if (copy) notice(copy[0], copy[1]);
    }
    if (event.data?.type === 'device-cast-rejected') {
      pendingCastId = null;
      notice('设备未开始投播', event.data.reason);
    }
    if (event.data?.type === 'device-playing') {
      const title = `《${event.data.title}》`;
      if (event.data.albumId === pendingCastId) {
        pendingCastId = null;
        pulse('投播' + title);
      }
      if (currentScene === 'story' && event.data.albumId === 'classics-west') return guideScene('story');
      if (event.data.autoplay === false) notice('设备已打开播放器', `${title}已同步到设备，点播放键即可收听。`);
      else notice('设备开始播放', `${title}已同步到设备，可在设备上暂停、选集或使用 AI问问。`);
    }
  }
});

const phoneEntry = new URL('./interaction.html?frame=phone', location.href);
if (setupRequested) phoneEntry.searchParams.set('setup', '1');
phoneEntry.hash = location.hash || params.get('phoneScreen') || 'home';
// Entry actions are consumed once so refreshing starts a new walkthrough.
const entryUrl = new URL(location.href);
entryUrl.searchParams.delete('stage');
entryUrl.searchParams.delete('fresh');
entryUrl.searchParams.delete('cast');
entryUrl.searchParams.delete('phoneScreen');
entryUrl.searchParams.delete('setup');
entryUrl.hash = '';
history.replaceState(history.state, '', entryUrl);
phone.addEventListener('load', () => {
  bindReviewDismissal(phone.contentWindow);
  if (pendingScenario) sendScenario();
  if (deviceStatus) sendPhone(deviceStatus);
});
device.addEventListener('load', () => {
  bindReviewDismissal(device.contentWindow);
  if (presenting()) sendDevice({ type: 'device-presentation', enabled: true });
  if (pendingScenario) sendScenario();
  sendDevice({ type: 'device-status-request' });
});
updateReviewControls();
startDevice();
phone.src = phoneEntry.href;
