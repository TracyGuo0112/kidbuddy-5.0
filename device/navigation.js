import { boboModes } from './bobo-carousel.js?v=v7.3';

export const childPages = ['mine', 'home', ...boboModes.map(({ mode }) => mode)];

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
  if (mode === 'mine') return 'home';
  if (mode === 'world') return 'bobo-stories';
  return 'home';
}
