import { boboOutfits, ipFriends } from '../shared/ip-friends.js';
import { endings } from './play-theatre-story.js';
import { soundCards } from './sound-cards.js';
import { intimacyStage } from './companion-progress.js';
import { icon } from './illustrations.js';

import { renderScreenHeader } from './utility-view.js';

export function renderChannelEntry(label, artwork, destination) {
  return `<section class="home-carousel-page bobo-mode-page" aria-label="${label}">
    <button class="bobo-mode-open" type="button" data-mode="${destination}" aria-label="${label}">
      <span class="bobo-mode-art"><img src="./assets/bobo-modes/${artwork}.webp" alt="" draggable="false"></span>
      <span class="bobo-mode-title">${label}</span>
    </button>
  </section>`;
}

export function renderExploreHub() {
  return `<section class="explore-hub" aria-label="爱探索">
    ${renderScreenHeader('爱探索')}
    <div class="explore-tools"><button type="button" data-action="explore-camera"><span aria-hidden="true">${icon('camera')}</span>拍照识图</button>
    <button class="explore-bean" type="button" data-mode="sound-bean"><span aria-hidden="true">🫙</span>彩虹调音瓶子</button>
    <button type="button" data-mode="sound-collection"><span aria-hidden="true">${icon('music')}</span>探索图鉴</button>
    <button type="button" data-mode="play-theatre"><span aria-hidden="true">🦕</span>互动剧场</button>
    <button type="button" data-action="explore-seed"><span aria-hidden="true">🌱</span>种子旅行</button>
    <button type="button" data-mode="play-props"><span aria-hidden="true">🚀</span>职业道具</button></div>
    <p class="explore-preview">体感钓鱼 · 运动挑战 敬请期待</p></section>`;
}

export const companionStages = ['新朋友', '好搭档', '超级铁哥们'];

export function companionGreeting(stage, name, previousTitle) {
  const child = name ? name + '，' : '';
  if (stage === 3) return child + '我的超级铁哥们！声音星球有个小秘密，想和我一起听吗？';
  if (stage === 2) return child + (previousTitle ? '好搭档，还记得我们一起听的《' + previousTitle + '》吗？' : '好搭档，一起去发现新声音吧！');
  return child + '你好呀，新朋友！今天想带我收集什么声音？';
}

export function companionHearts(points) {
  const stage = points > 0 ? intimacyStage(points) : 0;
  return [1, 2, 3].map(n => `<svg class="bond-heart ${n <= stage ? 'lit' : ''}" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20.6 3.4 12.4C-2.8 6.3 5.4-1.6 12 5.7c6.6-7.3 14.8.6 8.6 6.7Z"/></svg>`).join('');
}

const outfitArtwork = {
  'explorer-hat': ['hat', '<g transform="rotate(-8 116 62)"><path d="M67 63 Q74 53 78 37 Q85 25 101 29 Q119 40 136 34 Q147 34 154 49 L162 69Z" fill="#d7b77c" stroke="#604a31" stroke-width="4"/><path d="M70 56 Q109 67 155 52 L159 63 Q118 77 68 66Z" fill="#826340"/><path d="M42 63 Q61 56 75 61 Q118 76 161 59 Q173 53 187 57 Q177 78 134 81 Q82 84 42 69Z" fill="#ead3a3" stroke="#604a31" stroke-width="4"/></g>'],
  'star-glasses': ['glasses', '<g fill="#f9d86b" fill-opacity=".58" stroke="#9c6642" stroke-width="4" stroke-linejoin="round"><path d="m88 108 7 12 15 1-10 12 3 14-15-7-13 8 1-15-11-10 15-3Z"/><path d="m154 108 7 12 15 1-10 12 3 14-15-7-13 8 1-15-11-10 15-3Z"/><path d="M105 126 Q120 118 136 126 M68 125 54 120 M173 125 186 118" fill="none"/></g>'],
  'space-helmet': ['helmet', '<ellipse cx="120" cy="122" rx="104" ry="98" fill="#e0f1f5" fill-opacity=".09" stroke="#d3e5ed" stroke-width="5"/><path d="M103 34 Q67 38 48 62" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="6" stroke-linecap="round"/><path d="M56 199 Q120 225 184 199 L176 212 Q120 235 65 212Z" fill="#c2d6df" stroke="#657a86" stroke-width="3"/>'],
};

export function companionFace(stage, outfit = 'default', portraitHTML = '') {
  const clip = stage >= 2 ? '<span class="bond-star" aria-hidden="true">★</span>' : '';
  const cape = stage === 3 ? '<span class="bond-cape" aria-hidden="true"></span>' : '';
  const heart = stage === 3 ? '<span class="bond-paw" aria-hidden="true">♥</span>' : '';
  const art = outfitArtwork[outfit];
  const layer = art ? `<svg class="bond-outfit bond-outfit-${art[0]}" viewBox="0 0 240 240" aria-hidden="true">${art[1]}</svg>` : '';
  const portrait = portraitHTML || '<picture><source media="(prefers-reduced-motion: reduce)" srcset="./assets/bobo-front-still.webp"><img src="./assets/bobo-front-idle.webp" width="432" height="432" alt="" draggable="false"></picture>';
  return `<span class="bond-face stage-${stage}">${cape}${portrait}${clip}${heart}${layer}</span>`;
}

export function renderGuestBadge(progress) {
  const friend = ipFriends.find(friend => friend.id === progress.activeGuest);
  return friend ? `<button type="button" class="guest-badge" data-mode="bobo-guests" aria-label="${friend.name}正在做客，点击切换">
    <span aria-hidden="true">${friend.icon}</span><small>${friend.name}来做客</small></button>` : '';
}

export function renderGuests(progress) {
  const bobo = { id: 'bobo', name: '啵啵', icon: '🐾' };
  const rows = [bobo, ...ipFriends].map(friend => {
    const unlocked = progress.unlockedGuests.includes(friend.id);
    const active = progress.activeGuest === friend.id;
    const description = friend === bobo ? '主管家 · 始终在场' : !unlocked ? '吹种子解锁' : active ? '正在做客' : friend.homeland;
    return `<li><button type="button" class="utility-row" data-action="companion-guest" data-guest="${friend.id}" aria-pressed="${active}" ${unlocked ? '' : 'disabled'}>
      <span class="utility-symbol" aria-hidden="true">${friend.icon}</span><span class="utility-label">${friend.name}<small>${description}</small></span></button></li>`;
  }).join('');
  return `<section class="utility-screen guest-screen">${renderScreenHeader('做客朋友')}
    <div class="utility-scroll queue-scroll" role="region" aria-label="做客朋友列表"><ul class="utility-items">${rows}</ul></div></section>`;
}

export function renderGrowth(progress) {
  const stage = intimacyStage(progress.points);
  const label = companionStages[stage - 1];
  const fresh = progress.moments.some(moment => moment.card);
  return `<section class="companion-growth bond-detail" aria-label="和啵啵的关系">
    ${renderScreenHeader('和啵啵的关系')}
    <div class="growth-summary"><div class="bond-portrait">${companionFace(stage, progress.activeOutfit)}</div>
      <div><h2>${label}</h2><span class="growth-points">${progress.points} 分</span>
      <small class="growth-balance">⚡ ${progress.energyBeans} 能量豆</small></div></div>
    <div class="growth-actions queue-scroll" role="region" aria-label="陪伴与成长">
      <button type="button" data-action="companion-feed">🍬 喂能量豆<small>2 豆 → +5 分</small></button>
      <button type="button" data-mode="bobo-wardrobe">🎩 波波装扮</button>
      <button type="button" data-mode="bobo-guests">做客朋友</button>
      <button type="button" data-mode="sound-collection" class="${fresh ? 'has-new' : ''}">探索图鉴</button>
      ${stage === 3 ? '<button type="button" data-mode="companion-story">✨ 听彩蛋故事</button>' : ''}</div></section>`;
}

export function renderWardrobe(progress) {
  const outfits = boboOutfits.map(outfit => {
    const active = outfit.id === progress.activeOutfit;
    const owned = progress.unlockedOutfits.includes(outfit.id);
    return `<button type="button" data-action="companion-outfit" data-outfit="${outfit.id}" aria-pressed="${active}">
      <span aria-hidden="true">${outfit.icon}</span><strong>${outfit.name}</strong><small>${active ? '穿戴中' : owned ? '点击穿戴' : '⚡ ' + outfit.cost + ' 豆解锁'}</small></button>`;
  }).join('');
  return `<section class="companion-growth wardrobe" aria-label="波波装扮">${renderScreenHeader('波波装扮')}
    <div class="wardrobe-balance">⚡ ${progress.energyBeans} 能量豆</div><div class="wardrobe-grid">${outfits}</div></section>`;
}

export function renderCompanionStory(playing, outfit = 'default') {
  return `<section class="bond-story" aria-label="啵啵的彩蛋故事">
    ${renderScreenHeader('彩蛋故事')}
    <div class="bond-portrait">${companionFace(3, outfit)}</div><h2>小星星的回信</h2>
    <button class="companion-pill" data-action="companion-story-play">${icon(playing ? 'pause' : 'play')}${playing ? '暂停故事' : '听彩蛋故事'}</button></section>`;
}

export function renderCollectionTabs(tab) {
  const tabs = [['cards', '知识卡', 'sound-collection'], ['beans', '声音豆', 'sound-bean-book'], ['adventures', '冒险', 'adventure-book']];
  return `<nav class="sound-tabs" aria-label="图鉴分类">${tabs.map(([id, label, mode]) =>
    `<button type="button" data-mode="${mode}" aria-current="${id === tab ? 'page' : 'false'}">${label}</button>`).join('')}</nav>`;
}

export function renderSoundCollection({ cards: unlocked }, tab = 'cards') {
  const cards = soundCards.map(card => {
    const open = unlocked.includes(card.id);
    return `<button type="button" class="sound-tile ${open ? 'discovered' : ''}" data-action="sound-open" data-card="${card.id}" aria-label="${open ? card.title : '未发现的声音'}"><span aria-hidden="true">${card.symbol}</span></button>`;
  }).join('');
  return `<section class="sound-collection" aria-label="探索图鉴">
    ${renderScreenHeader('探索图鉴')}${renderCollectionTabs(tab)}
    <div class="sound-grid queue-scroll">${cards}</div>
    ${unlocked.length ? '' : '<span class="collection-first">一起收集声音吧</span>'}</section>`;
}

export function renderSoundCard(card) {
  return `<section class="sound-detail" aria-label="${card.title}声音卡">${renderScreenHeader(card.title)}
    <button type="button" class="sound-picture" data-action="sound-explain" aria-label="听${card.title}的讲解">${card.symbol}<i>${icon('play')}</i></button>
    <small class="sound-english">${card.english}</small><button class="companion-pill" type="button" data-action="play-library" data-album-id="${card.albumId}" data-episode-id="${card.episodeId}">${icon('book')}听相关故事</button></section>`;
}

export function adventureCard(id) {
  if (Object.hasOwn(endings, id)) return { id, ...endings[id], albumId: 'play-theatre' };
  return ipFriends.find(friend => friend.id === id);
}

export function renderAdventureBook(progress) {
  const group = (name, cards, unlocked) => `<h4>${name} · ${unlocked.length}/${cards.length}</h4>
    <div class="adventure-tiles">${cards.map(card => `<button type="button" data-action="adventure-open" data-card="${card.id}" ${unlocked.includes(card.id) ? '' : 'disabled'}><span>${card.icon}</span>${card.name || card.title}</button>`).join('')}</div>`;
  return `<section class="sound-collection">${renderScreenHeader('探索图鉴')}${renderCollectionTabs('adventures')}
    <div class="adventure-grid queue-scroll">${group('互动剧场结局', Object.keys(endings).map(adventureCard), progress.theatreEndings)}
    ${group('种子旅行 · IP 家园', ipFriends, progress.seedTravels)}<small>更多冒险敬请期待</small></div></section>`;
}

export function renderAdventureCard(card, progress) {
  const visiting = progress.activeGuest === card.id;
  return `<section class="sound-detail">${renderScreenHeader(card.homeland || card.title)}
    <div class="adventure-detail queue-scroll"><span>${card.icon}</span><p>${card.caption || card.greeting}</p>
    <button data-action="adventure-replay">${card.homeland ? '重听回信' : '重听结局'}</button>
    <button data-action="adventure-album">${card.homeland ? '听关联故事' : '再探恐龙岛'}</button>
    ${card.homeland ? `<button type="button" data-action="companion-guest" data-guest="${visiting ? 'bobo' : card.id}">${visiting ? '送' + card.name + '回家' : '请' + card.name + '来做客'}</button>` : ''}</div></section>`;
}
