import { boboPageOrder } from './bobo-carousel.js';

export const childPages = boboPageOrder;
export const canNavigateWhileRestricted = (mode) => ['home', 'bobo-family', 'family', 'family-contacts'].includes(mode);

// Older demo links and player return points can still use the former channel names.
const legacyModes = new Map(Object.entries({
  world: 'bobo-stories',
  search: 'catalog',
  explore: 'bobo-explore',
  family: 'bobo-family',
  settings: 'bobo-settings',
  'bobo-play': 'games',
  mine: 'settings-list',
}));
export const resolveDeviceMode = (mode) => legacyModes.get(mode) ?? mode;

export function childPageDestination(mode, direction) {
  const index = childPages.indexOf(mode);
  if (index < 0 || !['left', 'right'].includes(direction)) return null;
  return childPages[index + (direction === 'right' ? 1 : -1)] ?? null;
}

export function backDestination({ mode, queueOpen = false, playerOrigin = 'bobo-stories', collectionOrigin = 'catalog', chatOrigin = 'home', soundOrigin, playOrigin }) {
  if (queueOpen) return 'close-queue';
  if (mode === 'album') return playerOrigin;
  if (mode === 'story') return 'chat';
  if (mode === 'chat') return chatOrigin;
  if (mode === 'albums') return collectionOrigin;
  if (mode === 'catalog') return 'bobo-stories';
  if (mode === 'recent' || mode === 'subscriptions') return 'catalog';
  if (mode === 'settings-list') return 'bobo-settings';
  if (mode === 'family-contacts') return 'bobo-family';
  if (mode === 'sound-bean') return playOrigin || 'explore-tools';
  if (mode === 'sound-bean-book') return soundOrigin || 'sound-collection';
  if (mode === 'sound-card') return 'sound-collection';
  if (mode === 'sound-collection') return soundOrigin || 'explore-tools';
  if (mode === 'explore-tools') return 'bobo-explore';
  if (mode === 'companion-story') return 'bobo-growth';
  if (mode.startsWith('play-')) return playOrigin || 'home';
  return 'home';
}
