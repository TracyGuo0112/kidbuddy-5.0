import { firmwareLatestVersion } from '../shared/demo-version.js';
import { renderScreenHeader } from './utility-view.js';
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
  return `<button type="button" class="system-screen boot-screen" data-action="boot-skip" aria-label="跳过开机动画"><video class="boot-video" src="./assets/bobo-boot-animation.mp4" autoplay muted playsinline aria-hidden="true"></video></button>`;
}

export function renderPowerOff(state) {
  return `<section class="system-screen power-off-screen" role="status"><p>${state.device.shuttingDown ? '正在关机…' : '长按电源键开机'}</p></section>`;
}

export function renderBedtime() {
  return `<section class="system-screen bedtime-screen" aria-label="睡前晚安">
    <span class="bedtime-moon" aria-hidden="true">☾</span>
    <div class="bedtime-stars" aria-hidden="true"><i>✧</i><i>✦</i><i>✧</i></div>
    <img src="./assets/bobo-bedtime.webp" alt="戴着睡帽的啵啵">
    <h3>晚安啦</h3><span class="bedtime-volume" aria-hidden="true">◖<i></i></span>
  </section>`;
}

function renderAiDisabled() {
  return `<section class="system-overlay ai-disabled-screen" role="dialog" aria-modal="true" aria-label="家长已关闭 AI">
    <div class="ai-disabled-art"><img src="./assets/children-mascot-transparent.png" alt="啵啵">
      <span aria-hidden="true">${icon('mic')}</span></div>
    <h3>聊天已关闭</h3>
    <button type="button" data-action="ai-disabled-stories">${icon('play')}听故事</button>
  </section>`;
}

export function renderBind(state) {
  const { step } = state.bind;
  let content;
  if (step === 'qr') {
    // 绑定只需要二维码：数字码是内部校验值，不对外展示，避免被当成验证码或设备编号。
    content = `<h3>扫描绑定设备</h3>
      <div class="binding-qr" role="img" aria-label="演示绑定二维码">${bindingQrMarkup}</div>
      <p>${state.device.network ? '用 Kid Buddy App 扫码' : '设备已离线，请联网后扫码'}</p>
      `;
  } else if (step === 'scanned') {
    content = `<span class="system-symbol success-symbol">${icon('check')}</span>
      <h3>二维码已识别</h3>
      <p>${state.device.network ? '请在手机上完成设置' : '联网后可继续绑定'}</p>
      ${button('bind-reset', '重新扫码', 'system-secondary')}`;
  } else {
    content = `<span class="system-symbol success-symbol">${icon('check')}</span><h3>绑定成功</h3>`;
  }
  return `<section class="system-screen bind-screen bind-${step}" role="status">${content}</section>`;
}

export function renderCamera(state) {
  const { phase, item, feed } = state.camera;
  const subject = cameraItems[item] || cameraItems.unclear;
  const switcher = phase === 'idle' ? '<button type="button" class="camera-next-subject" data-action="camera-subject" aria-label="切换演示物品">换物</button>' : '';
  const status = phase === 'recognizing' ? '<span class="system-spinner"></span>让我看一看…'
    : phase === 'shooting' ? '拍好了' : button('camera-shutter', '拍照', 'camera-shutter');
  return `<section class="system-screen camera-screen camera-${phase}" aria-label="拍照取景">
    <div class="camera-live-feed"></div>${feed === 'live' ? '' : `<div class="camera-subject">${cameraArt(item)}</div>`}
    ${renderScreenHeader('拍照识图', { rightHtml: switcher })}<div class="camera-focus"><i></i><i></i><i></i><i></i></div>
    <span class="camera-cross" aria-hidden="true">＋</span><div class="camera-instruction" role="status">
      <small>${feed === 'live' ? '实时取景' : '示例取景'} · 演示识别 ${subject.label}</small>${status}
    </div>${phase === 'shooting' ? '<span class="camera-flash"></span>' : ''}</section>`;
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
  const { phase, countdown, call, location } = state.sos;
  const title = { connected: '家长已接听', unanswered: '家长未接通', unavailable: '暂时无法呼叫' }[call];
  const body = phase === 'countdown' ? `<strong class="sos-countdown" role="status">${countdown}</strong><h3>秒后呼叫家长</h3>${button('sos-cancel', '取消', 'sos-cancel')}`
    : phase === 'calling' ? `<span class="system-symbol">☎</span><h3>正在呼叫家长</h3><p>等待接听</p>${wave()}${button('sos-cancel', '挂断', 'system-secondary')}`
    : `<span class="system-symbol">${call === 'connected' ? icon('check') : '☎'}</span><h3>${title}</h3><p>${location === 'sent' ? '位置已发给家长' : '位置发送失败'}</p>${button(call === 'connected' ? 'sos-done' : 'sos-retry', call === 'connected' ? '完成' : '重试呼叫', 'sos-cancel')}`;
  return `<section class="system-overlay sos-screen" role="dialog" aria-modal="true" aria-label="紧急呼叫"><span class="sos-tag">紧急呼叫</span>${body}</section>`;
}

function renderCameraResult(state) {
  const item = state.overlay.payload?.item || state.camera.item;
  const result = cameraItems[item] || cameraItems.unclear;
  const speaking = state.overlay.payload?.speaking;
  const actions = result.cardId ? `<div class="system-actions">${button('camera-ask', '继续追问')}${button('camera-story', '听相关故事')}</div>` : '';
  return `<section class="system-overlay camera-result-screen" role="dialog" aria-modal="true" aria-label="识别结果">
    <div class="camera-result-art">${cameraArt(item)}</div><div class="camera-result-card">
      <h3>${result.label}${state.overlay.payload.newlyUnlocked ? '<small>✨ 点亮知识卡</small>' : ''}</h3>
      ${result.english ? `<span class="camera-english">${result.english}</span>` : ''}
      <p>${result.answers[normalizeAgeGroup(state.ageGroup)]}</p><div class="camera-speaking" role="status" aria-label="${speaking ? '语音播报中' : '识别结束'}">${speaking ? wave() : ''}</div>
      ${actions}<div class="system-actions">${button('camera-again', '再拍一张', 'system-secondary')}${button('camera-exit', '返回', 'system-secondary')}</div>
    </div></section>`;
}

function renderOta(state) {
  const payload = state.overlay.payload || {};
  const phase = payload.phase || 'prompt';
  const progress = Math.round(payload.progress ?? state.ota.progress ?? 0);
  return `<section class="system-overlay ota-screen" role="dialog" aria-modal="true" aria-label="系统升级"><span class="system-symbol ota-symbol">${icon(phase === 'done' ? 'check' : 'arrow')}</span><h3>${phase === 'prompt' ? '有新的小本领啦' : phase === 'done' ? '升级完成' : phase === 'failed' ? '升级没完成' : '正在升级…'}</h3>${phase === 'prompt' ? `<p class="ota-version">${escapeHTML(state.ota.version)} → ${firmwareLatestVersion}</p><p class="ota-note">本次更新：语音唤醒更稳，修复偶发无声</p><div class="system-actions">${button('ota-start', '立即升级')}${button('overlay-close', '稍后', 'system-secondary')}</div>`
      : phase === 'failed' ? `<p class="ota-note">下载没完成，检查一下网络再试</p><div class="system-actions">${button('ota-start', '重试')}${button('overlay-close', '稍后', 'system-secondary')}</div>` : `<div class="ota-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-label="升级进度"><i style="width:${progress}%"></i></div><strong class="ota-percent">${progress}%</strong>${phase === 'done' ? '<p role="status">正在重启</p>' : ''}`}</section>`;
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
    <div class="quick-readings"><span>Wi-Fi ${state.device.network ? '已连接' : '未连接'}</span><span>${state.device.charging ? '充电中' : '电量'} ${state.device.battery}%</span></div>
    <div class="quick-controls">
      ${renderQuickControl('volume', '声音', state.device.volume)}
      ${renderQuickControl('brightness', '亮度', state.device.brightness)}
    </div>
    <button type="button" class="quick-settings-close" data-action="quick-settings-close" aria-label="收起快捷设置"><span aria-hidden="true"></span></button>
  </section>`;
}

function renderVoiceInbox(state) {
  const messages = [...(state.voiceThread || [])].sort((first, second) => second.at - first.at);
  const clockFormat = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' });
  const rows = messages.map((message) => {
    const who = message.from === 'child' ? '我' : message.sender || '家长';
    const playing = state.voicePlaying === message.id;
    return `<li><button class="voice-inbox-item${message.from === 'child' || message.played ? ' is-played' : ''}${playing ? ' is-playing' : ''}" type="button" data-action="voice-inbox-play" data-id="${escapeHTML(message.id)}" aria-label="播放${escapeHTML(who)}的语音，${message.seconds}秒">
      <span class="voice-inbox-avatar" data-from="${message.from}">${escapeHTML(who.slice(0, 1))}</span>
      <span class="voice-inbox-copy"><strong>${escapeHTML(who)}</strong><small>${message.seconds}″ · ${clockFormat.format(message.at)}</small></span>
      <span class="voice-inbox-state" aria-hidden="true">${playing ? '◼' : '▶'}</span>
    </button></li>`;
  }).join('');
  return `<section class="system-overlay voice-inbox" role="dialog" aria-modal="true" aria-label="语音消息">
    <h3 class="voice-inbox-title">语音消息</h3>
    ${rows ? `<ul class="voice-inbox-list" role="region" aria-label="语音消息列表">${rows}</ul>` : '<p class="voice-inbox-empty">还没有语音消息</p>'}
    <div class="voice-inbox-actions">
      <button class="system-button voice-inbox-reply" type="button" data-action="voice-inbox-reply">说一句</button>
      <button class="system-button system-secondary" type="button" data-action="overlay-close">收起</button>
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
    case 'voice-inbox': return renderVoiceInbox(state);
    case 'disabled': return `<section class="system-overlay disabled-screen" role="dialog" aria-modal="true" aria-label="上课时间"><span class="system-symbol">${icon('book')}</span><h3>现在在上课哦</h3>${button('overlay-close', '知道了')}</section>`;
    default: return '';
  }
}

export function renderSystemNotices(state) {
  if (state.overlay?.type === 'quick-settings') return '';
  // 顶部不再挂「上课中 / 时长已用完 / 无网络」的常驻小条：
  // 禁用靠整屏「现在在上课哦」，时长和断网靠操作时的气泡与播放器里的文案。
  const voiceShortcut = state.voiceMessage && !state.overlay && (state.mode === 'home' || String(state.mode).startsWith('bobo-') || state.mode === 'world');
  return `${state.toast ? `<div class="system-toast ${escapeHTML(state.toast.tone || '')}" role="status">${escapeHTML(state.toast.text)}</div>` : ''}${voiceShortcut ? `<button type="button" class="voice-message-notice" data-action="voice-message-play" aria-label="${state.voiceMessage.playing ? '语音消息播放中' : `播放${escapeHTML(state.voiceMessage.sender || '家长')}的语音消息`}">${icon(state.voiceMessage.playing ? 'pause' : 'play')}<span>${state.voiceMessage.playing ? `正在播放${escapeHTML(state.voiceMessage.sender || '家长')}的语音` : `${escapeHTML(state.voiceMessage.sender || '家长')}发来语音`}</span></button>` : ''}`;
}
