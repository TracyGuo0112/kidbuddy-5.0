import { boboOutfits, ipFriends, renderIpAvatar } from '../shared/ip-friends.js';
import { soundCards } from './sound-cards.js';
import {
  companionStageNames,
  ENERGY_RULES,
  hasAffordableNewOutfit,
  intimacyStage,
  isWishAffordable,
  stageProgress,
} from './companion-progress.js';
import { icon } from './illustrations.js';
import { renderScreenHeader } from './utility-view.js';

export const companionStages = companionStageNames;

export function renderChannelEntry(label, artwork, destination, clock = '') {
  return `<section class="home-carousel-page bobo-mode-page" aria-label="${label}">
    ${clock ? `<time class="bobo-mode-clock">${clock}</time>` : ''}
    <button class="bobo-mode-open" type="button" data-mode="${destination}" aria-label="${label}">
      <span class="bobo-mode-art"><img src="./assets/bobo-modes/${artwork}.webp" alt="" draggable="false"></span>
      <span class="bobo-mode-title">${label}</span>
    </button>
  </section>`;
}

export function renderExploreHub() {
  return `<section class="explore-hub" aria-label="波波的花园">
    ${renderScreenHeader('波波的花园')}
    <ul class="catalog-grid explore-tools is-garden">
      <li><button class="catalog-tile" type="button" data-action="explore-camera-object"><span class="catalog-row-art garden-art-camera" aria-hidden="true">${icon('camera')}</span><span class="catalog-row-label">拍照识物</span></button></li>
      <li><button class="catalog-tile" type="button" data-action="explore-camera-word"><span class="catalog-row-art" aria-hidden="true">🔤</span><span class="catalog-row-label">拍照识单词</span></button></li>
      <li><button class="catalog-tile" type="button" data-mode="sound-bean"><span class="catalog-row-art" aria-hidden="true">🫙</span><span class="catalog-row-label">调音瓶</span></button></li>
      <li><button class="catalog-tile" type="button" data-action="explore-seed"><span class="catalog-row-art" aria-hidden="true">🌱</span><span class="catalog-row-label">种子旅行</span></button></li>
    </ul></section>`;
}

export function companionGreeting(stage, name, previousTitle, { recovering = false } = {}) {
  const child = name ? name + '，' : '';
  if (recovering) return child + '好久没一起玩，有点想你啦！今天多陪我玩玩，很快就能变回最熟的伙伴哦！';
  if (stage >= 5) return child + '我的超级铁哥们！声音星球有个小秘密，想和我一起听吗？';
  if (stage === 4) return child + (previousTitle ? '知心好友来啦！我还记得你喜欢的《' + previousTitle + '》呢！' : '知心好友，今天想一起探索什么新秘密？');
  if (stage === 3) return child + (previousTitle ? '好搭档，还记得我们一起听的《' + previousTitle + '》吗？' : '好搭档，一起去发现新声音吧！');
  if (stage === 2) return child + '小伙伴来啦！今天想听故事还是去花园玩？';
  return child + '你好呀，新朋友！今天想带我收集什么声音？';
}

export function companionHearts(points, bestFriendLocked = false) {
  const stage = bestFriendLocked || points > 0 ? intimacyStage(points, bestFriendLocked) : 1;
  return [1, 2, 3, 4, 5].map(n =>
    `<svg class="bond-heart ${n <= stage ? 'lit' : ''}${bestFriendLocked ? ' is-forever' : ''}" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20.6 3.4 12.4C-2.8 6.3 5.4-1.6 12 5.7c6.6-7.3 14.8.6 8.6 6.7Z"/></svg>`
  ).join('');
}

// 6 款首发装扮：探险风（探险小帽 / 星星眼镜 / 宇航头盔）+ 可爱风（彩虹蝴蝶结 / 魔法小皇冠 / 软萌兔耳帽）
const outfitArtwork = {
  'explorer-hat': ['hat', '<g transform="rotate(-8 116 62)"><path d="M67 63 Q74 53 78 37 Q85 25 101 29 Q119 40 136 34 Q147 34 154 49 L162 69Z" fill="#d7b77c" stroke="#604a31" stroke-width="4"/><path d="M70 56 Q109 67 155 52 L159 63 Q118 77 68 66Z" fill="#826340"/><path d="M42 63 Q61 56 75 61 Q118 76 161 59 Q173 53 187 57 Q177 78 134 81 Q82 84 42 69Z" fill="#ead3a3" stroke="#604a31" stroke-width="4"/></g>'],
  'rainbow-bow': ['bow', '<g transform="translate(154 58) rotate(22)"><path d="M0 0 C-18 -26 -50 -20 -48 2 C-46 22 -18 22 0 6 Z" fill="#ff84b7" stroke="#9d3363" stroke-width="4" stroke-linejoin="round"/><path d="M-8 0 C-22 -14 -40 -10 -38 3" fill="none" stroke="#ffe169" stroke-width="4" stroke-linecap="round"/><path d="M0 0 C18 -26 50 -20 48 2 C46 22 18 22 0 6 Z" fill="#80d8ff" stroke="#2c6f9c" stroke-width="4" stroke-linejoin="round"/><path d="M8 0 C22 -14 40 -10 38 3" fill="none" stroke="#b9f6ca" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="3" r="10" fill="#ffe14d" stroke="#9d3363" stroke-width="3.5"/></g>'],
  'star-glasses': ['glasses', '<g fill="#f9d86b" fill-opacity=".58" stroke="#9c6642" stroke-width="4" stroke-linejoin="round"><path d="m88 108 7 12 15 1-10 12 3 14-15-7-13 8 1-15-11-10 15-3Z"/><path d="m154 108 7 12 15 1-10 12 3 14-15-7-13 8 1-15-11-10 15-3Z"/><path d="M105 126 Q120 118 136 126 M68 125 54 120 M173 125 186 118" fill="none"/></g>'],
  'magic-crown': ['crown', '<g transform="rotate(-6 120 56)"><path d="M76 72 L68 34 L98 52 L120 22 L142 52 L172 34 L164 72 Z" fill="#ffd94a" stroke="#9b6810" stroke-width="4" stroke-linejoin="round"/><rect x="74" y="66" width="92" height="14" rx="7" fill="#ffbe2e" stroke="#9b6810" stroke-width="3.5"/><circle cx="120" cy="52" r="7" fill="#ff6ea8" stroke="#fff3c4" stroke-width="2.5"/><circle cx="94" cy="60" r="5" fill="#7ce6ff" stroke="#fff" stroke-width="2"/><circle cx="146" cy="60" r="5" fill="#a8f58c" stroke="#fff" stroke-width="2"/><circle cx="120" cy="19" r="5.5" fill="#fff7b8" stroke="#9b6810" stroke-width="2.5"/></g>'],
  'space-helmet': ['helmet', '<ellipse cx="120" cy="122" rx="104" ry="98" fill="#e0f1f5" fill-opacity=".09" stroke="#d3e5ed" stroke-width="5"/><path d="M103 34 Q67 38 48 62" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="6" stroke-linecap="round"/><path d="M56 199 Q120 225 184 199 L176 212 Q120 235 65 212Z" fill="#c2d6df" stroke="#657a86" stroke-width="3"/>'],
  'bunny-hood': ['hood', '<g><path d="M84 68 C72 22 92 6 104 28 C110 42 108 58 104 68 Z" fill="#fff6f0" stroke="#c8939e" stroke-width="4" stroke-linejoin="round"/><path d="M90 60 C84 30 94 20 99 34 C102 44 101 54 98 62 Z" fill="#ffabc1"/><path d="M156 68 C168 22 148 6 136 28 C130 42 132 58 136 68 Z" fill="#fff6f0" stroke="#c8939e" stroke-width="4" stroke-linejoin="round"/><path d="M150 60 C156 30 146 20 141 34 C138 44 139 54 142 62 Z" fill="#ffabc1"/><path d="M58 94 Q68 58 120 56 Q172 58 182 94 Q170 76 120 75 Q70 76 58 94 Z" fill="#fff6f0" stroke="#c8939e" stroke-width="4" stroke-linejoin="round"/><circle cx="120" cy="64" r="6" fill="#ff84b7"/></g>'],
};

export function companionFace(stage, outfit = 'default', portraitHTML = '') {
  const fullHeadCover = outfit === 'space-helmet' || outfit === 'bunny-hood';
  const clip = stage >= 2 && !fullHeadCover ? '<span class="bond-star" aria-hidden="true">★</span>' : '';
  const heart = stage >= 4 ? '<span class="bond-paw" aria-hidden="true">♥</span>' : '';
  const cape = stage >= 5 ? '<span class="bond-cape" aria-hidden="true"></span>' : '';
  const art = outfitArtwork[outfit];
  const layer = art ? `<svg class="bond-outfit bond-outfit-${art[0]}" viewBox="0 0 240 240" aria-hidden="true">${art[1]}</svg>` : '';
  const portrait = portraitHTML || '<picture><source media="(prefers-reduced-motion: reduce)" srcset="./assets/bobo-front-still.webp"><img src="./assets/bobo-front-idle.webp" width="432" height="432" alt="" draggable="false"></picture>';
  return `<span class="bond-face stage-${stage}">${cape}${portrait}${clip}${heart}${layer}</span>`;
}

export function renderGuestBadge(progress) {
  const friend = ipFriends.find(friend => friend.id === progress.activeGuest);
  return friend ? `<button type="button" class="guest-badge" data-mode="bobo-guests" aria-label="${friend.name}正在做客，点击切换或听TA的专辑">
    ${renderIpAvatar(friend, 'guest-badge-avatar')}<small>${friend.name}</small></button>` : '';
}

export function renderGuests(progress) {
  const bobo = { id: 'bobo', name: '波波', avatar: './assets/bobo-front-still.webp' };
  const rows = [bobo, ...ipFriends].map(friend => {
    const isBobo = friend.id === 'bobo';
    const unlocked = progress.unlockedGuests.includes(friend.id);
    const active = progress.activeGuest === friend.id;
    const description = isBobo ? '主管家 · 始终在场' : !unlocked ? '吹种子解锁' : active ? `做客中 · ${friend.albumTitle}` : friend.albumTitle;
    const albumBtn = !isBobo && unlocked
      ? `<button type="button" class="guest-album-btn" data-action="guest-album" data-album-id="${friend.albumId}" aria-label="听${friend.name}的专辑《${friend.albumTitle}》" title="听《${friend.albumTitle}》">${icon('play')}</button>`
      : '';
    return `<li class="guest-row-item"><button type="button" class="utility-row" data-action="companion-guest" data-guest="${friend.id}" aria-pressed="${active}" ${unlocked ? '' : 'disabled'}>
      <span class="utility-symbol guest-symbol" aria-hidden="true">${renderIpAvatar(friend, 'guest-row-avatar')}</span><span class="utility-label">${friend.name}<small>${description}</small></span></button>${albumBtn}</li>`;
  }).join('');
  return `<section class="utility-screen guest-screen">${renderScreenHeader('做客朋友')}
    <div class="utility-scroll queue-scroll" role="region" aria-label="做客朋友列表"><ul class="utility-items">${rows}</ul></div></section>`;
}

export function renderGrowth(progress) {
  const sp = stageProgress(progress);
  const fresh = progress.moments.some(moment => moment.card);
  const canBuy = hasAffordableNewOutfit(progress);
  const wish = isWishAffordable(progress) ? boboOutfits.find(item => item.id === progress.wishOutfitId) : null;
  const feedFull = progress.daily.feedCount >= ENERGY_RULES.feed.dailyCap;
  const feedGain = sp.recovering ? ENERGY_RULES.feed.bond * 2 : ENERGY_RULES.feed.bond;
  const feedSub = feedFull
    ? `今日已喂 ${progress.daily.feedCount}/${ENERGY_RULES.feed.dailyCap}`
    : `-${ENERGY_RULES.feed.cost}⚡ +${feedGain}`;
  const ownedPaid = progress.unlockedOutfits.filter(id => id !== 'default').length;
  const totalPaid = boboOutfits.length - 1;
  const unlockedGuestCount = Math.max(0, progress.unlockedGuests.length - 1);
  const pct = Math.round(sp.ratio * 100);
  const barCaption = sp.isMax
    ? `永久保级${sp.starRank ? ` · 星光+${sp.starRank}` : ' · 永不生疏'}`
    : sp.recovering
      ? `${sp.current}/${sp.span} · ×2找回中`
      : `${sp.current}/${sp.span} → ${sp.nextInfo.name}`;
  const storyUnlockedCount = progress.highestStage >= 5 ? 2 : progress.highestStage >= 3 ? 1 : 0;
  const banner = wish
    ? `<button type="button" class="growth-banner is-wish" data-action="wardrobe-open-wish" data-outfit="${wish.id}">🎉 够换${wish.name}啦！去穿上 ›</button>`
    : (progress.lastDecayNotice && sp.recovering)
      ? `<div class="growth-banner is-reunion" role="status">想你啦 · 互动 2 倍找回关系</div>`
      : '';
  return `<section class="companion-growth bond-detail" aria-label="和波波的关系">
    ${renderScreenHeader('和波波的关系')}
    <div class="growth-summary">
      <button type="button" class="bond-portrait" data-action="companion-feed" aria-label="点波波喂能量">${companionFace(sp.stage, progress.activeOutfit)}</button>
      <div class="growth-meta">
        <div class="growth-head-row">
          <h2>${sp.info.name}</h2>
          <button type="button" class="growth-energy-pill" data-mode="bobo-wardrobe" aria-label="当前能量 ${progress.energy}，点击去换装扮">⚡ ${progress.energy}</button>
        </div>
        <div class="bond-bar${sp.isMax ? ' is-max' : ''}${sp.recovering ? ' is-recovering' : ''}" role="progressbar" aria-label="亲密度进度" aria-valuemin="0" aria-valuemax="${sp.span}" aria-valuenow="${sp.isMax ? sp.span : sp.current}">
          <span class="bond-bar-fill" style="width:${pct}%"></span>
        </div>
        <small class="bond-bar-caption">${barCaption}</small>
      </div>
    </div>
    <div class="growth-actions queue-scroll" role="region" aria-label="陪伴与成长">
      ${banner}
      <ul class="catalog-grid growth-grid">
        <li><button class="catalog-tile${feedFull ? ' is-done' : ''}" type="button" data-action="companion-feed"><span class="catalog-row-art" aria-hidden="true">🍬</span><span class="catalog-row-label">喂能量</span><small>${feedSub}</small></button></li>
        <li><button class="catalog-tile${canBuy ? ' has-new' : ''}" type="button" data-mode="bobo-wardrobe"><span class="catalog-row-art" aria-hidden="true">🎩</span><span class="catalog-row-label">波波装扮</span><small>${canBuy ? '可换新装扮' : `${ownedPaid}/${totalPaid} 款`}</small></button></li>
        <li><button class="catalog-tile" type="button" data-mode="bobo-guests"><span class="catalog-row-art" aria-hidden="true">🐾</span><span class="catalog-row-label">做客朋友</span><small>${unlockedGuestCount}/${ipFriends.length} 位</small></button></li>
        <li><button class="catalog-tile${fresh ? ' has-new' : ''}" type="button" data-mode="sound-collection"><span class="catalog-row-art" aria-hidden="true">📖</span><span class="catalog-row-label">探索图鉴</span><small>声音卡·IP·豆</small></button></li>
        ${storyUnlockedCount ? `<li class="growth-story-item"><button class="catalog-tile growth-story-btn" type="button" data-mode="companion-story"><span class="catalog-row-art" aria-hidden="true">✨</span><span class="catalog-row-label">彩蛋故事</span><small>${storyUnlockedCount} 篇已解锁</small></button></li>` : ''}
      </ul></div></section>`;
}

export function renderWardrobe(progress, wardrobe = {}) {
  const sp = stageProgress(progress);
  const total = boboOutfits.length;
  const idx = ((wardrobe.index || 0) % total + total) % total;
  const outfit = boboOutfits[idx];
  const owned = progress.unlockedOutfits.includes(outfit.id);
  const active = progress.activeOutfit === outfit.id;
  const canAfford = progress.energy >= outfit.cost;
  const diff = Math.max(0, outfit.cost - progress.energy);

  // 二级轻量确认态：兑换确认
  if (wardrobe.confirmId) {
    const item = boboOutfits.find(entry => entry.id === wardrobe.confirmId) || outfit;
    const bonus = sp.recovering ? item.bondBonus * 2 : item.bondBonus;
    return `<section class="companion-growth wardrobe wardrobe-modal" aria-label="确认兑换${item.name}">
      ${renderScreenHeader('确认兑换')}
      <div class="wardrobe-modal-bobo">${companionFace(sp.stage, item.id)}</div>
      <p class="wardrobe-modal-title">用 <b>⚡${item.cost}</b> 换「${item.name}」？</p>
      <small class="wardrobe-modal-sub">换上后关系进度 +${bonus}</small>
      <button type="button" class="wardrobe-cta is-buy" data-action="wardrobe-buy-confirm" data-outfit="${item.id}">确认兑换</button>
    </section>`;
  }

  // 兑换成功态：立刻已穿戴 + 一键回主屏
  if (wardrobe.boughtId) {
    const item = boboOutfits.find(entry => entry.id === wardrobe.boughtId) || outfit;
    return `<section class="companion-growth wardrobe wardrobe-modal is-celebrate" aria-label="兑换成功">
      ${renderScreenHeader('换到新装扮啦')}
      <div class="wardrobe-modal-bobo">${companionFace(sp.stage, item.id)}</div>
      <p class="wardrobe-modal-title">${item.icon} ${item.name}已穿上！</p>
      <small class="wardrobe-modal-sub">剩余 ⚡${progress.energy}${wardrobe.boughtPoints ? ` · 关系 +${wardrobe.boughtPoints}` : ''}</small>
      <button type="button" class="wardrobe-cta is-buy" data-action="wardrobe-go-home">回主屏看波波</button>
    </section>`;
  }

  // 余额不足态：一步直达去赚能量（自动设为心愿装扮）
  if (wardrobe.earnId) {
    const item = boboOutfits.find(entry => entry.id === wardrobe.earnId) || outfit;
    const need = Math.max(0, item.cost - progress.energy);
    const listenLeft = ENERGY_RULES.listen.dailyCap - progress.daily.listenCount;
    const exploreLeft = ENERGY_RULES.explore.dailyCap - progress.daily.exploreCount;
    const chatLeft = ENERGY_RULES.chat.dailyCap - progress.daily.chatCount;
    return `<section class="companion-growth wardrobe wardrobe-earn" aria-label="去赚能量">
      ${renderScreenHeader('去赚能量')}
      <div class="wardrobe-earn-head">还差 <b>⚡${need}</b> 换「${item.name}」<small>今日已赚 ⚡${progress.daily.energyEarned}/55</small></div>
      <div class="wardrobe-earn-list queue-scroll">
        <button type="button" class="wardrobe-task-btn" data-action="earn-listen">
          <span>🎧</span><div><b>听一集故事</b><small>${listenLeft > 0 ? `+10⚡ · 今日还可领 ${listenLeft} 次` : '今日收听能量已领满'}</small></div>
        </button>
        <button type="button" class="wardrobe-task-btn" data-action="earn-explore">
          <span>🌱</span><div><b>去花园探索</b><small>${exploreLeft > 0 ? `+10⚡ · 拍照/调音瓶/种子 (${exploreLeft})` : '今日探索能量已领满'}</small></div>
        </button>
        <button type="button" class="wardrobe-task-btn" data-action="earn-chat">
          <span>💬</span><div><b>和波波聊聊天</b><small>${chatLeft > 0 ? `+5⚡ · 今日还可领 ${chatLeft} 次` : '今日聊天能量已领满'}</small></div>
        </button>
      </div>
    </section>`;
  }

  // 默认：单屏大波波实时试穿轮播
  let ctaHtml;
  if (active) {
    ctaHtml = `<button type="button" class="wardrobe-cta is-active" disabled>✓ 穿戴中</button>`;
  } else if (owned) {
    ctaHtml = `<button type="button" class="wardrobe-cta is-equip" data-action="wardrobe-equip" data-outfit="${outfit.id}">穿上这件</button>`;
  } else if (canAfford) {
    ctaHtml = `<button type="button" class="wardrobe-cta is-buy" data-action="wardrobe-buy-open" data-outfit="${outfit.id}">⚡ ${outfit.cost} 立即兑换</button>`;
  } else {
    ctaHtml = `<button type="button" class="wardrobe-cta is-earn" data-action="wardrobe-earn-open" data-outfit="${outfit.id}">还差 ${diff}⚡ · 去赚能量</button>`;
  }
  const dots = boboOutfits.map((entry, i) =>
    `<i class="${i === idx ? 'is-current' : ''}${progress.unlockedOutfits.includes(entry.id) ? ' is-owned' : ''}"></i>`
  ).join('');
  return `<section class="companion-growth wardrobe" aria-label="波波装扮，试穿${outfit.name}">
    ${renderScreenHeader('波波装扮')}
    <div class="wardrobe-balance">⚡ ${progress.energy} 能量</div>
    <div class="wardrobe-carousel">
      <button type="button" class="wardrobe-nav" data-action="wardrobe-prev" aria-label="上一件装扮">‹</button>
      <div class="wardrobe-stage-bobo">${companionFace(sp.stage, outfit.id)}</div>
      <button type="button" class="wardrobe-nav" data-action="wardrobe-next" aria-label="下一件装扮">›</button>
    </div>
    <div class="wardrobe-info">
      <strong>${outfit.icon} ${outfit.name}</strong>
      <small>${outfit.style}${!owned && outfit.bondBonus ? ` · 关系+${outfit.bondBonus}` : owned ? ' · 已拥有' : ''}</small>
      <div class="wardrobe-dots" aria-hidden="true">${dots}</div>
    </div>
    ${ctaHtml}
  </section>`;
}

export function renderCompanionStory(playingStoryId, progress) {
  const sp = stageProgress(progress);
  const hasSecretBase = progress.highestStage >= 3;
  const hasStarLetter = progress.highestStage >= 5;
  const playingBase = playingStoryId === 'secret-base';
  const playingStar = playingStoryId === 'star-letter';
  return `<section class="bond-story" aria-label="波波的彩蛋故事">
    ${renderScreenHeader('彩蛋故事')}
    <div class="bond-story-portrait">${companionFace(sp.stage, progress.activeOutfit)}</div>
    <div class="bond-story-list queue-scroll">
      <button class="bond-story-card${playingBase ? ' is-playing' : ''}" type="button" data-action="companion-story-play" data-story-id="secret-base" ${hasSecretBase ? '' : 'disabled'}>
        <span>${icon(playingBase ? 'pause' : 'play')}</span>
        <div><b>波波的秘密基地</b><small>${hasSecretBase ? (playingBase ? '正在播放…' : 'Lv.3 好搭档彩蛋 · 已永久解锁') : '达到 Lv.3 好搭档解锁'}</small></div>
      </button>
      <button class="bond-story-card${playingStar ? ' is-playing' : ''}" type="button" data-action="companion-story-play" data-story-id="star-letter" ${hasStarLetter ? '' : 'disabled'}>
        <span>${icon(playingStar ? 'pause' : 'play')}</span>
        <div><b>小星星的回信</b><small>${hasStarLetter ? (playingStar ? '正在播放…' : 'Lv.5 超级铁哥们 · 已永久解锁') : '达到 Lv.5 超级铁哥们解锁'}</small></div>
      </button>
    </div>
  </section>`;
}

export function renderCollectionTabs(tab) {
  const tabs = [['cards', '🎵 声音卡', 'sound-collection'], ['adventures', '🐾 IP朋友', 'adventure-book'], ['beans', '🫙 声音豆', 'sound-bean-book']];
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
  return ipFriends.find(friend => friend.id === id);
}

export function renderAdventureBook(progress) {
  const group = (name, cards, unlocked) => `<h4>${name} ${unlocked.length}/${cards.length}</h4>
    <div class="adventure-tiles">${cards.map(card => {
      const open = unlocked.includes(card.id);
      return `<button type="button" class="${open ? 'is-unlocked' : 'is-locked'}" data-action="adventure-open" data-card="${card.id}" aria-label="${card.name || card.title}，${open ? '查看回信' : '未解锁，点击查看解锁方式'}">${renderIpAvatar(card, 'ip-tile-avatar')}<b>${card.name || card.title}</b></button>`;
    }).join('')}</div>`;
  return `<section class="sound-collection">${renderScreenHeader('探索图鉴')}${renderCollectionTabs('adventures')}
    <div class="adventure-grid queue-scroll">${group('🐾 IP 朋友家园', ipFriends, progress.seedTravels)}</div></section>`;
}

export function renderAdventureCard(card, progress) {
  const visiting = progress.activeGuest === card.id;
  return `<section class="sound-detail">${renderScreenHeader(card.homeland || card.title)}
    <div class="adventure-detail queue-scroll">${renderIpAvatar(card, 'adventure-detail-avatar')}<p>${card.greeting}</p>
    <button data-action="adventure-replay">重听回信</button>
    <button data-action="adventure-album">▶ 听《${card.albumTitle}》</button>
    <button type="button" data-action="companion-guest" data-guest="${visiting ? 'bobo' : card.id}">${visiting ? '送' + card.name + '回家' : '请' + card.name + '来做客'}</button></div></section>`;
}
