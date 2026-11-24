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
