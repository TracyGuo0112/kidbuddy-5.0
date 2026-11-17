import { createCommerceStore, membershipStatus, membershipPlans, visibleReminders } from '../shared/commerce.js';
import { phoneAlbums } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';

const planNames = { annual: '年卡', monthly: '月卡', quarterly: '季卡' };
const confirmation = document.querySelector('#membership-confirmation');
const expiryDate = (value) => new Intl.DateTimeFormat('zh-CN', { year:'numeric', month:'2-digit', day:'2-digit', timeZone:'Asia/Shanghai' }).format(value).replaceAll('/', '-');
const parentMessage = (message) => {
  if (window.parent !== window) window.parent.postMessage(message, location.protocol === 'file:' ? '*' : location.origin);
};
let selectedPlanId = 'annual';
let selectedAlbumId = null;
let phase = 'idle';
let pageActive = true;
let paidReturnPending = false;
let purchaseTimer;
let revision = 0;

const commerce = createCommerceStore({ onChange: () => render() });
const render = () => {
  const state = commerce.getState();
  const membership = membershipStatus(state);
  const plan = membershipPlans.find((item) => item.id === selectedPlanId) || membershipPlans[0];
  const busy = phase === 'paying' || phase === 'syncing';
  const album = phoneAlbums.find((item) => item.id === selectedAlbumId);
  document.querySelector('#membership-state').textContent = membership.expiresAt
    ? `${membership.label} · ${membership.active ? '有效期至' : '到期日'} ${expiryDate(membership.expiresAt)}`
    : 'VIP未开通 · 开通后解锁全部会员内容';
  document.querySelector('#membership-request').hidden = !album;
  document.querySelector('#membership-request-title').textContent = album ? `孩子想听《${album.title}》` : '';
  document.querySelectorAll('[data-membership-plan]').forEach((button) => {
    const item = membershipPlans.find((item) => item.id === button.dataset.membershipPlan);
    button.setAttribute('aria-pressed', String(item.id === selectedPlanId));
    button.setAttribute('aria-label', `儿童VIP${planNames[item.id]}，${item.price}元`);
    button.disabled = busy;
  });
  document.querySelector('#checkout-price').textContent = `¥${plan.price}`;
  document.querySelector('#checkout-term').textContent = `${planNames[plan.id]} · ${plan.durationDays}天`;
  const action = phase === 'paying' ? '处理中…' : phase === 'syncing' ? '同步中…' : phase === 'done' ? '完成，返回' : membership.active ? '查看并续费' : '查看并确认';
  const payment = document.querySelector('#membership-pay');
  payment.disabled = busy;
  payment.textContent = action;
  payment.setAttribute('aria-label', phase === 'idle' ? `查看${planNames[plan.id]} ${plan.price}元并确认` : action);
  parentMessage({ type:'commerce-state', pendingCount:visibleReminders(state).length });
};

const cancelPending = () => {
  revision += 1;
  clearTimeout(purchaseTimer);
  confirmation.close();
  // A committed payment stays complete until an explicit new checkout begins.
  phase = paidReturnPending || phase === 'done' ? 'done' : 'idle';
};
const goBack = (screen) => {
  const destination = screen === 'children' || paidReturnPending ? 'children' : null;
  paidReturnPending = false;
  if (destination) phase = 'done';
  cancelPending();
  if (window.parent === window) {
    if (destination) location.replace('./index.html#children');
    else location.href = './index.html#messages';
    return;
  }
  parentMessage({ type:'membership-back', screen:destination });
};
const returnAfterPayment = () => {
  if (!paidReturnPending || !pageActive || document.hidden) return false;
  goBack('children');
  return true;
};
const resume = () => {
  if (!returnAfterPayment()) render();
};
const openPurchase = (albumId) => {
  if (paidReturnPending) {
    cancelPending();
    resume();
    return;
  }
  cancelPending();
  phase = 'idle';
  selectedAlbumId = typeof albumId === 'string' && albumId && albumId !== 'membership' ? albumId : null;
  selectedPlanId = 'annual';
  document.querySelector('#membership-scroll').scrollTop = 0;
  render();
};
const purchase = () => {
  if (paidReturnPending) {
    returnAfterPayment();
    return;
  }
  if (!pageActive || document.hidden || phase === 'paying' || phase === 'syncing' || phase === 'done') return;
  phase = 'paying';
  const currentRevision = revision;
  render();
  purchaseTimer = setTimeout(() => {
    if (revision !== currentRevision || !pageActive || document.hidden || phase !== 'paying') return;
    commerce.purchase({ albumId:selectedAlbumId, planId:selectedPlanId, renew:true });
    paidReturnPending = true;
    phase = 'syncing';
    render();
    parentMessage({ type:'purchase-completed', albumId:selectedAlbumId });
    purchaseTimer = setTimeout(() => {
      if (revision !== currentRevision) return;
      phase = 'done';
      render();
      returnAfterPayment();
    }, 700);
  }, 900);
};
const reviewPurchase = () => {
  if (paidReturnPending || phase === 'done') return returnAfterPayment();
  if (phase !== 'idle' || !pageActive || document.hidden) return;
  const plan = membershipPlans.find((item) => item.id === selectedPlanId);
  const membership = membershipStatus(commerce.getState());
  const album = phoneAlbums.find((item) => item.id === selectedAlbumId);
  document.querySelector('#confirmation-title').textContent = membership.active ? '确认续费会员' : '确认开通会员';
  const context = document.querySelector('#confirmation-context');
  context.hidden = !album;
  context.textContent = album ? `开通后可听《${album.title}》` : '';
  document.querySelector('#confirmation-plan').textContent = `${planNames[plan.id]} · ${plan.durationDays}天`;
  document.querySelector('#confirmation-price').textContent = `¥${plan.price}`;
  document.querySelector('#confirmation-expiry').textContent = expiryDate(Math.max(Date.now(), membership.active ? membership.expiresAt : 0) + plan.durationDays * 86400000);
  document.querySelector('#confirmation-submit').textContent = membership.active ? '确认续费' : '确认开通';
  confirmation.showModal();
};

document.querySelector('#membership-back').addEventListener('click', goBack);
document.querySelector('#membership-pay').addEventListener('click', reviewPurchase);
document.querySelector('#confirmation-cancel').addEventListener('click', () => confirmation.close());
document.querySelector('#confirmation-submit').addEventListener('click', () => {
  if (!confirmation.open) return;
  confirmation.close();
  purchase();
});
document.querySelector('#membership-plans').addEventListener('click', (event) => {
  const button = event.target.closest('[data-membership-plan]');
  if (!button || phase !== 'idle') return;
  if (!membershipPlans.some((plan) => plan.id === button.dataset.membershipPlan)) return;
  selectedPlanId = button.dataset.membershipPlan;
  render();
});
window.addEventListener('message', (event) => {
  if (event.source !== window.parent) return;
  if (location.protocol !== 'file:' && event.origin !== location.origin) return;
  if (event.data?.type === 'open-purchase') openPurchase(event.data.albumId);
  if (event.data?.type === 'phone-screen-active') {
    pageActive = event.data.active === true;
    if (!pageActive) cancelPending();
    resume();
  }
  if (event.data?.type === 'review-scenario-change') {
    paidReturnPending = false;
    cancelPending();
    phase = 'idle';
    render();
    if (typeof event.data.requestId === 'string') parentMessage({ type:'review-scenario-ready', requestId:event.data.requestId });
  }
});
window.addEventListener('pagehide', cancelPending);
window.addEventListener('pageshow', resume);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelPending();
  resume();
});
openPurchase(new URLSearchParams(location.search).get('purchase'));
watchCommerce(commerce);
