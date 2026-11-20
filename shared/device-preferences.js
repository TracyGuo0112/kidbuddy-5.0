export const devicePreferencesKey = 'kidbuddy-device-prefs.v1';

export function readDevicePreferences() {
  let stored;
  try { stored = JSON.parse(localStorage.getItem(devicePreferencesKey)); }
  catch { /* Keep defaults when preview storage is unavailable. */ }
  return {
    autoAnswer: stored?.autoAnswer === true,
    autoPlay: stored?.autoPlay !== false,
  };
}

export function setDevicePreference(name, value) {
  const preferences = readDevicePreferences();
  if (!Object.hasOwn(preferences, name) || typeof value !== 'boolean') return preferences;
  preferences[name] = value;
  try { localStorage.setItem(devicePreferencesKey, JSON.stringify(preferences)); }
  catch { /* The preview may disable storage. */ }
  return preferences;
}
