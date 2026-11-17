import { worldCollections } from '../device/world-library.js';

export { worldCollections };
export const playableAlbums = worldCollections.flatMap((collection) => collection.albums);

// Phone-only titles keep their own identities instead of casting unrelated device albums.
export const phoneAlbums = [
  ...playableAlbums,
  {
    id: 'phone-cat-nine', title: '猫小九历险记', access: 'vip',
    cover: './assets/children-home-reference.jpg', crop: [87, 1407, 309, 313],
    benefit: '跟随奇幻冒险展开想象，在故事中感受勇气和友谊。',
  },
  {
    id: 'phone-tingting-poems', title: '婷婷唱古文·唐诗宋词', access: 'free',
    cover: './assets/children-home-reference.jpg', crop: [489, 1407, 311, 313],
    benefit: '在诗词的韵律中认识汉字，感受传统文化。',
  },
];

export const castableAlbumIds = new Set(playableAlbums.map((album) => album.id));
