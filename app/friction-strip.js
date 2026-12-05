// A quiet line under the editor that points at small, local friction: an unused
// name, an assignment where a comparison was meant, an empty handler. It never
// runs a model, never blocks typing and stays hidden until there is something
// worth saying. Loaded from core-foundation so every route gets it.
import { frictionFor } from './debug-ladder.js';

const OFF_KEY = 'codefield.friction.off';
let panel = null;
let text = null;
let next = null;
let timer = 0;
let issues = [];
let index = 0;
let seen = '';
let lastInput = null;

function language() {
  return document.querySelector('#language')?.value
    || document.querySelector('#practice-language')?.value
    || document.documentElement.dataset.language
    || 'ruby';
}

function hostNear(input) {
  return input?.closest?.('.editor-panel, .practice-pad-column, .learn-workbench, .workbench, .practice-editor-host') || null;
}

function host() {
  return document.querySelector('.editor-panel')
    || document.querySelector('.practice-pad-column')
    || document.querySelector('.learn-workbench')
    || document.querySelector('.workbench')
    || document.querySelector('#practice-editor')?.parentElement
    || null;
}

function off() {
  try { return sessionStorage.getItem(OFF_KEY) === '1'; } catch { return false; }
}

function paint() {
  if (!panel) return;
  const issue = issues[index];
  if (!issue) { panel.hidden = true; return; }
  panel.hidden = false;
  text.textContent = `Line ${issue.line}: ${issue.message}`;
  next.hidden = issues.length < 2;
  panel.title = issue.hint;
}

function build() {
  if (panel) return panel;
  const strip = document.createElement('aside');
  strip.className = 'friction-strip';
  strip.id = 'codefield-friction';
  strip.setAttribute('aria-live', 'polite');
  const icon = document.createElement('span');
  icon.className = 'friction-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '⌁';
  text = document.createElement('span');
  text.className = 'friction-text';
  next = document.createElement('button');
  next.type = 'button';
  next.className = 'friction-next';
  next.textContent = 'Next';
  next.onclick = () => { index = (index + 1) % Math.max(1, issues.length); paint(); };
  const hide = document.createElement('button');
  hide.type = 'button';
  hide.className = 'friction-dismiss';
  hide.setAttribute('aria-label', 'Hide these notes');
  hide.textContent = '×';
  hide.onclick = () => {
    try { sessionStorage.setItem(OFF_KEY, '1'); } catch {}
    strip.hidden = true;
  };
  strip.append(icon, text, next, hide);
  panel = strip;
  return strip;
}

function scan() {
  if (off()) return;
  // The event that scheduled this scan knows which editor was typed in; on a
  // page with two editors the focused one is not always the right one.
  const input = lastInput?.isConnected ? lastInput : null;
  const editor = window.codefieldEditors?.activeEditor?.();
  const code = input?.value || editor?.getValue?.() || document.querySelector('.code-input')?.value || '';
  if (!code || code === seen) return;
  seen = code;
  issues = frictionFor({ code, language: language() });
  index = 0;
  const target = hostNear(input) || host();
  if (!target) return;
  const strip = build();
  const foot = target.querySelector('.editor-foot, .workbench-foot');
  const anchorHost = foot ? foot.parentElement : target;
  if (strip.parentElement !== anchorHost) {
    const editorEl = target.querySelector('.code-editor');
    if (foot) foot.before(strip);
    else if (editorEl) editorEl.after(strip);
    else target.append(strip);
  }
  paint();
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(scan, 1600);
}

// Only after the learner has typed: the starter code is not friction.
document.addEventListener('input', event => {
  const input = event.target?.closest?.('.code-input');
  if (!input && !event.target?.closest?.('.code-editor')) return;
  if (input) lastInput = input;
  if (!off()) schedule();
}, true);

// A language switch changes the reading of the same source.
document.addEventListener('change', event => {
  if (event.target?.matches?.('#language, #practice-language')) schedule();
}, true);

window.addEventListener('codefield:editor-value', schedule);
