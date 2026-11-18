// 会员与提醒的业务规则（纯函数，设备端与家长端共用）。
// 这些常量就是 PRD 的口径：前 2 集免费试听（产品已确认，不再用 30 秒计时）、
// 权益校验缓存 2 小时、购买请求 24 小时失效、22:00–07:00 静默。

export const membershipCacheKey = 'kidbuddy.membership-cache.v1';
// 付费专辑的免费试听：前 2 集可听，第 3 集起需要会员（PRD 6.4.4 口径）。
export const FREE_EPISODE_COUNT = 2;
export const isPreviewEpisode = (index) => Number(index) >= 0 && Number(index) < FREE_EPISODE_COUNT;
export const MEMBERSHIP_CACHE_MS = 2 * 60 * 60 * 1000;
export const REMINDER_TTL_MS = 24 * 60 * 60 * 1000;
export const QUIET_START_HOUR = 22;
export const QUIET_END_HOUR = 7;

const hourFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', hour: '2-digit', hour12: false });
const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });

export const shanghaiHour = (now = Date.now()) => Number(hourFormat.format(now));
export const shanghaiDate = (now = Date.now()) => dateFormat.format(now);
export const isQuietHour = (now = Date.now()) => {
  const hour = shanghaiHour(now);
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR;
};

/**
 * 家长"孩子想听"请求是否可以新建：家长开关 → 夜间静默。
 * 同专辑的频控由 24 小时 TTL + 去重实现（见 commerce.request），比"每天一次"更严。
 */
export function reminderDecision({ settings, now = Date.now() }) {
  if (settings?.remindersEnabled === false) return { ok: false, reason: 'disabled' };
  if (isQuietHour(now)) return { ok: false, reason: 'quiet' };
  return { ok: true };
}

export const isReminderFresh = (reminder, now = Date.now()) =>
  Number.isFinite(reminder?.createdAt) && now - reminder.createdAt < REMINDER_TTL_MS;

export const isMembershipCacheFresh = (cache, now = Date.now()) =>
  Number.isFinite(cache?.verifiedAt) && now - cache.verifiedAt < MEMBERSHIP_CACHE_MS;
