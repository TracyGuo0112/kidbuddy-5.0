export const deviceControlsKey = 'kidbuddy.device-controls.v1';
export const parentControlsKey = 'kidbuddy.parent-controls.v1';
export const deviceAgeGroupKey = 'kidbuddy.device-age-group.v1';
export const aiIntroductionKey = 'kidbuddy.ai-introduction.v1';

export function readControls(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {}; }
  catch { return {}; }
}

export function saveControl(key, name, value) {
  try { localStorage.setItem(key, JSON.stringify({ ...readControls(key), [name]: value })); }
  catch { /* The preview can continue without storage. */ }
}
