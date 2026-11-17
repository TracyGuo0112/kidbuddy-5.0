export const watchCommerce = (commerce) => {
  const refresh = () => { if (!document.hidden) commerce.getState(); };
  let timer = setInterval(refresh, 1000);
  const start = () => { clearInterval(timer); timer = setInterval(refresh, 1000); refresh(); };
  window.addEventListener('focus', refresh);
  window.addEventListener('pageshow', start);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pagehide', () => clearInterval(timer));
};
