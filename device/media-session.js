export function createMediaSession({ onChange, loadingMs = 650, slowMs = 4000, schedule = setTimeout, unschedule = clearTimeout }) {
  let timer;
  let generation = 0;
  const cancel = () => { generation += 1; unschedule(timer); timer = undefined; };
  return {
    cancel,
    load({ scenario = 'normal', online = true } = {}) {
      cancel();
      const request = generation;
      if (!online || scenario === 'offline') { onChange('offline'); return; }
      onChange('loading');
      timer = schedule(() => {
        // A superseded request must never start playback on another page or episode.
        if (request !== generation) return;
        timer = undefined;
        onChange(scenario === 'failure' ? 'error' : 'ready');
      }, scenario === 'slow' ? slowMs : loadingMs);
    },
  };
}
