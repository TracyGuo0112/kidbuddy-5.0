import { isReminderFresh, reminderDecision } from './membership-rules.js';
import { readNotifySettings } from './notify-settings.js';

export const commerceKey = 'qiduoduo-commerce-v4';

// These prices describe the prototype flow and are not a real commercial offer.
export const membershipPlans = [
  { id: 'annual', title: '年度会员', price: 188, period: '年', durationDays: 365, description: '原型演示价格，解锁全部 VIP 内容；不产生真实扣款。' },
  { id: 'monthly', title: '月度会员', price: 25, period: '月', durationDays: 30, description: '原型演示价格，解锁全部 VIP 内容；不产生真实扣款。' },
  { id: 'quarterly', title: '季度会员', price: 78, period: '季', durationDays: 90, description: '原型演示价格，解锁全部 VIP 内容；不产生真实扣款。' },
];

const changeEvent = 'qiduoduo-commerce-change';
const dayMs = 24 * 60 * 60 * 1000;
const freshState = () => ({ version: 1, vipActive: false, vipStatus: 'none', vipExpiresAt: null, reminders: [], orders: [] });
const copy = (value) => structuredClone(value);
const identifier = (prefix) => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
const validString = (value) => typeof value === 'string' && value.length > 0;
const validTime = (value) => Number.isFinite(value) && value >= 0;
const availableStorage = () => {
  try { return globalThis.localStorage; } catch { return undefined; }
};

export function membershipStatus(state, now = Date.now()) {
  const value = state && typeof state === 'object' ? state : {};
  const checkedNow = Number.isFinite(now) ? now : Date.now();
  const legacy = !Object.hasOwn(value, 'vipStatus') && !Object.hasOwn(value, 'vipExpiresAt');
  const expiresAt = legacy && value.vipActive === true ? checkedNow + 30 * dayMs
    : validTime(value.vipExpiresAt) ? value.vipExpiresAt : null;
  const active = (legacy ? value.vipActive === true : value.vipStatus === 'active') && Number.isFinite(expiresAt) && expiresAt > checkedNow;
  // 从未开通过会员时没有到期日，界面显示“未开通”而不是一个编造的日期。
  const status = active ? 'active' : Number.isFinite(expiresAt) ? 'expired' : 'none';
  return { active, status, label: active ? 'VIP在期' : status === 'none' ? 'VIP未开通' : 'VIP已到期', expiresAt: Number.isFinite(expiresAt) ? expiresAt : null };
}

export function contentAccess(album, state, now = Date.now()) {
  if (album?.access === 'free') return { kind: 'free', label: '免费', allowed: true };
  const deadline = Date.parse(album?.freeUntil);
  if (album?.access === 'limited' && Number.isFinite(deadline) && Number.isFinite(now) && now < deadline) {
    return { kind: 'limited', label: '限免', allowed: true };
  }
  const allowed = membershipStatus(state, now).active;
  return { kind: 'vip', label: 'VIP', allowed };
}

const isDeviceReminder = (reminder) => {
  if (!reminder || /家长|手机|App/i.test(reminder.source || '')) return false;
  return reminder.origin === 'device' || (!Object.hasOwn(reminder, 'origin') && /设备|语音|AI/i.test(reminder.source || ''));
};

export const unreadReminders = (state, now = Date.now()) => visibleReminders(state, now).filter((reminder) => !reminder.readAt);

export function visibleReminders(state, now = Date.now()) {
  // An old active snapshot must not bring its previous reminders back after expiry.
  if (membershipStatus(state, now).active || state?.vipStatus === 'active' || (!Object.hasOwn(state || {}, 'vipStatus') && state?.vipActive === true)) return [];
  const reminders = (Array.isArray(state?.reminders) ? state.reminders : [])
    .filter((reminder) => isDeviceReminder(reminder) && reminder.status === 'pending' && validString(reminder.id) && validString(reminder.albumId) && validString(reminder.title) && validTime(reminder.createdAt) && isReminderFresh(reminder, now))
    .sort((first, second) => second.createdAt - first.createdAt);
  const byAlbum = reminders.reduce((selected, reminder) => {
    if (!selected.has(reminder.albumId)) selected.set(reminder.albumId, { ...reminder });
    return selected;
  }, new Map());
  return [...byAlbum.values()];
}

const normalizeState = (value) => {
  if (value?.version !== 1) return freshState();
  const membership = membershipStatus(value);
  const vipActive = membership.active;
  const reminders = visibleReminders(value).map((reminder) => ({
    id: reminder.id, albumId: reminder.albumId, title: reminder.title,
    cover: typeof reminder.cover === 'string' ? reminder.cover : '',
    benefit: typeof reminder.benefit === 'string' ? reminder.benefit : '',
    source: validString(reminder.source) ? reminder.source : '设备点播',
    origin: 'device', createdAt: reminder.createdAt, status: 'pending',
    // 已读只影响红点，不影响卡片是否展示（卡片仍保留到 24 小时过期或购买）。
    readAt: validTime(reminder.readAt) ? reminder.readAt : null,
  }));
  const orders = (Array.isArray(value.orders) ? value.orders : []).filter((order) => order && validString(order.id) &&
    (order.albumId === null || validString(order.albumId)) && membershipPlans.some((plan) => plan.id === order.planId) && validTime(order.createdAt)
  ).map(({ id, albumId, planId, createdAt }) => ({ id, albumId, planId, createdAt }));
  return { version: 1, vipActive, vipStatus: membership.status, vipExpiresAt: membership.expiresAt, reminders, orders };
};

const parseState = (serialized) => {
  try { return normalizeState(JSON.parse(serialized)); } catch { return freshState(); }
};

export function createCommerceStore({ storage = availableStorage(), eventTarget = globalThis.window, onChange = () => {} } = {}) {
  const storeId = identifier('store');
  let destroyed = false;
  let writeBlocked = false;
  const readStored = () => {
    try {
      if (!storage || writeBlocked) return null;
      const serialized = storage.getItem(commerceKey);
      const normalized = parseState(serialized);
      const canonical = JSON.stringify(normalized);
      // Persist migration dates so repeatedly reading a legacy flag cannot extend membership.
      if (serialized !== null && serialized !== canonical) {
        try { storage.setItem(commerceKey, canonical); } catch { writeBlocked = true; }
      }
      return normalized;
    } catch { return null; }
  };
  let state = readStored() || freshState();
  const adopt = (next, notify = true) => {
    const normalized = normalizeState(next);
    if (JSON.stringify(normalized) === JSON.stringify(state)) return false;
    state = normalized;
    if (notify && !destroyed) onChange(copy(state));
    return true;
  };
  const publish = () => {
    if (destroyed || !eventTarget?.dispatchEvent) return;
    const detail = { key: commerceKey, source: storeId, state: copy(state), persisted: Boolean(storage) && !writeBlocked };
    const EventConstructor = eventTarget.CustomEvent || globalThis.CustomEvent;
    if (EventConstructor) eventTarget.dispatchEvent(new EventConstructor(changeEvent, { detail }));
    else if (globalThis.Event) {
      const event = new Event(changeEvent);
      Object.defineProperty(event, 'detail', { value: detail });
      eventTarget.dispatchEvent(event);
    }
  };
  const commit = (next) => {
    const changed = adopt(next, false);
    try {
      storage?.setItem(commerceKey, JSON.stringify(state));
      writeBlocked = !storage;
    } catch { writeBlocked = true; }
    if (changed && !destroyed) {
      onChange(copy(state));
      publish();
    }
  };
  const refresh = () => {
    const stored = readStored();
    if (adopt(stored || state)) publish();
  };
  const onStorage = (event) => {
    if (destroyed || (event.key !== commerceKey && event.key !== null)) return;
    if (event.storageArea && event.storageArea !== storage) return;
    if (event.key === commerceKey && event.newValue !== null && typeof event.newValue !== 'string') return;
    adopt(event.key === null ? freshState() : parseState(event.newValue));
  };
  const onLocalChange = (event) => {
    if (destroyed || event.detail?.key !== commerceKey || event.detail.source === storeId) return;
    if (event.detail.state?.version !== 1) return;
    // A stale persisted value must not overwrite a purchase shared from an in-memory fallback.
    if (event.detail.persisted === false) writeBlocked = true;
    adopt(event.detail.state);
  };
  eventTarget?.addEventListener?.('storage', onStorage);
  eventTarget?.addEventListener?.(changeEvent, onLocalChange);

  return {
    getState: () => { refresh(); return copy(state); },
    // 返回 { status, reminder? }：created / duplicate / daily-limit / quiet / disabled / not-needed / invalid。
    // 设备端按 status 决定对孩子说什么，不再只有"成功/失败"两种结果。
    request(album, { origin, source = '设备点播', now = Date.now() } = {}) {
      refresh();
      if (origin !== 'device' || /家长|手机|App/i.test(source)) return { status: 'invalid' };
      if (!validString(album?.id) || !validString(album?.title)) return { status: 'invalid' };
      const access = contentAccess(album, state, now);
      if (access.kind !== 'vip' || access.allowed) return { status: 'not-needed' };
      const reminders = visibleReminders(state, now);
      const existing = reminders.find((reminder) => reminder.albumId === album.id);
      if (existing) return { status: 'duplicate', reminder: copy(existing) };
      const decision = reminderDecision({ settings: readNotifySettings(), now });
      if (!decision.ok) return { status: decision.reason };
      const reminder = {
        id: identifier('reminder'), albumId: album.id, title: album.title,
        cover: typeof album.cover === 'string' ? album.cover : '',
        benefit: typeof album.benefit === 'string' ? album.benefit : '',
        source: validString(source) ? source : '设备点播', origin: 'device', createdAt: now, status: 'pending', readAt: null,
      };
      commit({ ...state, reminders: [reminder, ...state.reminders] });
      return { status: 'created', reminder: copy(reminder) };
    },
    // 标记「孩子想听」已读：传 albumId 只标记单条，不传则全部标记。
    markRead(albumIds = null, now = Date.now()) {
      refresh();
      const ids = albumIds === null ? null : new Set(Array.isArray(albumIds) ? albumIds : [albumIds]);
      let touched = false;
      const reminders = state.reminders.map((reminder) => {
        if (reminder.status !== 'pending' || reminder.readAt) return reminder;
        if (ids && !ids.has(reminder.albumId)) return reminder;
        touched = true;
        return { ...reminder, readAt: now };
      });
      if (!touched) return copy(state);
      commit({ ...state, reminders });
      return copy(state);
    },
    purchase({ albumId = null, planId = 'monthly', renew = false } = {}) {
      refresh();
      // Default purchase calls remain idempotent; explicit renewal preserves the unused term.
      if (state.vipActive && !renew) return state.orders[0] ? copy(state.orders[0]) : null;
      const plan = membershipPlans.find((item) => item.id === planId) || membershipPlans.find((item) => item.id === 'monthly');
      const order = {
        id: identifier('order'), albumId: validString(albumId) ? albumId : null,
        planId: plan.id, createdAt: Date.now(),
      };
      const validFrom = state.vipActive ? Math.max(order.createdAt, state.vipExpiresAt) : order.createdAt;
      commit({ ...state, vipActive: true, vipStatus: 'active', vipExpiresAt: validFrom + plan.durationDays * dayMs,
        reminders: [], orders: [order, ...state.orders] });
      return copy(order);
    },
    setScenario(status, reminders = []) {
      if (!['active', 'expired'].includes(status)) return copy(normalizeState(state));
      refresh();
      const active = status === 'active';
      commit({ ...state, vipActive: active, vipStatus: status, vipExpiresAt: Date.now() + (active ? 30 : -9) * dayMs,
        reminders: active ? [] : reminders });
      return copy(state);
    },
    reset() { commit(freshState()); },
    destroy() {
      destroyed = true;
      eventTarget?.removeEventListener?.('storage', onStorage);
      eventTarget?.removeEventListener?.(changeEvent, onLocalChange);
    },
  };
}
