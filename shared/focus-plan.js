// 上课禁用：总开关 + 多时段（按星期重复）。家长端存 parentFocusKey，设备端存 deviceFocusKey。
import { scheduleClock, scheduleWeekday } from './listening-schedule.js';

export const parentFocusKey = 'kidbuddy.parent-focus-plan.v1';
export const deviceFocusKey = 'kidbuddy.device-focus-plan.v1';
export const maxFocusSlots = 3;

const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;

export function normalizeFocusSlot(value) {
  if (!value || !timeRe.test(value.start || '') || !timeRe.test(value.end || '')) return null;
  if (value.end <= value.start) return null;
  const days = [...new Set((Array.isArray(value.days) ? value.days : []).map(Number)
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort();
  if (!days.length) return null;
  return { start: value.start, end: value.end, days };
}

export function normalizeFocusPlan(value) {
  const slots = (Array.isArray(value?.slots) ? value.slots : [])
    .map(normalizeFocusSlot).filter(Boolean).slice(0, maxFocusSlots);
  return { enabled: value?.enabled !== false, slots };
}

/** 第一次开启时用的默认作息：工作日两段。 */
export const defaultFocusPlan = () => ({
  enabled: true,
  slots: [
    { start: '08:00', end: '11:30', days: [1, 2, 3, 4, 5] },
    { start: '14:00', end: '16:30', days: [1, 2, 3, 4, 5] },
  ],
});

export function readFocusPlan(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    return saved ? normalizeFocusPlan(saved) : null;
  } catch { return null; }
}

export function writeFocusPlan(key, plan) {
  const value = normalizeFocusPlan(plan);
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 预览环境可能禁用存储 */ }
  return value;
}

export function currentFocusSlot(plan, now = new Date()) {
  const value = normalizeFocusPlan(plan);
  if (!value.enabled) return null;
  const weekday = scheduleWeekday(now);
  const clock = scheduleClock(now);
  return value.slots.find((slot) => slot.days.includes(weekday) && clock >= slot.start && clock < slot.end) || null;
}
