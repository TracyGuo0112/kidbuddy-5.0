export const notifySettingsKey = 'kidbuddy-parent-notify-settings.v1';

// 「孩子想听 VIP 提醒」默认常开、不可关闭（系统内置 22:00–07:00 夜间静默与 24h 同专辑去重）。
export const defaultNotifySettings = Object.freeze({ remindersEnabled: true });

export function readNotifySettings() {
  return { ...defaultNotifySettings, remindersEnabled: true };
}
