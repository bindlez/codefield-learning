// The app inspector.
//
// Mounted by the unified header on every page except the Script Board itself.
// It is the board's attribute editor with the whole app as the selected object:
// turn an attribute and the shared shell changes immediately.

import {createFields} from './attribute-editor.js';
import {
  APP_ATTRIBUTE_DEFAULTS,
  APP_ATTRIBUTE_FIELDS,
  applyAppAttributes,
  normalizeAppAttributes,
  setAppAttribute
} from './app-attributes-model.js';

const STORAGE_KEY = 'codefield.app.attributes.v1';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function readStored() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
}

function store(attributes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(attributes));
    return true;
  } catch {
    return false;
  }
}

export function mountAppAttributes(header) {
  if (!header || document.body.classList.contains('board-page')) return null;
  if (document.getElementById('app-attributes')) return null;

  const attributes = normalizeAppAttributes(readStored() || APP_ATTRIBUTE_DEFAULTS);
  applyAppAttributes(attributes);

  const toggle = node('button', 'attr-toggle');
  toggle.type = 'button';
  toggle.id = 'attr-toggle';
  toggle.setAttribute('aria-controls', 'app-attributes');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'App attributes');
  toggle.title = 'Open the app attribute editor';
  toggle.append(node('span', 'attr-toggle-glyph', '◎'), node('span', undefined, 'Attributes'));
  const local = header.querySelector('.local');
  if (local?.parentElement) local.parentElement.insertBefore(toggle, local);
  else header.append(toggle);

  const drawer = node('aside', 'attr-drawer');
  drawer.id = 'app-attributes';
  drawer.hidden = true;
  drawer.setAttribute('aria-label', 'App attributes');

  const head = node('div', 'attr-drawer-head');
  const glyph = node('span', 'sb-inspector-glyph', '◎');
  const heading = node('div', 'sb-inspector-heading');
  heading.append(
    node('p', 'sb-inspector-kicker', 'APP INSPECTOR'),
    node('h2', undefined, 'Attributes'),
    node('p', 'sb-inspector-blurb', 'The board inspector, applied to the whole app. Every field writes into the unified shell as you turn it.')
  );
  const close = node('button', 'attr-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close app attributes');
  head.append(glyph, heading, close);

  const section = node('div', 'sb-section-head');
  section.append(node('span', undefined, 'WORKSPACE'), node('span', undefined, APP_ATTRIBUTE_FIELDS.length + ' EXPOSED'));

  const status = node('p', 'attr-status');
  status.setAttribute('role', 'status');

  let fields;
  fields = createFields(APP_ATTRIBUTE_FIELDS, attributes, (key, value) => {
    setAppAttribute(attributes, key, value);
    applyAppAttributes(attributes);
    status.textContent = store(attributes) ? 'Applied and saved locally.' : 'Applied. Browser storage is unavailable.';
  }, {read: key => attributes[key]});

  const actions = node('div', 'sb-inspector-actions');
  const reset = node('button', 'sb-outline-button', 'Reset attributes');
  reset.type = 'button';
  reset.addEventListener('click', () => {
    Object.assign(attributes, APP_ATTRIBUTE_DEFAULTS);
    applyAppAttributes(attributes);
    fields.update(attributes);
    store(attributes);
    status.textContent = 'Attributes reset to the board defaults.';
  });
  actions.append(reset);

  const note = node('p', 'sb-inspector-note', 'Accent, surface, radius and type apply to the shared shell immediately. Saved in this browser.');

  drawer.append(head, section, fields.element, actions, note, status);
  document.body.append(drawer);

  function open(next = true) {
    drawer.hidden = !next;
    toggle.setAttribute('aria-expanded', String(next));
    if (next) close.focus({preventScroll: true});
  }

  toggle.addEventListener('click', () => open(drawer.hidden));
  close.addEventListener('click', () => {
    open(false);
    toggle.focus({preventScroll: true});
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || drawer.hidden) return;
    open(false);
    toggle.focus({preventScroll: true});
  });

  return {open, close: () => open(false), toggle, drawer};
}
