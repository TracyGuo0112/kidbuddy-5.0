export function renderCategoryIcon(collection, id, artwork) {
  return collection.id === 'science' ? '<img src="./assets/world-science-lab.svg" alt="" draggable="false">' : artwork(collection.artwork, `${id}-${collection.artwork}`);
}
