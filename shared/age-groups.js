export const ageGroups = ['0-3', '3-6', '6-9', '9-12'];

export const ageGroupLabels = {
  '0-3': '0–3 岁',
  '3-6': '3–6 岁',
  '6-9': '6–9 岁',
  '9-12': '9–12 岁',
};

export const normalizeAgeGroup = (value) => (ageGroups.includes(value) ? value : '3-6');

export function ageGroupFromBirthday(birthday, now = new Date()) {
  if (typeof birthday !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return null;
  const born = new Date(`${birthday}T00:00:00`);
  if (Number.isNaN(born.getTime()) || born.getDate() !== Number(birthday.slice(-2)) || born > now) return null;
  const months = (now.getFullYear() - born.getFullYear()) * 12 + now.getMonth() - born.getMonth();
  // The age band changes on the birthday, including during the cutoff month.
  const years = Math.floor((months - Number(now.getDate() < born.getDate())) / 12);
  if (years < 3) return '0-3';
  if (years < 6) return '3-6';
  if (years < 9) return '6-9';
  return '9-12';
}
