// 手机 ↔ 设备消息协议：所有白名单的唯一来源。
//
// 以前同一份类型清单散在三处（联调页中转、家长端转发、设备端分发），
// 新增一条消息漏改任何一处都会静默失败、没有任何报错。现在统一从这里取。
//
// 新增一条消息的步骤：
//   1. 在对应集合里登记类型；需要回执的命令写进 DEVICE_COMMANDS；
//   2. 设备端在 system-controller.js 或 device.js 里加 handler；
//   3. 联调页/家长端不用再改，集合会自动带过去。
// 漏改第 1 步时，两端都会在控制台打「未登记的消息类型」告警，不再是静默失败。

// Host-only presentation commands must never be relayed from a phone subview.
export const HOST_EVENTS = new Set([
  'device-showcase', 'device-presentation', 'device-navigate', 'review-scenario-change',
  'phone-open-secret-dialog', 'phone-navigate', 'phone-setup', 'open-purchase', 'cast-album',
]);
export const SHOWCASE_SCENES = new Set(['story', 'english', 'bean', 'seed', 'secret', 'sos', 'vip', 'setup']);

/** 手机 → 设备：需要回执的命令。key 是消息类型，value 是设备侧设置名。 */
export const DEVICE_COMMANDS = {
  'device-set-disabled': 'focus',
  'device-set-camera-enabled': 'camera',
  'device-set-volume': 'volume',
  'device-set-brightness': 'brightness',
  'device-set-daily-limit': 'dailyLimit',
  'device-set-schedule': 'schedule',
  'device-set-focus': 'focusPlan',
  'device-set-ai': 'ai',
  'device-set-proactive': 'proactive',
  'device-set-whitelist': 'whitelist',
  'device-set-age': 'ageGroup',
};

/** 手机 → 设备：单向请求 / 事件（不回执，或回执由业务自己处理）。 */
export const PHONE_EVENTS = new Set([
  'device-incoming-call',
  'device-call-end',
  'device-call-answer',
  'device-sos-answer',
  'device-sos-decline',
  'device-binding-scan',
  'device-bind-complete',
  'device-voice-message',
  'device-family',
  'device-ota-available',
  'device-status-request',
  'device-location-request',
  'device-start-binding',
  'device-set-network',
]);

/** 设备 → 手机：需要转发给家长端的回包 / 状态。 */
export const DEVICE_REPLIES = new Set([
  'device-call-state',
  'device-camera-result',
  'device-sos',
  'device-binding-scan-result',
  'device-bind-state',
  'device-bind-result',
  'device-command-result',
  'device-status',
]);

/** 设备 → 手机：只在联调页内消费，不转发给家长端。 */
export const DEVICE_UI_EVENTS = new Set([
  'device-membership',
  'device-paywall',
  'device-playing',
  'device-cast-rejected',
  'device-schedule-result',
  'device-size',
  'open-purchase',
  'review-scenario-ready',
]);

/** 家长端向上转发给联调页：命令 + 有联动副作用的事件。 */
export const PHONE_RELAY = new Set([
  ...Object.keys(DEVICE_COMMANDS),
  'device-incoming-call',
  'device-call-end',
  'device-call-answer',
  'device-sos-answer',
  'device-sos-decline',
  'device-voice-message',
  'device-ota-available',
]);

/** 联调页把设备回包广播回手机 iframe 的类型。 */
export const DEVICE_REPLY_RELAY = new Set([
  'device-call-state',
  'device-camera-result',
  'device-sos',
  'device-bind-state',
]);

export const isDeviceCommand = (type) => Object.hasOwn(DEVICE_COMMANDS, type);
export const isPhoneMessage = (type) => isDeviceCommand(type) || PHONE_EVENTS.has(type);
export const isDeviceReply = (type) => DEVICE_REPLIES.has(type);
export const isDeviceUiEvent = (type) => DEVICE_UI_EVENTS.has(type);
export const isDeviceMessage = (type) => isDeviceReply(type) || isDeviceUiEvent(type);
export const commandNameOf = (type) => DEVICE_COMMANDS[type] ?? null;

/** 未登记消息的统一告警（只在开发期出现，不会中断流程）。 */
export const warnUnknown = (side, message) => {
  const type = message?.type;
  if (typeof type !== 'string') return;
  console.warn(`[kidbuddy] ${side}收到未登记的消息类型：${type}`, message);
};
