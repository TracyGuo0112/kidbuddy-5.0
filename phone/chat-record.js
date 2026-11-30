const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const dateTime = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai',
});

export const chatTags = (tags = []) => `<span class="chat-tags">${tags.map((tag) => `<span${tag.startsWith('听《') ? ' class="is-album"' : tag === 'ABC 英语陪练' ? ' class="is-english"' : ''}>${escapeHTML(tag)}</span>`).join('')}</span>`;

export function renderChatRecord(record, babyName) {
  return `<div class="chat-summary">
      <strong>${escapeHTML(record.summary)}</strong>
      ${chatTags(record.tags)}
      <small>${record.askedAt ? dateTime.format(record.askedAt) : '时间待同步'} · 原始对话</small>
    </div>
    <div class="chat-thread" aria-label="和波波的原始对话">
      <div class="chat-bubble is-child"><span>${escapeHTML(babyName || '宝贝')}</span><p>${escapeHTML(record.question)}</p></div>
      <div class="chat-bubble is-bobo"><span>波波</span><p>${escapeHTML(record.answer)}</p></div>
    </div>`;
}
