export function createHardwarePress({
  onShortPress,
  onLongPressStart,
  onLongPressEnd,
  onLongPressCancel,
  delay = 350,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
} = {}) {
  let active = null;

  const start = () => {
    if (active) return;
    const press = { long: false, timer: undefined };
    active = press;
    press.timer = setTimer(() => {
      // A canceled callback may already be queued when a later press begins.
      if (active !== press) return;
      press.timer = undefined;
      press.long = true;
      onLongPressStart?.();
    }, delay);
  };

  const finish = (canceled) => {
    const press = active;
    if (!press) return;
    active = null;
    if (press.timer !== undefined) clearTimer(press.timer);
    if (press.long) (canceled ? onLongPressCancel : onLongPressEnd)?.();
    else if (!canceled) onShortPress?.();
  };

  return { start, release: () => finish(false), cancel: () => finish(true) };
}
