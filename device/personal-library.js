export const personalLibraryKey = 'qiduoduo-device-personal-library-v4';

export function normalizeLibrary(value, collections) {
  const albums = new Map(collections.flatMap((collection) => collection.albums).map((album) => [album.id, album]));
  const subscriptions = [...new Set(Array.isArray(value?.subscriptions) ? value.subscriptions : [])].filter((id) => albums.has(id));
  const seen = new Set();
  const recent = (Array.isArray(value?.recent) ? value.recent : []).filter((item) => {
    const album = albums.get(item?.albumId);
    if (!album || seen.has(item.albumId) || !album.episodes.some((episode) => episode.id === item.episodeId)) return false;
    seen.add(item.albumId);
    return true;
  }).slice(0, 20).map((item) => ({
    albumId: item.albumId,
    episodeId: item.episodeId,
    elapsed: Number.isFinite(item.elapsed) ? Math.max(0, item.elapsed) : 0,
    ...(Number.isFinite(item.playedAt) ? { playedAt: item.playedAt } : {}),
  }));
  return { subscriptions, recent };
}

export function toggleSubscription(library, albumId) {
  return { ...library, subscriptions: library.subscriptions.includes(albumId)
    ? library.subscriptions.filter((id) => id !== albumId) : [...library.subscriptions, albumId] };
}

export function rememberPlayback(library, entry) {
  return { ...library, recent: [{ ...entry }, ...library.recent.filter((item) => item.albumId !== entry.albumId)].slice(0, 20) };
}
