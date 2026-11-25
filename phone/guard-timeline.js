import { readHabitResults, habitReceipt } from '../shared/family-play.js';
import { guardDate, readCameraHistory } from '../shared/guard-activity.js';
import { isCuriosityQuestion } from '../shared/chat-summary.js';
import { intimacyStage } from '../device/companion-progress.js';
import { soundCards } from '../device/sound-cards.js';
import { ipFriends } from '../shared/ip-friends.js';
import { beanRecipes, readBeanEvents } from '../shared/sound-bean.js';
import { endings } from '../device/play-theatre-story.js';

const dateLabel = new Intl.DateTimeFormat('zh-CN', {
  month: 'long', day: 'numeric', weekday: 'short', timeZone: 'Asia/Shanghai',
});
const stageLabels = ['新朋友', '好搭档', '超级铁哥们'];
const todayEntries = (records, field, date) => records.flatMap((record, index) =>
  Number.isFinite(record[field]) && guardDate(record[field]) === date ? [{ record, index }] : []);

export function renderGuardTimeline(session, progress, { escapeHTML, clock }, now = Date.now()) {
  const date = guardDate(now);
  const listening = todayEntries(session.listeningHistory || [], 'playedAt', date);
  const questions = todayEntries(session.chatHistory || [], 'askedAt', date);
  const timeline = [];
  const add = (at, body, kind = '') => timeline.push({ at, body, kind });
  const recordButton = (kind, index, content) => `<button class="timeline-record" type="button" data-record-kind="${kind}" data-record-index="${index}">${content}</button>`;

  for (const { record, index } of listening) {
    add(record.playedAt, `<h3>收听故事</h3>${recordButton('listen', index, `
      <img class="timeline-cover" src="${escapeHTML(record.cover || './assets/bobo-modes/stories.webp')}" alt="">
      <span><strong>${escapeHTML(record.title)}</strong><small>${escapeHTML(record.episodeTitle || '查看收听足迹')}</small></span>`)}`);
  }
  for (const { record } of todayEntries(readCameraHistory(), 'at', date)) {
    add(record.at, `<h3>拍照探索</h3><button type="button" class="timeline-record" data-camera-record="${escapeHTML(record.id)}">认出了 ${escapeHTML(record.label)} · ${escapeHTML(record.english)}</button>`);
  }
  for (const { record, index } of questions) {
    add(record.askedAt, `<h3>和啵啵聊了聊</h3>${recordButton('chat', index, `<span class="timeline-question">${escapeHTML(record.question || record.summary)}</span>`)}`);
  }
  for (const { record } of todayEntries(readHabitResults(), 'at', date)) {
    add(record.at, `<h3>完成习惯挑战</h3><p>${escapeHTML(habitReceipt(record))}</p>`);
  }
  for (const { record } of todayEntries(readBeanEvents(true), 'at', date)) {
    const recipe = beanRecipes.find(r => r.id === record.recipe);
    if (recipe) add(record.at, `<h3>调出声音豆</h3><p>${recipe.icon} ${recipe.name}</p>`);
  }
  for (const id of progress.theatreEndings) {
    const first = progress.theatreUnlockedAt[id];
    const at = progress.theatreLastAt[id] ?? first;
    if (endings[id] && Number.isFinite(at) && guardDate(at) === date) {
      const unlockedToday = Number.isFinite(first) && guardDate(first) === date;
      add(at, `<h3>${unlockedToday ? '解锁' : '抵达'}互动剧场结局</h3><p>《${endings[id].title}》</p>`);
    }
  }
  for (const friend of ipFriends) {
    const at = progress.seedTravelLastAt[friend.id] ?? progress.seedTravelUnlockedAt[friend.id];
    if (Number.isFinite(at) && guardDate(at) === date) {
      add(at, `<h3>种子旅行到达了 ${friend.homeland}</h3><p>${friend.icon} 收到了${friend.name}的回信</p>`);
    }
  }
  const { location } = session;
  if (Number.isFinite(location?.updatedAt) && guardDate(location.updatedAt) === date) {
    add(location.updatedAt, `<h3>设备更新了位置</h3><button type="button" class="timeline-place" data-guard-action="location">${escapeHTML(location.name)}　›</button>`);
  }
  for (const card of soundCards) {
    if (!progress.cards.includes(card.id)) continue;
    const at = progress.cardUnlockedAt?.[card.id];
    if (Number.isFinite(at) && guardDate(at) === date) {
      add(at, `<h3>点亮一张${card.kind === 'knowledge' ? '知识' : '声音'}卡</h3><div class="timeline-record"><span class="timeline-sound" aria-hidden="true">${card.symbol}</span><span><strong>${escapeHTML(card.title)}</strong><small>已收集 ${progress.cards.length} / ${soundCards.length} 张</small></span></div>`);
    }
  }

  // Before the evening digest, use the latest real interaction as the timestamp for a live preview.
  const cutoff = Date.parse(date + 'T18:00:00+08:00');
  const byThen = questions.filter(({ record }) => record.askedAt <= cutoff);
  const albums = listening.filter(({ record }) => (record.firstPlayedAt ?? record.playedAt) <= cutoff);
  const asked = [...new Set(byThen.map(({ record }) => record.question?.trim()).filter(isCuriosityQuestion))].slice(0, 3);
  if (albums.length || byThen.length) {
    const name = escapeHTML(session.babyName || '孩子');
    const titles = [...new Set(albums.map(({ record }) => record.title))];
    const album = escapeHTML(titles[0] || '');
    const completed = albums.filter(({ record }) => record.completedAt && record.completedAt <= cutoff).length;
    const heard = titles.length ? '听了' + titles.slice(0, 3).map(title => '《' + escapeHTML(title) + '》').join('、') + (titles.length > 3 ? '等 ' + titles.length + ' 张专辑' : '') : '';
    const question = escapeHTML(asked[0] || '');
    const digest = [heard, completed && `完整听完 ${completed} 集`, asked.length && '问过' + asked.map(q => '“' + escapeHTML(q) + '”').join('、')].filter(Boolean).join('，');
    const dinner = question ? `今天你问起“${question}”，是什么让你想到这个问题的？`
      : album ? `《${album}》里，你最想讲给我听的是哪一段？` : '你今天和啵啵聊到的哪件事最有意思？';
    const lastInteraction = Math.max(...albums.map(({ record }) => Math.min(cutoff, record.playedAt)), ...byThen.map(({ record }) => record.askedAt));
    const title = now < cutoff ? '今日话题 · 更新中' : '每日话题摘要';
    add(now < cutoff ? lastInteraction : cutoff, `<h3>${title}</h3><p>${digest ? name + '今天' + digest + '。' : name + '今天和啵啵聊了聊。'}</p><div class="timeline-dinner"><h4>晚餐一起聊</h4><p>${dinner}</p></div>`, 'summary');
  }
  const list = timeline.sort((a, b) => b.at - a.at || Number(b.kind === 'summary') - Number(a.kind === 'summary')).map(({ at, body, kind }) =>
    `<li class="${kind}"><time datetime="${new Date(at).toISOString()}">${clock(at)}</time><div class="timeline-body">${body}</div></li>`).join('');
  const seconds = progress.daily.date === date ? progress.daily.listenSeconds : 0;
  return {
    date, dateLabel: dateLabel.format(now), stage: stageLabels[intimacyStage(progress.points) - 1],
    listened: seconds > 0 && seconds < 60 ? '不足 1 分钟' : Number.isFinite(seconds) ? Math.floor(seconds / 60) + ' 分钟' : listening.length ? '暂无统计' : '0 分钟',
    list,
  };
}
