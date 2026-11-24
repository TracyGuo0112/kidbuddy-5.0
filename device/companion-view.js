import { soundCards } from './sound-cards.js';
import { intimacyStage } from './companion-progress.js';
import { icon } from './illustrations.js';

const title = (text) => `<h2 class="device-title page-title">${text}</h2>`;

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
    <header class="utility-header"><button class="utility-back" type="button" data-action="device-back" aria-label="返回爱探索">${icon('back')}</button><h3 class="device-title">爱探索</h3></header>
    <div class="explore-tools"><button type="button" data-action="explore-camera"><span>${icon('camera')}</span>拍照识图</button>
    <button type="button" data-mode="sound-collection"><span>${icon('music')}</span>声音收集</button>
    <button class="explore-bean" type="button" data-mode="sound-bean"><span aria-hidden="true">🫙</span>彩虹调音瓶子</button></div></section>`;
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

export function companionFace(stage) {
  const clip = stage >= 2 ? '<span class="bond-star" aria-hidden="true">★</span>' : '';
  const cape = stage === 3 ? '<span class="bond-cape" aria-hidden="true"></span>' : '';
  const heart = stage === 3 ? '<span class="bond-paw" aria-hidden="true">♥</span>' : '';
  return `<span class="bond-face stage-${stage}">${cape}<picture><source media="(prefers-reduced-motion: reduce)" srcset="./assets/bobo-front-still.webp"><img src="./assets/bobo-front-idle.webp" width="432" height="432" alt="" draggable="false"></picture>${clip}${heart}</span>`;
}

export function renderGrowth(progress) {
  const stage = intimacyStage(progress.points);
  const label = companionStages[stage - 1];
  const fresh = progress.moments.some(moment => moment.card);
  return `<section class="companion-growth bond-detail" aria-label="和啵啵的关系">
    <button class="bond-back" data-mode="home" aria-label="返回啵啵主屏">${icon('back')}</button>
    <div class="bond-portrait">${companionFace(stage)}</div>
    <h2>${label}</h2><div class="bond-hearts" role="img" aria-label="点亮${progress.points > 0 ? stage : 0}颗爱心">${companionHearts(progress.points)}</div>
    <div class="bond-links">${stage === 3 ? '<button data-mode="companion-story">听彩蛋故事</button>' : '<span>一起听故事，聊一聊</span>'}
    <button type="button" data-mode="sound-collection" class="${fresh ? 'has-new' : ''}">声音收集 ›</button></div></section>`;
}

export function renderCompanionStory(playing) {
  return `<section class="bond-story" aria-label="啵啵的彩蛋故事">
    <button class="bond-back" data-mode="bobo-growth" aria-label="返回亲密度">${icon('back')}</button>
    <div class="bond-portrait">${companionFace(3)}</div><h2>小星星的回信</h2>
    <button class="companion-pill" data-action="companion-story-play">${icon(playing ? 'pause' : 'play')}${playing ? '暂停故事' : '听彩蛋故事'}</button></section>`;
}

export function renderSoundCollection({ cards: unlocked, points }) {
  const cards = soundCards.map(card => {
    const open = unlocked.includes(card.id);
    return `<button type="button" class="sound-tile ${open ? 'discovered' : ''}" data-action="sound-open" data-card="${card.id}" aria-label="${open ? card.title : '未发现的声音'}"><span aria-hidden="true">${card.symbol}</span></button>`;
  }).join('');
  return `<section class="sound-collection" aria-label="声音收集">${title('声音收集')}<div class="collection-hearts" aria-label="亲密度${companionStages[intimacyStage(points) - 1]}">${companionHearts(points)}</div><div class="sound-grid queue-scroll">${cards}<button class="sound-tile bean-book-link" type="button" data-mode="sound-bean-book" aria-label="打开声音豆图鉴"><b aria-hidden="true">🌈</b>声音豆图鉴</button></div>${unlocked.length ? '' : '<span class="collection-first">一起收集声音吧</span>'}</section>`;
}

export function renderSoundCard(card) {
  return `<section class="sound-detail" aria-label="${card.title}声音卡">${title(card.title)}
    <button type="button" class="sound-picture" data-action="sound-explain" aria-label="听${card.title}的讲解">${card.symbol}<i>${icon('play')}</i></button>
    <button class="companion-pill" type="button" data-action="play-library" data-album-id="${card.albumId}" data-episode-id="${card.episodeId}">${icon('book')}听相关故事</button></section>`;
}
