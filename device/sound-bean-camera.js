import { createLiveCamera } from './live-camera.js';

export function sampleBeanColor(rgba) {
  const counts = { red: 0, yellow: 0, blue: 0, green: 0, white: 0 };
  let dark = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i],
      g = rgba[i + 1],
      b = rgba[i + 2];
    const hi = Math.max(r, g, b),
      lo = Math.min(r, g, b),
      range = hi - lo;
    if (hi <= 27) {
      dark++;
      continue;
    }
    if (range / hi < 0.2) {
      counts.white++;
      continue;
    }
    const hue =
      (360 + 60 * (hi === r ? (g - b) / range : hi === g ? 2 + (b - r) / range : 4 + (r - g) / range)) % 360;
    const color = hue < 31 || hue >= 306 ? 'red' : hue < 76 ? 'yellow' : hue < 173 ? 'green' : 'blue';
    counts[color]++;
  }
  if (dark >= (rgba.length / 4) * 0.8) return 'dark';
  return Object.keys(counts).reduce((a, b) => (counts[b] > counts[a] ? b : a));
}

export function createBeanCamera({ onUpdate, onColor }) {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 32;
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  let color = null;
  let interval;
  const camera = createLiveCamera(() => {
    clearInterval(interval);
    if (camera.kind === 'live') {
      read();
      interval = setInterval(read, 45);
    }
    onUpdate();
  });
  function stop() {
    clearInterval(interval);
    color = null;
    camera.stop();
  }
  function read() {
    const video = camera.video;
    if (camera.kind !== 'live' || !ctx || video.readyState < 2 || !video.videoWidth) return null;
    const w = video.videoWidth,
      h = video.videoHeight,
      n = Math.min(w, h, 32);
    let next;
    try {
      ctx.drawImage(video, Math.floor((w - n) / 2), Math.floor((h - n) / 2), n, n, 0, 0, 32, 32);
      next = sampleBeanColor(ctx.getImageData(0, 0, 32, 32).data);
    } catch {
      return null;
    }
    if (next !== color) {
      color = next;
      onColor(next);
    }
    return color;
  }
  return {
    start() { stop(); return camera.start(); },
    stop, read, photo: camera.photo,
    get kind() { return camera.kind; },
    get color() { return color; },
    attach: camera.attach,
  };
}
