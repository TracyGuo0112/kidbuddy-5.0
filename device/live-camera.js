export function createLiveCamera(onUpdate) {
  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  video.autoplay = true;
  video.setAttribute('aria-label', '实时取景');
  let generation = 0;
  let stream = null;
  let kind = 'off';
  function stop() {
    generation++;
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
      onUpdate();
    } catch {
      if (run !== generation) return;
      stop();
      kind = 'unavailable';
      onUpdate();
    }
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
    start, stop, photo, video,
    get kind() { return kind; },
    attach(node) {
      if (node && ['loading', 'live'].includes(kind) && video.parentNode !== node) node.prepend(video);
    },
  };
}
