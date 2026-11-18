import { campLength, checkInToday, checkedInToday, readActivityCenter, toggleJoin } from '../shared/activity-center.js';

const eventTitles = { reading: '周末绘本共读', radio: '睡前故事电台' };
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
let activity = readActivityCenter();

function renderActivity() {
  const done = Math.min(activity.checkIns.length, campLength);
  const checked = checkedInToday(activity);
  $('#camp-progress-label').textContent = `第 ${Math.min(done + (checked ? 0 : 1), campLength)} / ${campLength} 天`;
  $('#camp-days').innerHTML = Array.from({ length: campLength }, (_, index) => `<span${index < done ? ' class="is-done"' : ''}></span>`).join('');
  $('#camp-days').setAttribute('aria-label', `已打卡 ${done} / ${campLength} 天`);
  const action = $('#camp-checkin');
  action.disabled = checked;
  action.textContent = checked ? '今日已打卡' : '今日打卡';
  action.setAttribute('aria-label', checked ? '今日已打卡' : '今日打卡');
  $$('[data-event]').forEach((button) => {
    const joined = Boolean(activity.joined[button.dataset.event]);
    button.setAttribute('aria-pressed', String(joined));
    button.textContent = joined ? '已报名' : '报名';
    button.setAttribute('aria-label', `${joined ? '取消报名' : '报名'}${eventTitles[button.dataset.event] || ''}`);
  });
}

$('#camp-checkin')?.addEventListener('click', () => {
  if (checkedInToday(activity)) return;
  activity = checkInToday(activity);
  renderActivity();
  $('#camp-checkin').focus({ preventScroll: true });
});

$$('[data-event]').forEach((button) => button.addEventListener('click', () => {
  const id = button.dataset.event;
  activity = toggleJoin(activity, id);
  renderActivity();
  const joined = Boolean(activity.joined[id]);
  $('#event-status').textContent = joined
    ? `已报名「${eventTitles[id]}」，开始前会提醒你。`
    : `已取消「${eventTitles[id]}」报名。`;
}));

renderActivity();

const games = {
  guess: {
    title: '你演，我来猜',
    rules: ['表演的人看词卡，用动作演出来，不能说出词语。', '猜中后点「猜中了」。', '每轮 5 张词卡，玩完交换角色。'],
    words: ['小猫', '大象', '刷牙', '游泳', '小兔子', '机器人', '开汽车', '吹气球', '小企鹅', '吃面条'],
  },
  sound: {
    title: '谁的声音？',
    rules: ['一人看词卡，模仿上面的声音。', '另一人猜声音，猜中后点「猜中了」。', '每轮 5 张词卡，玩完交换角色。'],
    words: ['小狗', '小猫', '下雨', '火车', '小鸭子', '打呼噜', '敲门', '蜜蜂', '小青蛙', '汽车喇叭'],
  },
};
const dialog = document.querySelector('#game-dialog');
const content = document.querySelector('#game-content');
let session = null;
let returnFocus = null;
const setImmersive = (on) => {
  if (window.parent !== window) window.parent.postMessage({ type: 'kidbuddy-immersive', on }, location.protocol === 'file:' ? '*' : location.origin);
};
const shuffle = (items) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const next = Math.floor(Math.random() * (index + 1));
    [result[index], result[next]] = [result[next], result[index]];
  }
  return result;
};
const render = () => {
  if (!session) return;
  const game = games[session.kind];
  if (session.stage === 'intro') {
    content.innerHTML = `<h2 id="game-title">${game.title}</h2><ol class="game-rules">${game.rules.map((rule, index) => `<li><b>${index + 1}</b><span>${rule}</span></li>`).join('')}</ol><button class="game-primary" type="button" data-game-action="start">开始游戏</button>`;
    return;
  }
  if (session.stage === 'finished') {
    content.innerHTML = `<h2 id="game-title">本轮结束</h2><div class="game-result"><span>猜中</span><strong>${session.correct}<small> 张词卡</small></strong></div><button class="game-primary" type="button" data-game-action="start">交换角色，再玩一轮</button><div class="game-actions"><button type="button" data-game-action="rules">再看规则</button><button type="button" data-game-action="close">结束游戏</button></div>`;
    return;
  }
  content.innerHTML = `<h2 id="game-title">${game.title}</h2><div class="game-meta"><span>词卡 ${session.index + 1} / ${session.deck.length}</span><span>已猜中 ${session.correct} 张</span></div><div class="game-word"><small>只给表演的人看</small><strong>${session.deck[session.index]}</strong></div><button class="game-primary" type="button" data-game-action="correct"><svg aria-hidden="true"><use href="#play-check"/></svg>猜中了</button><div class="game-actions"><button type="button" data-game-action="skip">换一张</button><button type="button" data-game-action="finish">结束这一轮</button></div>`;
};
const openGame = (kind, trigger) => {
  if (!Object.hasOwn(games, kind)) return;
  returnFocus = trigger;
  session = { kind, stage: 'intro', index: 0, correct: 0, deck: [] };
  render();
  dialog.showModal();
  setImmersive(true);
};
const closeGame = () => dialog.close();
document.querySelectorAll('[data-game]').forEach((button) => button.addEventListener('click', () => openGame(button.dataset.game, button)));
dialog.addEventListener('click', (event) => {
  const action = event.target.closest('[data-game-action]')?.dataset.gameAction;
  if (!action || !session) return;
  if (action === 'close') return closeGame();
  if (action === 'start') session = { ...session, stage: 'playing', index: 0, correct: 0, deck: shuffle(games[session.kind].words).slice(0, 5) };
  if (action === 'rules') session.stage = 'intro';
  if (action === 'finish') session.stage = 'finished';
  if (action === 'correct' || action === 'skip') {
    session.correct += Number(action === 'correct');
    session.index += 1;
    if (session.index >= session.deck.length) session.stage = 'finished';
  }
  render();
  content.querySelector('button')?.focus({ preventScroll: true });
});
dialog.addEventListener('close', () => {
  session = null;
  setImmersive(false);
  returnFocus?.focus({ preventScroll: true });
});
