import { icon } from './illustrations.js';

const contactAvatars = new Map([
  ['妈妈', 'mother'],
  ['爸爸', 'father'],
  ['奶奶', 'paternal-grandmother'],
  ['爷爷', 'paternal-grandfather'],
  ['外婆', 'maternal-grandmother'],
  ['外公', 'maternal-grandfather'],
]);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const volumeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6m2.5-8a7 7 0 0 1 0 10"/></svg>';
const callIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 2a13 13 0 0 1-7-7l2-2z"/></svg>';

function renderUtilityScreen(title, rows, empty = '') {
  return `<section class="utility-screen" aria-label="${title}">
    <header class="utility-header">
      <button class="utility-back" type="button" data-action="device-back" aria-label="返回">${icon('back')}</button>
      <h3 class="device-title">${title}</h3>
    </header>
    <div class="utility-scroll queue-scroll" role="region" aria-label="${title}列表">
      ${rows ? `<ul class="utility-items">${rows}</ul>` : `<p class="utility-empty">${empty}</p>`}
    </div>
  </section>`;
}

export function renderDeviceSettings() {
  return renderUtilityScreen('设置', `
    <li><button class="utility-row" type="button" data-action="quick-settings-open">
      <span class="utility-symbol">${volumeIcon}</span>
      <span class="utility-label">声音与亮度</span>
      <span class="utility-chevron">${icon('back')}</span>
    </button></li>
    <li><button class="utility-row" type="button" data-mode="mine">
      <span class="utility-symbol">${icon('person')}</span>
      <span class="utility-label">我的</span>
      <span class="utility-chevron">${icon('back')}</span>
    </button></li>
    <li><button class="utility-row" type="button" data-action="factory-reset">
      <span class="utility-symbol">${icon('return')}</span>
      <span class="utility-label">恢复出厂设置</span>
      <span class="utility-chevron">${icon('back')}</span>
    </button></li>
  `);
}

export function renderFamilyContacts(contacts = [], { messages = [], clock = '' } = {}) {
  const rows = contacts.map((name) => {
    const label = escapeHTML(name);
    const avatar = contactAvatars.get(name);
    const portrait = avatar ? `<img src="./assets/onboarding/${avatar}.webp" alt="" draggable="false">` : icon('person');
    return `<li><button class="utility-row" type="button" data-action="family-call" data-contact="${label}" aria-label="呼叫${label}">
      <span class="utility-symbol utility-avatar">${portrait}</span>
      <span class="utility-label">${label}</span>
      <span class="utility-call">${callIcon}</span>
    </button></li>`;
  }).join('');
  const fromParents = messages.filter((message) => message.from === 'parent').slice().reverse();
  const latest = fromParents[0];
  const unread = fromParents.filter((message) => !message.played).length;
  const avatar = latest ? contactAvatars.get(latest.sender) : null;
  const portrait = avatar ? `<img src="./assets/onboarding/${avatar}.webp" alt="" draggable="false">` : icon('person');
  const bubble = `<button class="utility-voice-bubble" type="button" data-action="family-voice-inbox" aria-label="家长语音${unread ? `，${unread}条未听` : ''}">
      <span class="utility-voice-avatar">${portrait}</span>
      <span class="utility-voice-copy"><strong>${latest ? `${escapeHTML(latest.sender || '家长')}的语音` : '家长的语音'}</strong><small>${latest ? `${fromParents.length} 条${clock ? ` · 最近 ${clock}` : ''}` : '还没有语音'}</small></span>
      ${unread ? `<i class="utility-voice-dot">${unread}</i>` : ''}
    </button>`;
  return `<section class="utility-screen" aria-label="家庭通讯录">
    <header class="utility-header">
      <button class="utility-back" type="button" data-action="device-back" aria-label="返回">${icon('back')}</button>
      <h3 class="device-title">家庭通讯录</h3>
    </header>
    <div class="utility-scroll queue-scroll" role="region" aria-label="家庭通讯录列表">
      ${bubble}
      ${rows ? `<ul class="utility-items">${rows}</ul>` : `<p class="utility-empty">请家长添加联系人</p>`}
    </div>
  </section>`;
}
