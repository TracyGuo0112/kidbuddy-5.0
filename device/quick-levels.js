export const quickLevels = {
  volume: [0, 14, 29, 43, 57, 71, 86, 100],
  brightness: [20, 40, 60, 80, 100],
};

export function quickLevelIndex(name, value) {
  const levels = quickLevels[name];
  return levels.reduce((closest, level, index) => (
    Math.abs(level - value) < Math.abs(levels[closest] - value) ? index : closest
  ), 0);
}

export function stepQuickLevel(name, value, direction) {
  const levels = quickLevels[name];
  if (value < levels[0]) return direction > 0 ? levels[0] : undefined;
  const index = quickLevelIndex(name, value);
  return levels[index + direction];
}

export function quickLevelLabel(name, value) {
  const levels = quickLevels[name];
  const index = levels.findIndex(level => level === value);
  if (name === 'volume' && value === 0) return '静音';
  return index < 0 ? `${Math.round(value)}%` : `${name === 'volume' ? index : index + 1} 档`;
}
