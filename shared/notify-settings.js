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

export function writeNotifySettings(patch) {
  const settings = { ...readNotifySettings(), ...patch };
  try { localStorage.setItem(notifySettingsKey, JSON.stringify(settings)); }
  catch { return false; }
  window.dispatchEvent(new Event('notify-settings-change'));
  return true;
}
