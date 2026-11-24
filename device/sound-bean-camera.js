import { beanColors } from '../shared/sound-bean.js';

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
  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  video.autoplay = true;
  video.setAttribute('aria-label', '实时取景');
  const sample = document.createElement('canvas');
  sample.width = sample.height = 32;
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  let generation = 0;
  let stream = null;
  let interval;
  let kind = 'off';
  let color = null;
  function stop() {
    generation++;
    clearInterval(interval);
    interval = null;
    if (stream)
      for (const track of stream.getTracks()) {
        track.onended = null;
        track.stop();
      }
    stream = null;
    video.pause();
    video.srcObject = null;
    video.remove();
    kind = 'off';
    color = null;
  }
  function read() {
    if (kind === 'sample') return color;
    if (kind !== 'live' || !ctx || video.readyState < 2 || !video.videoWidth) return null;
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
  async function start() {
    stop();
    const run = generation;
    kind = 'loading';
    onUpdate();
    let incoming;
    try {
      incoming = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (run !== generation) {
        incoming.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = incoming;
      video.srcObject = stream;
      await video.play();
      if (run !== generation) return;
      kind = 'live';
      for (const track of stream.getVideoTracks())
        track.onended = () => {
          if (generation === run) {
            stop();
            kind = 'unavailable';
            onUpdate();
          }
        };
      read();
      interval = setInterval(read, 45);
      onUpdate();
    } catch {
      if (run !== generation) return;
      stop();
      kind = 'unavailable';
      onUpdate();
    }
  }
  function useSample(value) {
    if (!Object.hasOwn(beanColors, value)) return;
    if (kind !== 'sample') stop();
    kind = 'sample';
    color = value;
    onUpdate();
    onColor(value);
  }
  function photo() {
    if (kind !== 'live' || video.readyState < 2) return null;
    const edge = Math.min(video.videoWidth, video.videoHeight);
    if (!edge) return null;
    const image = document.createElement('canvas');
    image.width = image.height = 160;
    const context = image.getContext('2d');
    if (!context) return null;
    try {
      context.drawImage(
        video,
        (video.videoWidth - edge) / 2,
        (video.videoHeight - edge) / 2,
        edge,
        edge,
        0,
        0,
        160,
        160,
      );
      return image.toDataURL('image/jpeg', 0.62);
    } catch {
      return null;
    }
  }
  return {
    start,
    stop,
    read,
    photo,
    useSample,
    get kind() {
      return kind;
    },
    get color() {
      return color;
    },
    attach(node) {
      if (node && ['loading', 'live'].includes(kind) && video.parentNode !== node) node.prepend(video);
    },
  };
}
