// 活动中心：打卡与报名只存在本机，方便演示，不连接后端。
export const activityCenterKey = 'kidbuddy.activity-center.v1';
export const campLength = 7;

const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });

export const activityDate = (now = new Date()) => dateFormat.format(now);

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export function readActivityCenter() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(activityCenterKey) || 'null'); } catch { /* 预览环境可能禁用存储 */ }
  const checkIns = [...new Set((Array.isArray(raw?.checkIns) ? raw.checkIns : []).filter((day) => typeof day === 'string' && datePattern.test(day)))].sort();
  const joined = raw?.joined && typeof raw.joined === 'object'
    ? Object.fromEntries(Object.entries(raw.joined).filter(([, value]) => value === true))
    : {};
  return { checkIns, joined };
}

export function saveActivityCenter(state) {
  try { localStorage.setItem(activityCenterKey, JSON.stringify(state)); } catch { /* 预览环境可能禁用存储 */ }
}

export const campProgress = (state) => Math.min(state.checkIns.length, campLength);
export const checkedInToday = (state, now = new Date()) => state.checkIns.includes(activityDate(now));

export function checkInToday(state, now = new Date()) {
  const day = activityDate(now);
  if (state.checkIns.includes(day)) return state;
  const next = { ...state, checkIns: [...state.checkIns, day].sort() };
  saveActivityCenter(next);
  return next;
}

export function toggleJoin(state, id) {
  const joined = { ...state.joined };
  if (joined[id]) delete joined[id];
  else joined[id] = true;
  const next = { ...state, joined };
  saveActivityCenter(next);
  return next;
}

/** 布景：昨天和前天已经打过卡，报名了一个活动，打开就是进行中的样子。 */
export function demoActivityCenter(now = new Date()) {
  const day = 24 * 60 * 60 * 1000;
  const stamp = now instanceof Date ? now.getTime() : Number(now);
  const state = {
    checkIns: [activityDate(new Date(stamp - day)), activityDate(new Date(stamp - 2 * day))],
    joined: { radio: true },
  };
  saveActivityCenter(state);
  return state;
}
