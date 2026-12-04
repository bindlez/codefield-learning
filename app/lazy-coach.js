// Load the coach panel only when a learner asks for it. The page keeps the
// same public API, so notebook prompts, tutor buttons and keyboard shortcuts
// still work; the first request pays the module cost.
export function lazyCoach(options = {}) {
  if (window.codefieldCoach?.configure) { window.codefieldCoach.configure(options); return window.codefieldCoach; }
  let configuration=options;
  let real = null;
  let loading = null;
  const toggle = document.querySelector('#coach-toggle');

  const detach = () => {
    toggle?.removeEventListener('click', onToggle, true);
    document.removeEventListener('keydown', onShortcut, true);
  };
  const load = () => {
    loading ??= import('./ai.js').then(({ initCoach }) => {
      real = initCoach({...options,context:()=>configuration.context?.() || {}});
      detach();
      window.codefieldCoach=api;
      return real;
    }).catch(error => { loading = null; throw error; });
    return loading;
  };

  function onShortcut(event) {
    if (real || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'j') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    load().then(() => document.dispatchEvent(new KeyboardEvent('keydown', {key: 'j', ctrlKey: event.ctrlKey, metaKey: event.metaKey, bubbles: true}))).catch(() => {});
  }

  function onToggle(event) {
    if (real) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    load().then(() => toggle?.click()).catch(() => {});
  }

  if (toggle) toggle.addEventListener('click', onToggle, true);
  document.addEventListener('keydown', onShortcut, true);

  const api = {
    configure: next => { if(!next.fallback)configuration=next; },
    open: () => load().then(coach => coach?.open()),
    close: () => real ? real.close() : load().then(coach => coach?.close()),
    isOpen: () => Boolean(real?.isOpen?.()),
    notify: (...args) => load().then(coach => coach?.notify?.(...args)),
    ask: (...args) => load().then(coach => coach?.ask?.(...args)),
    connection: () => real?.connection?.() ?? { provider: 'gemini', model: '', baseUrl: '', apiKey: '', level: 'guided', includeCode: true, think: false },
    ready: () => load()
  };
  window.codefieldCoach = api;
  return api;
}
