import { worldCollections } from '../device/world-library.js';

export const deviceWhitelistKey = 'kidbuddy.device-whitelist.v1';
export const parentWhitelistKey = 'kidbuddy.parent-whitelist.v1';

export function normalizeWhitelist(value) {
  const selected = new Set(Array.isArray(value?.categories) ? value.categories : []);
  const categories = worldCollections.map(collection => collection.id).filter(id => selected.has(id));
  return { enabled: value?.enabled === true && categories.length > 0, categories };
}

export function readWhitelist(key) {
  try { return normalizeWhitelist(JSON.parse(localStorage.getItem(key))); }
  catch { return normalizeWhitelist(null); }
}

export function writeWhitelist(key, value) {
  const config = normalizeWhitelist(value);
  try { localStorage.setItem(key, JSON.stringify(config)); }
  catch { /* The device can apply the current session's selection without storage. */ }
  return config;
}

export function isAlbumAllowed(albumId, whitelist, collections = worldCollections) {
  if (!whitelist?.enabled || albumId === 'play-theatre') return true;
  if (!Array.isArray(whitelist.categories)) return false;
  return collections.some(({ id, albums }) =>
    whitelist.categories.includes(id) && albums.some(album => album.id === albumId));
}
