import {compilerToastModel} from './compiler-toast-model.js';

/** A single, dismissible compiler toast shared by every compiled language. */
export function mountCompilerToast({onGoToLine, onShowDetails} = {}) {
  const host = document.createElement('div');
  host.className = 'compiler-toast';
  host.setAttribute('role', 'status');
  host.setAttribute('aria-live', 'polite');
  host.hidden = true;
  const body = document.createElement('div');
  body.className = 'compiler-toast-body';
  const kicker = document.createElement('span');
  kicker.className = 'compiler-toast-kicker';
  const title = document.createElement('strong');
  title.className = 'compiler-toast-title';
  const detail = document.createElement('small');
  detail.className = 'compiler-toast-detail';
  body.append(kicker, title, detail);
  const actions = document.createElement('div');
  actions.className = 'compiler-toast-actions';
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'compiler-toast-go';
  go.textContent = 'Go to line';
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'compiler-toast-more';
  more.textContent = 'Full output';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'compiler-toast-close';
  close.setAttribute('aria-label', 'Dismiss compiler message');
  close.textContent = '×';
  actions.append(go, more, close);
  host.append(body, actions);
  document.body.append(host);
  let current = null;
  let timer = 0;
  let hideTimer = 0;
  const hide = () => {
    clearTimeout(timer);
    clearTimeout(hideTimer);
    host.classList.remove('is-visible');
    hideTimer = window.setTimeout(() => { if (!host.classList.contains('is-visible')) host.hidden = true; }, 180);
    current = null;
  };
  const show = (result, options = {}) => {
    // A stale toast can jump to a line in a program that is no longer open.
    if (options.code !== undefined && options.currentCode !== undefined && options.code !== options.currentCode) return false;
    const model = compilerToastModel(result, options.language);
    if (!model) { hide(); return false; }
    current = {...model, ...options};
    kicker.textContent = model.tool + ' · ' + (model.code || 'compile') + (model.line ? ' · line ' + model.line : '');
    title.textContent = model.title;
    detail.textContent = [model.detail, model.count > 1 ? model.count + ' errors' : ''].filter(Boolean).join(' · ');
    detail.hidden = !detail.textContent;
    go.hidden = !Number.isInteger(model.line);
    more.hidden = !onShowDetails;
    host.hidden = false;
    // Add the visible state synchronously. A frozen background tab may never
    // run the next animation frame, and a mounted error must still be readable.
    host.classList.add('is-visible');
    clearTimeout(timer);
    timer = window.setTimeout(hide, 10000);
    return true;
  };
  go.onclick = () => { if (current && Number.isInteger(current.line)) { const line = current.line; hide(); onGoToLine?.(line); } };
  more.onclick = () => { const model = current; hide(); if (model) onShowDetails?.(model); };
  close.onclick = hide;
  const onKey = event => { if (event.key === 'Escape' && !host.hidden) { event.preventDefault(); hide(); } };
  document.addEventListener('keydown', onKey);
  host.addEventListener('mouseenter', () => clearTimeout(timer));
  host.addEventListener('mouseleave', () => { if (!host.hidden) timer = window.setTimeout(hide, 4500); });
  return {show, hide, destroy() { hide(); document.removeEventListener('keydown', onKey); host.remove(); }};
}