import { boboPageOrder } from './bobo-carousel.js';

export const childPages = boboPageOrder;
export const canNavigateWhileRestricted = (mode) => ['home', 'bobo-family', 'family'].includes(mode);

export function childPageDestination(mode, direction) {
  const index = childPages.indexOf(mode);
  if (index < 0 || !['left', 'right'].includes(direction)) return null;
  return childPages[index + (direction === 'right' ? 1 : -1)] ?? null;
}

export function backDestination({ mode, queueOpen = false, playerOrigin = 'world', collectionOrigin = 'world', chatOrigin = 'home' }) {
  if (queueOpen) return 'close-queue';
  if (mode === 'album') return playerOrigin;
  if (mode === 'story') return 'chat';
  if (mode === 'chat') return chatOrigin;
  if (mode === 'albums') return collectionOrigin;
  if (mode === 'catalog') return 'world';
  if (['recent', 'subscriptions'].includes(mode)) return 'mine';
  if (mode === 'mine') return 'settings';
  if (mode === 'settings') return 'bobo-settings';
  if (mode === 'family') return 'bobo-family';
  if (mode === 'world') return 'bobo-stories';
  if (mode === 'english') return 'bobo-english';
  if (mode === 'explore') return 'bobo-explore';
  if (mode === 'games') return 'bobo-play';
  if (mode === 'feelings') return 'bobo-feelings';
  if (mode === 'search') return 'catalog';
  return 'home';
}
