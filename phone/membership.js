import { createCommerceStore, membershipStatus, membershipPlans, unreadReminders, visibleReminders } from '../shared/commerce.js';
import { phoneAlbums } from './catalog.js';
import { watchCommerce } from './commerce-watch.js';

const planNames = { annual: '年卡', monthly: '月卡', quarterly: '季卡' };
const referenceOriginalPrices = { annual: 358, monthly: 30, quarterly: 88 };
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
  const validity = Number.isFinite(membership.expiresAt) ? `，有效期至${expiryDate(membership.expiresAt)}` : '，开通后即可收听会员内容';
  document.querySelector('#membership-state').textContent = `${album ? `为《${album.title}》开通会员。` : ''}${membership.label}${validity}。本页为购买和设备同步交互演示，不产生真实扣款。`;
  document.querySelectorAll('[data-membership-plan]').forEach((button) => {
    const item = membershipPlans.find((item) => item.id === button.dataset.membershipPlan);
    button.setAttribute('aria-pressed', String(item.id === selectedPlanId));
    button.setAttribute('aria-label', `儿童VIP${planNames[item.id]}，${item.price}元`);
    button.disabled = busy;
  });
  document.querySelector('#checkout-price').textContent = `¥${plan.price}`;
  document.querySelector('#checkout-saving').textContent = `累计已省${(referenceOriginalPrices[plan.id] - plan.price).toFixed(1)}元`;
  const action = phase === 'paying' ? '处理中…' : phase === 'syncing' ? '同步中…' : phase === 'done' ? '完成，返回' : '确认协议并支付';
  const hero = document.querySelector('#hero-checkout');
  hero.dataset.paint = String(selectedPlanId !== 'annual' || phase !== 'idle');
  hero.disabled = busy;
  hero.setAttribute('aria-label', phase === 'idle' ? `模拟确认协议并支付${plan.price}元` : action);
  document.querySelector('#hero-price').textContent = `¥${plan.price}`;
  document.querySelector('#hero-price').hidden = phase !== 'idle';
  document.querySelector('#hero-label').textContent = action;
  const payment = document.querySelector('#membership-pay');
  payment.disabled = busy;
  payment.dataset.paint = String(phase !== 'idle');
  payment.textContent = phase === 'idle' ? '' : action;
  payment.setAttribute('aria-label', phase === 'idle' ? `模拟确认协议并支付${plan.price}元` : action);
  // 红点用未读数：别的页面只回传 pendingCount 会让已读的提醒把红点顶回来。
  parentMessage({ type:'commerce-state', pendingCount:visibleReminders(state).length, unreadCount:unreadReminders(state).length });
};

const cancelPending = () => {
  revision += 1;
  clearTimeout(purchaseTimer);
  // A committed payment stays complete until an explicit new checkout begins.
  phase = paidReturnPending || phase === 'done' ? 'done' : 'idle';
};
const goBack = (screen) => {
  // 只有从听故事页进来时才固定回听故事；其余情况交给 index.html 用 membershipReturn 决定，
  // 否则从「消息 → 查看价格与权益」付完款会被甩到听故事页。
  const destination = screen === 'children' ? 'children' : null;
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
  goBack();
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

document.querySelector('#membership-back').addEventListener('click', goBack);
for (const selector of ['#membership-pay','#hero-checkout']) document.querySelector(selector).addEventListener('click', purchase);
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
