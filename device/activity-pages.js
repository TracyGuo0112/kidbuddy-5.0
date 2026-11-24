export const englishWords = [
  { word: 'apple', zh: '苹果', emoji: '🍎' },
  { word: 'dinosaur', zh: '恐龙', emoji: '🦖' },
  { word: 'rainbow', zh: '彩虹', emoji: '🌈' },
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
