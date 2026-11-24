import { describeSchedule } from '../shared/listening-schedule.js';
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

export function renderScreenHeader(title, { backAction = 'device-back', backLabel = '返回', rightHtml = '' } = {}) {
  const label = escapeHTML(title);
  return `<header class="utility-header">
    <button class="utility-back" type="button" data-action="${escapeHTML(backAction)}" aria-label="${escapeHTML(backLabel)}">${icon('back')}</button>
    <h3 class="device-title" title="${label}">${label}</h3>${rightHtml}
  </header>`;
}

export function renderDeviceSettings({ membership, schedule }) {
  const expiry = membership.active && new Date(membership.expiresAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const status = expiry ? `有效期至 ${expiry}` : membership.status === 'expired' ? 'VIP 已到期' : '未开通';
  const rows = [
    ['quick-settings-open', '声音与亮度', volumeIcon],
    ['world-membership', '会员权益', icon('star'), status],
    ['settings-bedtime-info', '晚安计划', icon('history'), schedule?.enabled ? describeSchedule(schedule) : '未开启'],
    ['factory-reset', '恢复出厂设置', icon('return')],
  ].map(([action, label, symbol, detail]) => `<li><button class="utility-row" type="button" data-action="${action}">
    <span class="utility-symbol">${symbol}</span>
    <span class="utility-label">${label}${detail ? `<small>${escapeHTML(detail)}</small>` : ''}</span>
    <span class="utility-chevron">${icon('back')}</span>
  </button></li>`).join('');
  return `<section class="utility-screen" aria-label="设置">
    ${renderScreenHeader('设置')}
    <div class="utility-scroll queue-scroll" role="region" aria-label="设置列表"><ul class="utility-items">${rows}</ul></div>
  </section>`;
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
  return `<section class="utility-screen" aria-label="家庭与好友">
    ${renderScreenHeader('家庭与好友')}
    <div class="utility-scroll queue-scroll" role="region" aria-label="联系人列表">
      ${rows ? `<ul class="utility-items">${rows}</ul>` : `<p class="utility-empty">请家长添加联系人</p>`}
      ${bubble}
    </div>
  </section>`;
}
