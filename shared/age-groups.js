// 四档分龄（PRD B-06）：0–3 / 3–6 / 6–9 / 9–12。
// 回答文案目前按 3–5 / 6–9 两套写，answerGroup 把四档映射到已有文案，后续可逐档细化。
export const ageGroups = ['0-3', '3-6', '6-9', '9-12'];

export const ageGroupLabels = {
  '0-3': '0–3 岁',
  '3-6': '3–6 岁',
  '6-9': '6–9 岁',
  '9-12': '9–12 岁',
};

export const normalizeAgeGroup = (value) => (ageGroups.includes(value) ? value : '3-6');

export const answerGroup = (value) => (['6-9', '9-12'].includes(normalizeAgeGroup(value)) ? '6-9' : '3-5');

/** 按生日推年龄档；生日缺失或异常返回 null。 */
export function ageGroupFromBirthday(birthday, now = new Date()) {
  const born = new Date(birthday);
  if (!birthday || Number.isNaN(born.getTime())) return null;
  const months = (now.getFullYear() - born.getFullYear()) * 12 + (now.getMonth() - born.getMonth());
  if (months < 0) return null;
  const years = months / 12;
  if (years < 3) return '0-3';
  if (years < 6) return '3-6';
  if (years < 9) return '6-9';
  return '9-12';
}
