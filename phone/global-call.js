export function mountGlobalCall(dialog, { getState, send, onChange, openSetup, openLocation }) {
  const badge = dialog.querySelector('#call-sos-badge');
  const name = dialog.querySelector('#call-name');
  const status = dialog.querySelector('#call-status');
  const loc = dialog.querySelector('#call-sos-location');
  const answer = dialog.querySelector('.answer');
  const hang = dialog.querySelector('.hang');
  const locate = dialog.querySelector('.locate');
  const toast = document.querySelector('#call-toast');
  let timer;
  let timeout;
  let toastTimeout;
  let sosPhase = null;

  function notify(text) {
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('is-visible'), 2600);
  }

  function clearSosUi() {
    sosPhase = null;
    dialog.classList.remove('is-sos');
    if (badge) badge.hidden = true;
    if (loc) loc.hidden = true;
    if (locate) locate.hidden = true;
  }

  function end(notifyDevice = true) {
    clearInterval(timer);
    clearTimeout(timeout);
    const wasSos = Boolean(sosPhase);
    if (!dialog.open) {
      clearSosUi();
      return;
    }
    if (notifyDevice) send(wasSos ? 'device-sos-decline' : 'device-call-end');
    clearSosUi();
    dialog.close();
    onChange();
  }

  function show(incoming) {
    clearSosUi();
    const child = getState().babyName || '宝贝';
    name.textContent = child;
    status.textContent = incoming ? `${child}来电` : '正在呼叫 Kid Buddy…';
    answer.hidden = !incoming;
    dialog.showModal();
    onChange();
    (incoming ? answer : hang).focus();
    timeout = setTimeout(() => { end(); notify(incoming ? '未接来电' : '孩子暂时没有接听'); }, 31000);
  }

  function showSos(message) {
    clearInterval(timer);
    clearTimeout(timeout);
    sosPhase = 'calling';
    const child = getState().babyName || '宝贝';
    const place = message.locationName || getState().location?.name || '阳光幼儿园';
    dialog.classList.add('is-sos');
    if (badge) badge.hidden = false;
    name.textContent = `${child} · 紧急呼叫`;
    status.textContent = '孩子触发 SOS 求助，请立即接听';
    if (loc) {
      loc.textContent = `定位：${place} · 刚刚上报`;
      loc.hidden = false;
    }
    answer.hidden = false;
    if (locate) locate.hidden = false;
    if (!dialog.open) dialog.showModal();
    onChange();
    answer.focus();
  }

  function start() {
    if (dialog.open) return;
    const session = getState();
    if (!session.bound) return openSetup();
    if (session.powered === false) return notify('波波当前未开机，暂时无法呼叫');
    if (session.online !== true) return notify(session.online === false ? '波波流量年卡已过期，请先续费流量年卡' : '等待设备同步后再呼叫');
    show(false);
    send('device-incoming-call', { caller: session.familyRole || '家长' });
  }

  function update(message) {
    if (sosPhase) return;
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

  function updateSos(message) {
    if (!getState().bound) return;
    if (message.phase === 'calling') {
      showSos(message);
      return;
    }
    if (message.phase === 'connected') {
      if (!dialog.open) showSos(message);
      sosPhase = 'connected';
      clearInterval(timer);
      answer.hidden = true;
      hang.focus();
      const started = Date.now();
      const tick = () => {
        const elapsed = Math.floor((Date.now() - started) / 1000);
        status.textContent = `紧急通话中 · ${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
      };
      tick();
      timer = setInterval(tick, 1000);
      return;
    }
    if (message.phase === 'canceled') {
      if (sosPhase) end(false);
      notify('孩子已取消紧急呼叫');
      return;
    }
    if (message.phase === 'result') {
      if (sosPhase) end(false);
      if (message.call === 'connected') notify('紧急通话已结束，位置已保存至守护日报');
      else if (message.call === 'unanswered') notify('孩子发起的 SOS 暂未接听，已保留在消息页可一键回拨');
      else if (message.call === 'unavailable') notify('波波流量年卡已过期，无法发起 SOS 呼叫');
    }
  }

  answer.addEventListener('click', () => {
    status.textContent = '正在接通…';
    send(sosPhase ? 'device-sos-answer' : 'device-call-answer');
  });
  hang.addEventListener('click', () => end());
  locate?.addEventListener('click', () => {
    if (sosPhase) end(false);
    openLocation?.();
  });
  dialog.addEventListener('cancel', event => { event.preventDefault(); end(); });
  window.addEventListener('pagehide', () => end());
  return { start, update, updateSos };
}
