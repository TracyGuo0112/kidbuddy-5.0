export function selectTrack(player, index, count) {
  if (!Number.isInteger(count) || count <= 0 || !Number.isInteger(index) || index < 0 || index >= count) return player;
  return { ...player, index, elapsed: 0, playing: true };
}

export function stepTrack(player, step, count) {
  if (!Number.isInteger(count) || count <= 0 || !Number.isInteger(step)) return player;
  return { ...player, index: ((player.index + step) % count + count) % count, elapsed: 0 };
}

export function seekPlayback(player, delta, duration) {
  if (!player || !Number.isFinite(player.elapsed) || !Number.isFinite(delta) || !Number.isFinite(duration) || duration < 0) return player;
  const elapsed = Math.min(duration, Math.max(0, player.elapsed + delta));
  return elapsed === player.elapsed ? player : { ...player, elapsed };
}

export function advancePlayback(player, tracks) {
  const track = tracks[player.index];
  if (!player.playing || !track) return player;
  const elapsed = Math.min(player.elapsed + 1, track.duration);
  if (elapsed < track.duration) return { ...player, elapsed };
  if (player.repeatMode === 'one') return { ...player, elapsed: 0 };
  if (player.index < tracks.length - 1) return { ...player, index: player.index + 1, elapsed: 0 };
  return { ...player, index: 0, elapsed: 0 };
}
