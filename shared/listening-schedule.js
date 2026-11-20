// 定时熏听：家长端与设备端共用的数据形状、校验与"下一次触发"计算。
// 家长端保存到 parentScheduleKey，设备端保存到 deviceScheduleKey（设备重启后仍生效）。

export const parentScheduleKey = 'kidbuddy.parent-schedule.v1';
export const deviceScheduleKey = 'kidbuddy.device-schedule.v1';
export const scheduleRunKey = 'kidbuddy.device-schedule-run.v1';
export const defaultDuration = 30;

export const durationOptions = [10, 15, 30, 45, 60];
const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const weekdayFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Shanghai', weekday: 'short' });
const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export const scheduleClock = (now = new Date()) => clockFormat.format(now);
export const scheduleWeekday = (now = new Date()) => weekdayMap[weekdayFormat.format(now)] ?? 0;

export function scheduleStartToday(schedule, now) {
  if (!schedule?.enabled || !schedule.days.includes(scheduleWeekday(now))) return null;
  const [hour, minute] = scheduleClock(now).split(':').map(Number);
  const [plannedHour, plannedMinute] = schedule.time.split(':').map(Number);
  const currentMinute = Math.floor(now.getTime() / 60000);
  return (currentMinute + (plannedHour - hour) * 60 + plannedMinute - minute) * 60000;
}

export function readScheduleRun() {
  try { return localStorage.getItem(scheduleRunKey); } catch { return null; }
}

export function rememberScheduleRun(date) {
  try { localStorage.setItem(scheduleRunKey, date); } catch { /* Keep the in-memory run marker. */ }
}

export function normalizeSchedule(value) {
  if (!value || typeof value.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.time)) return null;
  const days = [...new Set((Array.isArray(value.days) ? value.days : []).map(Number)
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort();
  if (!days.length) return null;
  if (typeof value.albumId !== 'string' || !value.albumId) return null;
  const duration = Number.isInteger(value.duration) && value.duration >= 5 && value.duration <= 120
    ? value.duration : defaultDuration;
  return {
    time: value.time,
    days,
    albumId: value.albumId,
    content: typeof value.content === 'string' ? value.content : '',
    duration,
    // 定时熏听可整体关掉，关掉时保留已选好的时间/内容，重新打开即可继续。
    enabled: value.enabled !== false,
  };
}

export function readSchedule(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null');
    return normalizeSchedule(parsed);
  } catch { return null; }
}

export function writeSchedule(key, value) {
  const schedule = normalizeSchedule(value);
  try {
    if (schedule) localStorage.setItem(key, JSON.stringify(schedule));
    else localStorage.removeItem(key);
  } catch { /* 预览环境可能禁用存储 */ }
  return schedule;
}

/** 下一次触发：今天还没到点就是今天，否则往后找最近的重复日；本周没有则返回 null。 */
export function nextSchedule(schedule, now = new Date()) {
  const value = normalizeSchedule(schedule);
  if (!value) return null;
  const today = scheduleWeekday(now);
  const currentClock = scheduleClock(now);
  for (let offset = 0; offset < 8; offset += 1) {
    const weekday = (today + offset) % 7;
    if (!value.days.includes(weekday)) continue;
    if (!offset && value.time <= currentClock) continue;
    return { offset, weekday, label: offset === 0 ? '今天' : offset === 1 ? '明天' : `周${weekDays[weekday]}` };
  }
  return null;
}

export function nextScheduleLabel(schedule, now = new Date()) {
  const value = normalizeSchedule(schedule);
  if (!value) return '还没有设置定时熏听';
  const next = nextSchedule(value, now);
  if (!next) return '所选日期都不会触发，请检查重复星期';
  return `${next.label} ${value.time} 播放《${value.content || '所选专辑'}》`;
}

export const describeSchedule = (schedule) => {
  const value = normalizeSchedule(schedule);
  if (!value) return '未设置';
  return `${value.time} · ${value.content || value.albumId}`;
};
