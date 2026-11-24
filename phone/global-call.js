export function mountGlobalCall(dialog, { getState, send, onChange, openSetup }) {
  const name = dialog.querySelector('#call-name');
  const status = dialog.querySelector('#call-status');
  const answer = dialog.querySelector('.answer');
  const hang = dialog.querySelector('.hang');
  const toast = document.querySelector('#call-toast');
  let timer;
  let timeout;
  let toastTimeout;

  function notify(text) {
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  function end(notifyDevice = true) {
    clearInterval(timer);
    clearTimeout(timeout);
    if (!dialog.open) return;
    if (notifyDevice) send('device-call-end');
    dialog.close();
    onChange();
  }

  function show(incoming) {
    const child = getState().babyName || '宝贝';
    name.textContent = child;
    status.textContent = incoming ? `${child}来电` : '正在呼叫 Kid Buddy…';
    answer.hidden = !incoming;
    dialog.showModal();
    onChange();
    (incoming ? answer : hang).focus();
    timeout = setTimeout(() => { end(); notify(incoming ? '未接来电' : '孩子暂时没有接听'); }, 31000);
  }

  function start() {
    if (dialog.open) return;
    const session = getState();
    if (!session.bound) return openSetup();
    if (session.online !== true) return notify(session.online === false ? '设备离线，暂时无法呼叫' : '等待设备同步后再呼叫');
    show(false);
    send('device-incoming-call', { caller: session.familyRole || '家长' });
  }

  function update(message) {
    if (message.state === 'outgoing' && !dialog.open && getState().bound) show(true);
    if (!dialog.open) return;
    if (message.state === 'ended') {
      end(false);
      notify(message.missed ? '未接通' : '通话已结束');
    }
    if (message.state === 'active') {
      clearTimeout(timeout);
      clearInterval(timer);
      answer.hidden = true;
      hang.focus();
      const started = Date.now() - (Number(message.duration) || 0) * 1000;
      const tick = () => {
        const elapsed = Math.floor((Date.now() - started) / 1000);
        status.textContent = `已接通 · ${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
      };
      tick();
      timer = setInterval(tick, 1000);
    }
  }

  answer.addEventListener('click', () => {
    status.textContent = '正在接通…';
    send('device-call-answer');
  });
  hang.addEventListener('click', () => end());
  dialog.addEventListener('cancel', event => { event.preventDefault(); end(); });
  window.addEventListener('pagehide', () => end());
  return { start, update };
}
