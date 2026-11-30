import { createCommerceStore, unreadReminders } from '../shared/commerce.js';
import { readVoiceThread, subscribeVoiceThread } from '../shared/voice-thread.js';

export function mountUnreadBadge(button) {
  const badge = button.querySelector('.badge');
  let bound = false;
  let activeSos = false;
  const commerce = createCommerceStore({ onChange: refresh });

  function refresh() {
    const count = bound ? unreadReminders(commerce.getState()).length
      + readVoiceThread().messages.filter(message => message.from === 'child' && !message.played).length
      + Number(activeSos) : 0;
    badge.hidden = count === 0;
    badge.textContent = String(count);
    button.setAttribute('aria-label', count ? `消息，${count} 条未读` : '消息');
  }

  subscribeVoiceThread(refresh);
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    if (event.data?.type === 'parent-device-state') {
      bound = Boolean(event.data.state?.bound);
      if (!bound) activeSos = false;
    } else if (event.data?.type === 'device-sos') {
      activeSos = ['countdown', 'calling', 'connected'].includes(event.data.phase);
    } else return;
    refresh();
  });
  refresh();
}
