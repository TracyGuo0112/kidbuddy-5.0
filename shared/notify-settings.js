// 家长端「内容提醒」开关：设备端在做购买请求前会直接读这个键，
// 所以两端不需要为它新增一条消息协议。
export const notifySettingsKey = 'kidbuddy-parent-notify-settings.v1';

export const defaultNotifySettings = Object.freeze({ remindersEnabled: true });

export function readNotifySettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(notifySettingsKey) || 'null');
    return { ...defaultNotifySettings, ...(saved && typeof saved === 'object' ? saved : null) };
  } catch {
    return { ...defaultNotifySettings };
  }
}

export function saveNotifySettings(patch) {
  const next = { ...readNotifySettings(), ...(patch || {}) };
  try { localStorage.setItem(notifySettingsKey, JSON.stringify(next)); } catch { /* 预览环境可能禁用存储 */ }
  return next;
}
