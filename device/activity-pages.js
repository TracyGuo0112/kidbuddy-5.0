// 左滑四个频道的轻量内容页：英语跟读、好奇心卡、猜谜、心情。
// 数据结构保持简单，方便后续换成真实内容。

export const englishWords = [
  { word: 'apple', zh: '苹果', emoji: '🍎' },
  { word: 'dinosaur', zh: '恐龙', emoji: '🦖' },
  { word: 'rainbow', zh: '彩虹', emoji: '🌈' },
];

export const curiosities = [
  { q: '天为什么是蓝色的？', a: '阳光里有很多颜色，蓝色的光最容易被空气散开，所以抬头看到的是蓝色。', albumId: 'science-universe' },
  { q: '恐龙有多大？', a: '最大的恐龙比三层楼还高，最小的只有一只鸡那么大。', albumId: 'science-animals' },
  { q: '月亮为什么会变形？', a: '月亮自己不发光，我们看到的形状是太阳照亮它的那一部分。', albumId: 'science-universe' },
];

export const quizQuestions = [
  { q: '什么东西越洗越脏？', options: ['水', '衣服', '手'], answer: 0 },
  { q: '谁天天走却从不离开原地？', options: ['时钟', '小猫', '风'], answer: 0 },
  { q: '什么房子没有门也没有窗？', options: ['蘑菇', '积木', '鸡蛋'], answer: 2 },
];


const stars = (count) => '⭐'.repeat(count);

export function renderEnglish(state, { escapeHTML }) {
  const item = englishWords[state.english.index] || englishWords[0];
  const progress = `${state.english.index + 1}/${englishWords.length}`;
  const feedback = state.english.scored
    ? `<p class="act-feedback">${stars(3)} 读得真棒！</p>`
    : `<p class="act-feedback">${state.english.heard ? '听到啦，跟着读一遍吧' : '点一下听发音'}</p>`;
  return `<section class="act-page" aria-label="学英语">
    <h3 class="device-title page-title">学英语</h3>
    <div class="act-card">
      <span class="act-emoji" aria-hidden="true">${item.emoji}</span>
      <strong class="act-word">${escapeHTML(item.word)}</strong>
      <span class="act-sub">${escapeHTML(item.zh)} · 第 ${progress} 个</span>
      ${feedback}
    </div>
    <div class="act-actions">
      <button type="button" data-action="english-listen" aria-label="听发音">听发音</button>
      <button type="button" data-action="english-repeat" aria-label="跟读一遍">${state.english.scored ? '再读一次' : '跟读'}</button>
    </div>
    ${state.english.scored ? `<button class="act-next" type="button" data-action="english-next" aria-label="下一个单词">下一个 →</button>` : ''}
  </section>`;
}

export function renderExplore(state, { escapeHTML }) {
  const open = state.explore.open;
  if (open !== null && curiosities[open]) {
    const item = curiosities[open];
    return `<section class="act-page" aria-label="爱探索">
      <h3 class="device-title page-title">爱探索</h3>
      <div class="act-card act-card-tall">
        <strong class="act-question">${escapeHTML(item.q)}</strong>
        <p class="act-answer">${escapeHTML(item.a)}</p>
      </div>
      <div class="act-actions">
        <button type="button" data-action="explore-back" aria-label="换个问题">换一个</button>
        <button type="button" data-action="explore-listen" data-album="${item.albumId}" aria-label="听相关故事">听相关故事</button>
      </div>
    </section>`;
  }
  return `<section class="act-page" aria-label="爱探索">
    <h3 class="device-title page-title">爱探索</h3>
    <ul class="act-list">
      ${curiosities.map((item, index) => `<li><button type="button" data-action="explore-open" data-index="${index}" aria-label="${escapeHTML(item.q)}"><span>${escapeHTML(item.q)}</span><i aria-hidden="true">›</i></button></li>`).join('')}
    </ul>
  </section>`;
}

export function renderGames(state, { escapeHTML }) {
  const quiz = state.quiz;
  const item = quizQuestions[quiz.index];
  if (!item) return '';
  if (quiz.picked !== null) {
    const correct = quiz.picked === item.answer;
    return `<section class="act-page" aria-label="陪你玩">
      <h3 class="device-title page-title">陪你玩</h3>
      <div class="act-card act-card-tall">
        <span class="act-emoji" aria-hidden="true">${correct ? '🎉' : '🤔'}</span>
        <strong class="act-word">${correct ? '答对啦！' : `再想想，答案是「${escapeHTML(item.options[item.answer])}」`}</strong>
        <span class="act-sub">得分 ${quiz.score} / ${quizQuestions.length}</span>
      </div>
      ${quiz.index + 1 < quizQuestions.length
        ? '<button class="act-next" type="button" data-action="quiz-next" aria-label="下一题">下一题 →</button>'
        : `<button class="act-next" type="button" data-action="quiz-restart" aria-label="再玩一次">再玩一次 ${quiz.score} 分</button>`}
    </section>`;
  }
  return `<section class="act-page" aria-label="陪你玩">
    <h3 class="device-title page-title">陪你玩</h3>
    <p class="act-question">${escapeHTML(item.q)}</p>
    <div class="act-options">${item.options.map((option, index) => `<button type="button" data-action="quiz-pick" data-option="${index}" aria-label="${escapeHTML(option)}">${escapeHTML(option)}</button>`).join('')}</div>
    <p class="act-sub">第 ${quiz.index + 1} / ${quizQuestions.length} 题</p>
  </section>`;
}

