import { firmwareLatestVersion } from '../shared/demo-version.js';
import { avatarSrcFor, renderScreenHeader } from './utility-view.js';
import { childPages } from './navigation.js';
import { mascot, icon } from './illustrations.js';
import { cameraArt, cameraItems } from './camera-art.js';
import { normalizeAgeGroup } from './config.js';
import { quickLevels, quickLevelIndex, quickLevelLabel } from './quick-levels.js';
import qrcode from '../shared/vendor/qrcode-generator.mjs';

export const demoBindingCode = '268913';

const bindingQr = qrcode(0, 'M');
bindingQr.addData(`Kid Buddy onboarding demo ${demoBindingCode}`);
bindingQr.make();
const bindingQrMarkup = bindingQr.createSvgTag({ cellSize: 2, margin: 8, scalable: true });

const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const button = (action, label, classes = '') => `<button type="button" class="system-button ${classes}" data-action="${action}" aria-label="${label}">${label}</button>`;
const wave = () => `<div class="system-wave" aria-hidden="true">${[3, 6, 9, 5, 10, 7, 4, 8, 5].map((height, index) => `<i style="--wave-height:${height}cqw;--wave-delay:${index * -90}ms"></i>`).join('')}</div>`;
const duration = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

function renderStatusBar(state, clock) {
  const { battery, charging, network, signal } = state.device;
  return `<div class="status-bar" role="group" aria-label="设备状态">
    <span class="signal-bars" role="img" aria-label="${network ? `信号 ${signal} 格` : '没有网络'}">${[1, 2, 3, 4].map((level) => `<i class="${network && signal >= level ? 'is-on' : ''}"></i>`).join('')}</span>
    <time class="status-time">${escapeHTML(clock)}</time>
    <span class="status-battery" role="img" aria-label="电量 ${battery}%${charging ? '，充电中' : ''}"><i style="width:${battery}%"></i>${charging ? '<b>ϟ</b>' : ''}</span>
  </div>`;
}

export function renderBoot() {
  return `<button type="button" class="system-screen boot-screen" data-action="boot-skip" aria-label="跳过开机动画"><video class="boot-video" src="./assets/bobo-boot-animation.mp4" poster="./assets/bobo-front-still.webp" autoplay muted playsinline aria-hidden="true"></video></button>`;
}

export function renderPowerOff(state) {
  return `<section class="system-screen power-off-screen" role="status"><p>${state.device.shuttingDown ? '正在关机…' : '长按电源键开机'}</p></section>`;
}

export function renderBedtime() {
  return `<section class="system-screen bedtime-screen" aria-label="睡前晚安">
    <span class="bedtime-moon" aria-hidden="true">☾</span>
    <div class="bedtime-stars" aria-hidden="true"><i>✧</i><i>✦</i><i>✧</i></div>
    <img src="./assets/bobo-bedtime.webp" alt="戴着睡帽的波波">
    <h3>晚安啦</h3><span class="bedtime-volume" aria-hidden="true">◖<i></i></span>
  </section>`;
}

function renderAiDisabled() {
  return `<section class="system-overlay ai-disabled-screen" role="dialog" aria-modal="true" aria-label="家长已关闭 AI">
    <div class="ai-disabled-art"><img src="./assets/children-mascot-transparent.webp" alt="波波">
      <span aria-hidden="true">${icon('mic')}</span></div>
    <h3>聊天已关闭</h3>
    <button type="button" data-action="ai-disabled-stories">${icon('play')}听故事</button>
  </section>`;
}

export function renderBind(state) {
  const { step, babyName } = state.bind;
  let content;
  if (step === 'qr') {
    // 绑定只需要二维码：数字码是内部校验值，不对外展示，避免被当成验证码或设备编号。
    content = state.device.network
      ? `<h3>扫码绑定波波</h3>
      <div class="binding-qr" role="img" aria-label="演示绑定二维码">${bindingQrMarkup}</div>
      <p>用喜马拉雅儿童 App 扫码</p>`
      : `<span class="system-symbol">4G</span>
      <h3>暂无 4G 网络</h3>
      <p>请移到信号较好的位置</p>
      ${button('bind-reconnect', '重新联网', 'system-secondary')}`;
  } else if (step === 'scanned') {
    content = `<span class="system-symbol success-symbol">${icon('check')}</span>
      <h3>二维码已识别</h3>
      <p>${state.device.network ? '请在手机上完成设置' : '联网后可继续绑定'}</p>
      ${button('bind-reset', '重新扫码', 'system-secondary')}`;
  } else if (step === 'first-meet') {
    const name = babyName || '小宝贝';
    content = `<button type="button" class="first-meet-stage" data-action="first-meet-talk" aria-label="嗨，${escapeHTML(name)}，按住右上物理键和我开始对话">
        <img class="first-meet-bobo" src="./assets/bobo-front-still.webp" alt="波波">
        <span class="bobo-big-rim-key" aria-hidden="true"></span>
        <strong class="first-meet-greeting">嗨，${escapeHTML(name)}！</strong>
      </button>`;
  } else {
    content = `<span class="system-symbol success-symbol">${icon('check')}</span><h3>绑定成功</h3>`;
  }
  return `<section class="system-screen bind-screen bind-${step}" role="status">${content}</section>`;
}

export function renderCamera(state) {
  const { phase, item, feed, mode } = state.camera;
  const title = mode === 'word' ? '拍照识单词' : '拍照识物';
  const switcher = phase === 'idle' ? '<button type="button" class="utility-action-right camera-next-subject" data-action="camera-subject" aria-label="切换演示物品" title="切换物品">↻</button>' : '';
  const status = phase === 'recognizing' ? '<span class="camera-status-pill"><span class="system-spinner"></span>让我看一看…</span>'
    : phase === 'shooting' ? '<span class="camera-status-pill">咔嚓！</span>'
    : '<button type="button" class="camera-shutter-btn" data-action="camera-shutter" aria-label="拍照"><i></i></button>';
  return `<section class="system-screen camera-screen camera-${phase}" aria-label="${title}">
    <div class="camera-live-feed"></div>${feed === 'live' ? '' : `<div class="camera-subject">${cameraArt(item)}</div>`}
    ${renderScreenHeader(title, { rightHtml: switcher })}<div class="camera-focus"><i></i><i></i><i></i><i></i></div>
    <span class="camera-cross" aria-hidden="true">＋</span><div class="camera-instruction" role="status">${status}</div>
    ${phase === 'shooting' ? '<span class="camera-flash"></span>' : ''}</section>`;
}

function renderCall(state) {
  const active = state.call.state === 'active';
  const incoming = state.call.state === 'incoming';
  const seconds = active ? Math.max(0, Math.floor((Date.now() - state.call.startedAt) / 1000)) : 0;
  const caller = escapeHTML(state.call.caller || '家长');
  const label = active ? '通话中' : incoming ? '来电' : '正在呼叫…';
  return `<section class="system-overlay call-screen ${active ? 'call-active' : 'call-ringing'}" role="dialog" aria-modal="true" aria-label="${label}"><div class="call-avatar">${mascot({ mood: active ? 'speaking' : 'happy', id: 'call-mascot' })}</div><h3>${caller}</h3><p class="call-status" role="status">${active ? `<time class="call-duration">${duration(seconds)}</time>` : label}</p>${active ? wave() : ''}<div class="system-actions call-actions">${incoming ? button('call-answer', '接听', 'call-answer') : ''}${button('call-end', '挂断', 'call-end')}</div></section>`;
}

function renderSos(state) {
  const { phase, countdown, call, location, startedAt } = state.sos;
  const elapsed = startedAt ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0;
  const title = { connected: '紧急通话已结束', unanswered: '家长未接通', unavailable: '流量年卡已过期' }[call] || '紧急呼叫已结束';
  const note = call === 'unavailable'
    ? '无法呼叫与发送位置'
    : location === 'sent' ? '位置已发给家长' : '位置发送失败';
  const body = phase === 'countdown'
    ? `<strong class="sos-countdown" role="status">${countdown}</strong><h3>秒后呼叫家长</h3>${button('sos-cancel', '取消', 'sos-cancel')}`
    : phase === 'calling'
      ? `<span class="system-symbol">☎</span><h3>正在呼叫家长</h3><p>位置已发给家长</p>${wave()}${button('sos-cancel', '挂断', 'system-secondary')}`
      : phase === 'connected'
        ? `<span class="system-symbol">☎</span><h3>紧急通话中</h3><p class="call-status" role="status"><time class="sos-duration">${duration(elapsed)}</time></p>${wave()}${button('sos-cancel', '挂断', 'sos-cancel')}`
        : `<span class="system-symbol">${call === 'connected' ? icon('check') : '☎'}</span><h3>${title}</h3><p>${note}</p>${button(call === 'unanswered' ? 'sos-retry' : 'sos-done', call === 'unanswered' ? '重试呼叫' : call === 'unavailable' ? '知道了' : '完成', 'sos-cancel')}`;
  return `<section class="system-overlay sos-screen" role="dialog" aria-modal="true" aria-label="紧急呼叫"><span class="sos-tag">紧急呼叫</span>${body}</section>`;
}

function renderCameraResult(state) {
  const item = state.overlay.payload?.item || state.camera.item;
  const isWord = (state.overlay.payload?.cameraMode || state.camera.mode) === 'word';
  const result = cameraItems[item] || cameraItems.unclear;
  const speaking = state.overlay.payload?.speaking;
  const age = normalizeAgeGroup(state.ageGroup);
  const olderChild = ['6-9', '9-12'].includes(age);
  const shortEnglish = result.shortEnglish || result.english;
  const retakeRight = `<button type="button" class="utility-action-right" data-action="camera-again" aria-label="再拍一张" title="再拍一张">${icon('camera')}</button>`;
  const actions = result.cardId
    ? (isWord
        ? `<div class="system-actions camera-result-actions">${button('camera-replay', '🔊 听发音')}${button('camera-practice-word', 'ABC 练一句', 'camera-story-btn')}</div>`
        : `<div class="system-actions camera-result-actions">${button('camera-ask', '🎤 问一问')}${button('camera-story', '▶ 听故事', 'camera-story-btn')}</div>`)
    : `<div class="system-actions camera-result-actions">${button('camera-again', '📷 再拍一张')}</div>`;
  return `<section class="system-overlay camera-result-screen${olderChild || isWord ? ' is-older' : ''}" role="dialog" aria-modal="true" aria-label="${isWord ? '识单词结果' : '识别结果'}">
    ${renderScreenHeader(isWord && shortEnglish ? shortEnglish : result.label, { rightHtml: result.cardId ? retakeRight : '' })}
    <button type="button" class="camera-result-art" data-action="camera-replay" aria-label="重听${escapeHTML(result.label)}的讲解">
      ${cameraArt(item)}
      ${state.overlay.payload.newlyUnlocked ? '<span class="camera-card-tag">✨ 新卡片</span>' : ''}
      <span class="camera-replay-pill" aria-hidden="true">${speaking ? wave() : '🔊'}</span>
    </button>
    ${isWord && result.cardId ? `<span class="camera-english">${escapeHTML(result.english)} · ${escapeHTML(result.label)}</span>` : olderChild && shortEnglish ? `<span class="camera-english">${escapeHTML(shortEnglish)}</span>` : ''}
    ${!isWord && (olderChild || !result.cardId) ? `<p class="camera-answer-text">${escapeHTML(result.answers[age])}</p>` : ''}
    ${actions}
  </section>`;
}

function renderOta(state) {
  const payload = state.overlay.payload || {};
  const phase = payload.phase || 'prompt';
  const progress = Math.round(payload.progress ?? state.ota.progress ?? 0);
  return `<section class="system-overlay ota-screen" role="dialog" aria-modal="true" aria-label="系统升级" data-target-version="${firmwareLatestVersion}">
    <div class="ota-mascot" aria-hidden="true"><img src="./assets/bobo-front-still.webp" alt=""><span>${phase === 'done' ? '✨' : '🚀'}</span></div>
    <h3>${phase === 'prompt' ? '波波学新本领啦' : phase === 'done' ? '学会啦！' : phase === 'failed' ? '差一点就好' : '正在学新本领…'}</h3>
    ${phase === 'prompt' ? `<p class="ota-note">等一会儿就好，要不要现在升级？</p><div class="system-actions">${button('ota-start', '现在学')}${button('overlay-close', '待会儿', 'system-secondary')}</div>`
      : phase === 'failed' ? `<p class="ota-note">网有点慢，再试一次吧</p><div class="system-actions">${button('ota-start', '再试一次')}${button('overlay-close', '待会儿', 'system-secondary')}</div>`
      : `<div class="ota-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-label="升级进度"><i style="width:${progress}%"></i></div><strong class="ota-percent">${progress}%</strong>${phase === 'done' ? '<p role="status">马上回来哦</p>' : ''}`}
  </section>`;
}

function renderFactoryResetConfirm(state) {
  const payload = state.overlay.payload || { a: 3, b: 4, choices: [10, 12, 14] };
  const answer = payload.a * payload.b;
  const wrong = Boolean(payload.wrong);
  return `<section class="system-overlay reset-confirm-screen" role="dialog" aria-modal="true" aria-label="恢复出厂设置确认">
    ${renderScreenHeader('家长确认', { backAction: 'overlay-close', backLabel: '取消' })}
    <span class="reset-lock-icon" aria-hidden="true">🔒</span>
    <p class="reset-prompt">清本机设置，请家长算一算</p>
    <strong class="reset-math">${payload.a} × ${payload.b} = ?</strong>
    ${wrong ? '<small class="reset-wrong">答案不对，再点一次</small>' : ''}
    <div class="reset-choices">${payload.choices.map((choice) =>
      `<button type="button" class="system-button${choice === answer ? ' is-answer' : ''}" data-action="factory-reset-answer" data-value="${choice}">${choice}</button>`).join('')}</div>
  </section>`;
}

export function renderQuickSettingsHandle() {
  return '<button type="button" class="quick-settings-open" data-action="quick-settings-open" aria-label="下拉快捷设置，调节声音和亮度" title="下拉快捷设置"></button>';
}

function renderQuickControl(setting, label, value) {
  const level = quickLevelIndex(setting, value) + Number(setting === 'brightness');
  const segment = 360 / (quickLevels[setting].length - Number(setting === 'volume'));
  const ring = Array.from({ length: level }, (_, index) =>
    `<circle cx="50" cy="50" r="47" pathLength="360" stroke-dasharray="${segment - 11} 360" stroke-dashoffset="${-segment * index - 3.5}"/>`).join('');
  const symbol = setting === 'volume'
    ? `<path d="M8 35h15l18-18q10-10 10 4v58q0 14-10 4L23 65H8q-8 0-8-8V43q0-8 8-8Z"/>${value > 0 ? '<path class="quick-rays" d="M62 41q7 9 0 18m11-35q18 26 0 52"/>' : ''}`
    : '<circle cx="50" cy="50" r="24"/><path class="quick-rays" d="M50 7v6m0 74v6M7 50h6m74 0h6M20 20l4 4m52 52 4 4m0-60-4 4M24 76l-4 4"/>';
  return `<button type="button" class="quick-control" data-action="quick-${setting}" aria-label="${label}，${quickLevelLabel(setting, value)}，点击调节">
    <svg class="quick-ring" viewBox="0 0 100 100" aria-hidden="true">${ring}</svg>
    <svg class="quick-symbol" viewBox="${setting === 'volume' ? -6 : 0} 0 100 100" aria-hidden="true">${symbol}</svg>
  </button>`;
}

function renderQuickSettings(state, { clock }) {
  return `<section class="system-overlay quick-settings" role="dialog" aria-modal="true" aria-label="快捷设置">
    ${renderStatusBar(state, clock)}
    <div class="quick-controls">
      ${renderQuickControl('volume', '声音', state.device.volume)}
      ${renderQuickControl('brightness', '亮度', state.device.brightness)}
    </div>
    <button type="button" class="quick-settings-close" data-action="quick-settings-close" aria-label="收起快捷设置"><span aria-hidden="true"></span></button>
  </section>`;
}

function renderScreenTimeout(state) {
  const current = state.device.screenTimeoutSec || 30;
  const options = [[15, '15 秒'], [30, '30 秒'], [60, '1 分钟'], [180, '3 分钟']];
  return `<section class="system-overlay settings-sub-overlay" role="dialog" aria-modal="true" aria-label="息屏设置">
    ${renderScreenHeader('息屏设置')}
    <div class="timeout-choices">${options.map(([sec, label]) =>
      `<button type="button" class="system-button${current === sec ? '' : ' system-secondary'}" data-action="screen-timeout-pick" data-seconds="${sec}" aria-pressed="${current === sec}">${label}</button>`).join('')}
    </div>
  </section>`;
}

function renderDeviceInfo(state) {
  const baby = state.bind.babyName || '已绑定宝贝';
  const rows = [
    ['设备名称', 'KidBuddy 波波'],
    ['产品型号', 'KB-500 · 4G'],
    ['系统版本', state.ota.version || 'v4.0.0'],
    ['网络状态', state.device.network ? '4G 已连接' : '未连接'],
    ['设备编号', `KB50-${state.bind.code || '268913'}`],
    ['当前宝贝', baby],
  ].map(([k, v]) => `<li><span>${k}</span><strong>${escapeHTML(v)}</strong></li>`).join('');
  return `<section class="system-overlay settings-sub-overlay" role="dialog" aria-modal="true" aria-label="设备信息">
    ${renderScreenHeader('设备信息')}
    <ul class="device-info-list">${rows}</ul>
  </section>`;
}

function renderPowerConfirm(state) {
  const isReboot = state.overlay?.payload?.kind === 'reboot';
  return `<section class="system-overlay settings-sub-overlay" role="dialog" aria-modal="true" aria-label="${isReboot ? '重启设备' : '关闭设备'}">
    <span class="reset-lock-icon" aria-hidden="true">${isReboot ? '🔄' : '⏻'}</span>
    <h3>${isReboot ? '要重启波波吗？' : '要关机休息了吗？'}</h3>
    <div class="system-actions">
      ${button(isReboot ? 'power-confirm-reboot' : 'power-confirm-shutdown', isReboot ? '立即重启' : '确认关机')}
      ${button('overlay-close', '再玩会儿', 'system-secondary')}
    </div>
  </section>`;
}

function renderVoiceInbox(state) {
  const messages = [...(state.voiceThread || [])].sort((first, second) => second.at - first.at);
  const rows = messages.map((message) => {
    const who = message.from === 'child' ? (message.to ? `我 → ${message.to}` : '我') : message.sender || '家长';
    const roleTag = message.from !== 'child' && message.role === 'friend' ? ' · 朋友' : '';
    const playing = state.voicePlaying === message.id;
    const unread = message.from === 'parent' && !message.played;
    const src = avatarSrcFor(message.sender || who, message.from);
    const avatar = src ? `<img src="${src}" alt="" draggable="false">` : escapeHTML((message.sender || who).slice(0, 1));
    return `<li><button class="voice-inbox-item${message.from === 'child' || message.played ? ' is-played' : ''}${playing ? ' is-playing' : ''}" type="button" data-action="voice-inbox-play" data-id="${escapeHTML(message.id)}" aria-label="播放${escapeHTML(who)}的语音，${message.seconds}秒">
      <span class="voice-inbox-avatar" data-from="${message.role === 'friend' ? 'friend' : message.from}">${avatar}</span>
      <span class="voice-inbox-copy"><strong>${escapeHTML(who)}${roleTag}</strong><small>${message.seconds}″${unread ? ' · 新语音' : ''}</small></span>
      ${unread ? '<i class="voice-inbox-unread" aria-hidden="true"></i>' : ''}
      <span class="voice-inbox-state" aria-hidden="true">${playing ? '◼' : '▶'}</span>
    </button></li>`;
  }).join('');
  return `<section class="system-overlay voice-inbox" role="dialog" aria-modal="true" aria-label="语音消息">
    ${renderScreenHeader('语音消息', { backAction: 'overlay-close', backLabel: '收起' })}
    ${rows ? `<ul class="voice-inbox-list" role="region" aria-label="语音消息列表">${rows}</ul>` : '<p class="voice-inbox-empty">还没有语音消息</p>'}
    <div class="voice-inbox-actions">
      <button class="system-button voice-inbox-reply${state.voiceInboxRecording ? ' is-recording' : ''}" type="button" data-action="voice-inbox-reply" aria-pressed="${Boolean(state.voiceInboxRecording)}">${state.voiceInboxRecording ? (state.voiceInboxRecording.canceled ? '松开取消' : `松开发送 · ${state.voiceInboxRecording.seconds}″`) : '🎤 按住说话'}</button>
    </div>
  </section>`;
}

export function renderOverlay(state, { clock = '' } = {}) {
  switch (state.overlay?.type) {
    case 'ai-disabled': return renderAiDisabled();
    case 'quick-settings': return renderQuickSettings(state, { clock });
    case 'incoming-call':
    case 'call-active': return renderCall(state);
    case 'sos': return renderSos(state);
    case 'camera-result': return renderCameraResult(state);
    case 'ota': return renderOta(state);
    case 'factory-reset-confirm': return renderFactoryResetConfirm(state);
    case 'screen-timeout': return renderScreenTimeout(state);
    case 'device-info': return renderDeviceInfo(state);
    case 'power-confirm': return renderPowerConfirm(state);
    case 'voice-inbox': return renderVoiceInbox(state);
    case 'disabled': return `<section class="system-overlay disabled-screen" role="dialog" aria-modal="true" aria-label="上课时间"><span class="system-symbol">${icon('book')}</span><h3>现在在上课哦</h3>${button('overlay-close', '知道了')}</section>`;
    default: return '';
  }
}

export function renderSystemNotices(state) {
  if (state.overlay?.type === 'quick-settings') return '';
  // 仅在一级主频道显示家长新语音气泡，避免遮挡二级页标题和返回键；首页放左上角，绝不挡波波人脸。
  const voiceShortcut = state.voiceMessage && !state.overlay && childPages.includes(state.mode);
  const sender = state.voiceMessage?.sender || '家长';
  const avatarSrc = voiceShortcut ? avatarSrcFor(sender, 'parent') : '';
  const avatarMarkup = avatarSrc
    ? `<span class="voice-notice-avatar"><img src="${avatarSrc}" alt="" draggable="false"></span>`
    : `<span class="voice-notice-icon">${icon(state.voiceMessage?.playing ? 'pause' : 'play')}</span>`;
  return `${state.toast ? `<div class="system-toast ${escapeHTML(state.toast.tone || '')}" role="status">${escapeHTML(state.toast.text)}</div>` : ''}${voiceShortcut ? `<button type="button" class="voice-message-notice${state.voiceMessage.playing ? ' is-playing' : ''}" data-action="voice-message-play" aria-label="${state.voiceMessage.playing ? '语音消息播放中' : `播放${escapeHTML(sender)}的语音消息`}">${avatarMarkup}<span class="voice-notice-badge" aria-hidden="true">${state.voiceMessage.playing ? '◼' : '▶'}</span></button>` : ''}`;
}
