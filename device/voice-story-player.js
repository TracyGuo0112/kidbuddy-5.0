import { voiceStories } from './voice-stories.js';

export function createStoryAudio(onFailure, onEnded, onHeard) {
  const player = new Audio();
  const available = new Map();
  const pending = new Map();
  let selected = '';
  let revision = 0;
  let desiredTime = 0;
  let attempted = false;
  let resumePoint;
  let segmentStart = 0;
  function reportPlayed() {
    if (!selected || !attempted || !Number.isFinite(player.duration)) return;
    const end = player.currentTime;
    if (player.volume > 0 && end > segmentStart) {
      // The native ranges survive a stalled UI timer. The audible interval excludes seeks and muted playback.
      const coverage = [];
      for (let i = 0; i < player.played.length; i++) {
        const left = Math.max(segmentStart, player.played.start(i));
        const right = Math.min(end, player.played.end(i));
        if (right > left) coverage.push([left, right]);
      }
      if (coverage.length) onHeard?.(selected, player.duration, coverage, end);
    }
    segmentStart = end;
  }
  player.addEventListener('ended', () => {
    if (!selected || !player.ended) return;
    reportPlayed();
    onEnded?.(selected);
  });

  async function prepare(id) {
    const story = voiceStories[id];
    if (!story) return;
    if (available.has(id)) return available.get(id);
    if (pending.has(id)) return pending.get(id);
    const request = (async () => {
      const cache = await window.caches?.open('kidbuddy-voice-stories-v1').catch(() => null);
      let response = await cache?.match(story.src);
      if (!response) {
        response = await fetch(story.src);
        if (!response.ok) throw Error('Story audio unavailable');
        await cache?.put(story.src, response.clone()).catch(() => {});
      }
      const url = URL.createObjectURL(await response.blob());
      available.set(id, url);
      return url;
    })().finally(() => pending.delete(id));
    pending.set(id, request);
    return request;
  }

  function sync(track, playback, volume, followTimer = true) {
    const id = track?.id;
    const active = playback?.playing && voiceStories[id];
    const nextVolume = Math.max(0, Math.min(1, volume / 100));
    if ((player.volume === 0) !== (nextVolume === 0) || id !== selected || !active) reportPlayed();
    player.volume = nextVolume;
    if (!active) {
      if (selected) { revision++; selected = ''; player.pause(); }
      return;
    }
    desiredTime = playback.elapsed;
    if (selected === id) {
      if (followTimer && attempted && Math.abs(player.currentTime - desiredTime) > 1.4) {
        reportPlayed();
        segmentStart = desiredTime;
        player.currentTime = desiredTime;
      }
      return;
    }
    const resumeTime = resumePoint?.id === id ? resumePoint.time : undefined;
    resumePoint = null;
    const ticket = ++revision;
    selected = id;
    attempted = false;
    player.pause();
    prepare(id).then((url) => {
      if (ticket !== revision) return;
      if (player.src !== url) player.src = url;
      segmentStart = Number.isFinite(resumeTime) && Math.abs(resumeTime - desiredTime) < 1 ? resumeTime : desiredTime;
      player.currentTime = segmentStart;
      attempted = true;
      return player.play();
    }).catch(() => {
      if (ticket === revision) { selected = ''; onFailure(id); }
    });
  }
  const isCached = (id) => available.has(id);
  const hasEnded = id => selected === id && player.ended;
  const position = id => selected === id && attempted ? player.currentTime : undefined;
  const resumeAt = (id, time) => { resumePoint = { id, time }; };
  return { sync, prepare, isCached, hasEnded, position, resumeAt, reportPlayed };
}
