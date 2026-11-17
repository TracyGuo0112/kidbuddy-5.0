import {
  personalLibraryKey, normalizeLibrary, toggleSubscription, rememberPlayback,
} from '../device/personal-library.js';

export { personalLibraryKey };

const changeEvent = 'qiduoduo-personal-library-change';
const copy = (value) => structuredClone(value);
const availableStorage = () => {
  try { return globalThis.localStorage; } catch { return undefined; }
};

export function createPersonalLibraryStore({ collections, storage = availableStorage(), eventTarget = globalThis.window, onChange = () => {} } = {}) {
  const catalog = Array.isArray(collections) ? collections : [];
  const albumIds = new Set(catalog.flatMap((collection) => collection.albums.map((album) => album.id)));
  const storeId = globalThis.crypto?.randomUUID?.() || `library-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let destroyed = false;
  let writeBlocked = false;
  const normalize = (value) => normalizeLibrary(value, catalog);
  const parse = (value) => {
    try { return normalize(JSON.parse(value)); } catch { return normalize(null); }
  };
  const readStored = () => {
    try {
      if (!storage || writeBlocked) return null;
      return parse(storage.getItem(personalLibraryKey));
    } catch { return null; }
  };
  let state = readStored() || normalize(null);
  const adopt = (value, notify = true) => {
    const next = normalize(value);
    if (JSON.stringify(next) === JSON.stringify(state)) return false;
    state = next;
    if (notify && !destroyed) onChange(copy(state));
    return true;
  };
  const publish = () => {
    if (destroyed || !eventTarget?.dispatchEvent) return;
    const detail = { key: personalLibraryKey, source: storeId, state: copy(state), persisted: Boolean(storage) && !writeBlocked };
    const EventConstructor = eventTarget.CustomEvent || globalThis.CustomEvent;
    if (EventConstructor) eventTarget.dispatchEvent(new EventConstructor(changeEvent, { detail }));
    else if (globalThis.Event) {
      const event = new Event(changeEvent);
      Object.defineProperty(event, 'detail', { value: detail });
      eventTarget.dispatchEvent(event);
    }
  };
  const refresh = () => {
    const stored = readStored();
    adopt(stored || state);
    return copy(state);
  };
  const commit = (next) => {
    const changed = adopt(next, false);
    try {
      storage?.setItem(personalLibraryKey, JSON.stringify(state));
      writeBlocked = !storage;
    } catch { writeBlocked = true; }
    if (changed && !destroyed) { onChange(copy(state)); publish(); }
    return copy(state);
  };
  const onStorage = (event) => {
    if (destroyed || (event.key !== personalLibraryKey && event.key !== null)) return;
    if (event.storageArea && event.storageArea !== storage) return;
    if (event.key === personalLibraryKey && event.newValue !== null && typeof event.newValue !== 'string') return;
    adopt(event.key === null ? normalize(null) : parse(event.newValue));
  };
  const onLocalChange = (event) => {
    if (destroyed || event.detail?.key !== personalLibraryKey || event.detail.source === storeId) return;
    // Failed persistence must not let an older stored record replace the shared in-memory state.
    if (event.detail.persisted === false) writeBlocked = true;
    adopt(event.detail.state);
  };
  eventTarget?.addEventListener?.('storage', onStorage);
  eventTarget?.addEventListener?.(changeEvent, onLocalChange);

  return {
    getState: refresh,
    refresh,
    toggleSubscription(albumId) {
      refresh();
      if (!albumIds.has(albumId)) return copy(state);
      return commit(toggleSubscription(state, albumId));
    },
    rememberPlayback(entry) {
      refresh();
      const valid = normalize({ recent: [entry] }).recent[0];
      if (!valid) return copy(state);
      return commit(rememberPlayback(state, valid));
    },
    destroy() {
      destroyed = true;
      eventTarget?.removeEventListener?.('storage', onStorage);
      eventTarget?.removeEventListener?.(changeEvent, onLocalChange);
    },
  };
}
