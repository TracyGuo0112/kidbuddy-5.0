import { describeSchedule } from '../shared/listening-schedule.js';
import { icon } from './illustrations.js';

export const contactAvatars = new Map([
  ['妈妈', 'mother'],
  ['爸爸', 'father'],
  ['奶奶', 'paternal-grandmother'],
  ['爷爷', 'paternal-grandfather'],
  ['外婆', 'maternal-grandmother'],
  ['外公', 'maternal-grandfather'],
]);
export const avatarSrcFor = (name, from = 'parent') => {
  if (from === 'child') return './assets/onboarding/child.webp';
  const key = contactAvatars.get(name);
  return key ? `./assets/onboarding/${key}.webp` : '';
};
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const screenIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="3"/><path d="M8 21h8M12 18v3"/></svg>';
const infoIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 10v6M12 7h.01"/></svg>';
const updateIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>';
const powerIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v8M6.4 6.4a8 8 0 1 0 11.2 0"/></svg>';
const callIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 2a13 13 0 0 1-7-7l2-2z"/></svg>';

export function screenTimeoutLabel(seconds) {
  const s = Number(seconds) || 30;
  return s < 60 ? `${s} 秒` : `${Math.round(s / 60)} 分钟`;
}

export function renderScreenHeader(title, { rightHtml = '' } = {}) {
  const label = escapeHTML(title);
  return `<header class="utility-header">
    <h3 class="device-title" title="${label}">${label}</h3>${rightHtml}
  </header>`;
}

export function renderDeviceSettings({ ota = {}, screenTimeoutSec = 30 }) {
  const rows = [
    ['settings-screen-timeout', '息屏设置', screenIcon, screenTimeoutLabel(screenTimeoutSec)],
    ['settings-device-info', '设备信息', infoIcon, ota.version || 'v4.0.0'],
    ['settings-software-update', '软件升级', updateIcon, ota.available ? '有新版本' : '检查更新'],
    ['settings-reboot', '重启设备', icon('return')],
    ['settings-shutdown', '关闭设备', powerIcon],
    ['factory-reset', '恢复出厂设置', icon('return')],
  ].map(([action, label, symbol, detail]) => `<li><button class="utility-row" type="button" data-action="${action}">
    <span class="utility-symbol">${symbol}</span>
    <span class="utility-label">${label}${detail ? `<small>${escapeHTML(detail)}</small>` : ''}</span>
    <span class="utility-chevron">${icon('back')}</span>
  </button></li>`).join('');
  return `<section class="utility-screen" aria-label="波波的工具箱">
    ${renderScreenHeader('波波的工具箱')}
    <div class="utility-scroll queue-scroll" role="region" aria-label="波波的工具箱列表"><ul class="utility-items">${rows}</ul></div>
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
  return `<section class="utility-screen" aria-label="波波的朋友们">
    ${renderScreenHeader('波波的朋友们')}
    <div class="utility-scroll queue-scroll" role="region" aria-label="联系人列表">
      ${rows ? `<ul class="utility-items">${rows}</ul>` : `<p class="utility-empty">请家长添加联系人</p>`}
      ${bubble}
    </div>
  </section>`;
}
