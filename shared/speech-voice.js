const MANIFEST_PRELOAD_DELAY_MS = 2500;
let manifest;
function loadVoiceManifest() {
  return manifest ??= import('./voice-manifest.js').catch(() => {
    manifest = null;
    console.warn('[kidbuddy] 语音索引加载失败，将尝试实时合成');
    return null;
  });
}
setTimeout(loadVoiceManifest, MANIFEST_PRELOAD_DELAY_MS);

const LOCAL_TIMEOUT_MS = 10000;
const MAX_LOCAL_CHARS = 300;
const VOICE_LOAD_MS = 350;
const SEGMENT_PAUSE_MS = 220;
const AUDIO_STALL_MS = 15000;
const MUTED_DELAY_MS = 800;
const UNAVAILABLE_DELAY_MS = 1600;
let localAvailable = ['127.0.0.1', 'localhost'].includes(globalThis.location?.hostname);

function priority({ name }) {
  if (/ting[ -]?ting|compact/i.test(name)) return 0;
  if (/natural|online|google|siri|enhanced|premium/i.test(name)) return 4;
  if (/xiaoxiao|xiaoyi|yunxi/i.test(name)) return 3;
  if (/meijia|sinji/i.test(name)) return 2;
  return 1;
}

async function preferredVoice(synth, lang) {
  if (!synth.getVoices().length) {
    // Chromium may publish its voice list only after the first request.
    await new Promise(resolve => {
      const ready = () => {
        clearTimeout(timer);
        synth.removeEventListener('voiceschanged', ready);
        resolve();
      };
      const timer = setTimeout(ready, VOICE_LOAD_MS);
      synth.addEventListener('voiceschanged', ready);
    });
  }
  const language = lang.split('-')[0].toLowerCase();
  return synth.getVoices()
    .filter(voice => voice.lang.toLowerCase().split(/[-_]/)[0] === language)
    .sort((a, b) => priority(b) - priority(a) || Number(b.lang === lang) - Number(a.lang === lang))[0];
}

async function requestClip(text, lang, controller) {
  const voice = lang === 'en-US' ? 'en-US-AnaNeural' : 'zh-CN-XiaoyiNeural';
  const query = new URLSearchParams({ text, lang, voice });
  const timer = setTimeout(() => {
    localAvailable = false;
    controller.abort();
  }, LOCAL_TIMEOUT_MS);
  try {
    const response = await fetch('/api/tts?' + query, { signal: controller.signal });
    if ([404, 503, 504].includes(response.status)) localAvailable = false;
    if (response.ok && response.headers.get('Content-Type')?.startsWith('audio/')) return await response.blob();
  } catch {
    // An interrupted turn must not disable TTS for the next one.
    if (!controller.signal.aborted) localAvailable = false;
  } finally {
    clearTimeout(timer);
  }
}

export function createSpeechVoice(getVolume, onBeat) {
  let current;
  let timer;
  function stop() {
    clearTimeout(timer);
    const previous = current;
    current = null;
    previous?.cancel?.();
  }

  async function speak(text, onEnd, { lang, rate = 1, src, verbatim } = {}) {
    stop();
    const turn = current = {};
    const volume = Math.min(1, Math.max(0, getVolume() / 100));
    const speed = Math.max(0.6, Math.min(1.4, rate));
    const language = lang || (/[a-z]/i.test(text) && !/\p{Script=Han}/u.test(text) ? 'en-US' : 'zh-CN');
    const finish = () => {
      if (current !== turn) return;
      stop();
      onEnd?.();
    };
    if (!volume) {
      timer = setTimeout(finish, MUTED_DELAY_MS);
      return;
    }

    function play(url, temporary = false) {
      const audio = new Audio(url);
      turn.cancel = () => {
        audio.onended = audio.onerror = audio.ontimeupdate = audio.onloadedmetadata = null;
        audio.pause();
        if (temporary) URL.revokeObjectURL(url);
      };
      audio.volume = volume;
      audio.playbackRate = speed;
      audio.ontimeupdate = audio.onloadedmetadata = () => {
        if (current !== turn) return;
        clearTimeout(timer);
        timer = setTimeout(failed, AUDIO_STALL_MS);
        onBeat?.();
      };
      audio.onended = finish;
      const failed = () => {
        if (current !== turn) return;
        console.warn('[kidbuddy] 语音播放失败，请点击屏幕后重试');
        finish();
      };
      timer = setTimeout(failed, AUDIO_STALL_MS);
      audio.onerror = failed;
      audio.play().catch(failed);
    }

    async function speakDynamic() {
      if (localAvailable && Array.from(text).length <= MAX_LOCAL_CHARS) {
        const controller = new AbortController();
        turn.cancel = () => controller.abort();
        const blob = await requestClip(text, language, controller);
        if (current !== turn) return;
        if (blob?.size) return play(URL.createObjectURL(blob), true);
      }
      const synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance) {
        timer = setTimeout(finish, UNAVAILABLE_DELAY_MS);
        return;
      }
      const voice = await preferredVoice(synth, language);
      if (current !== turn) return;
      const line = new SpeechSynthesisUtterance(text);
      Object.assign(line, { lang: language, volume, rate: speed });
      if (voice) line.voice = voice;
      line.onboundary = onBeat || null;
      line.onend = line.onerror = finish;
      turn.cancel = () => {
        line.onend = line.onerror = line.onboundary = null;
        synth.cancel();
      };
      // Some engines never dispatch the end event.
      timer = setTimeout(finish, Math.max(5000, text.length * 500 / speed));
      synth.speak(line);
    }

    if (src) return play(src);
    const clips = await loadVoiceManifest();
    if (current !== turn) return;
    const clip = clips?.lookupVoiceClip(text, { lang: language, verbatim });
    if (clip) play(clip);
    else speakDynamic();
  }

  function speakSequence(segments, onEnd) {
    stop();
    const queue = segments.filter(item => item?.text?.trim());
    function next() {
      const item = queue.shift();
      if (!item) return onEnd?.();
      speak(item.text, () => {
        if (queue.length) timer = setTimeout(next, SEGMENT_PAUSE_MS);
        else onEnd?.();
      }, item);
    }
    next();
  }
  return { speak, speakSequence, stop };
}
