// Install Codefield as an app. The service worker keeps a small shell and
// static build assets available; the page still loads its routes normally.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const showUpdate = registration => {
    if (!registration?.waiting || document.getElementById('cf-update-ready')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'cf-update-ready';
    button.className = 'cf-update-ready';
    button.textContent = 'Update ready — Reload';
    button.setAttribute('aria-label', 'Reload Codefield to use the new version');
    button.addEventListener('click', () => {
      button.disabled = true;
      registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    });
    document.body.append(button);
  };

  const register = () => navigator.serviceWorker.register('./sw.js').then(registration => {
    showUpdate(registration);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(registration);
      });
    });
  }).catch(() => {});
  // The app is usable before the offline shell exists. Register after first
  // paint so shell caching never competes with the initial route.
  const scheduleRegister = () => ('requestIdleCallback' in window ? requestIdleCallback(register, {timeout: 4000}) : setTimeout(register, 1200));
  if (document.readyState === 'complete') scheduleRegister();
  else window.addEventListener('load', scheduleRegister, {once:true});
}
