// Shared attribute editor.
//
// Extracted from the Script Board inspector so the same label, range, number,
// color, select, boolean, text and tab controls can render inside any
// workspace. Callers own the values: a control asks onChange(key, value) and
// then reads the accepted value back, keeping clamping and normalization in
// the model instead of the DOM.

import {formatFieldValue} from './script-board-model.js';

let sequence = 0;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function controlId(key) {
  sequence += 1;
  return 'attr-' + String(key || 'field').replace(/[^a-zA-Z0-9_-]/g, '') + '-' + sequence.toString(36);
}

function accepted(field, raw, onChange, options) {
  onChange(field.key, raw);
  if (typeof options.read === 'function') {
    const next = options.read(field.key);
    if (next !== undefined) return next;
  }
  return raw;
}

function rangeControl(field, value, onChange, options) {
  const row = node('div', 'sb-field sb-field-range');
  const id = controlId(field.key);
  const label = node('label', 'sb-field-label', field.label);
  label.htmlFor = id;
  const readout = node('div', 'sb-field-readout');
  const current = node('output', 'sb-field-value', formatFieldValue(field, value));
  current.htmlFor = id;
  const range = document.createElement('input');
  range.type = 'range';
  range.id = id;
  range.min = String(field.min);
  range.max = String(field.max);
  range.step = String(field.step || 1);
  range.value = String(value);
  range.setAttribute('aria-label', field.label);
  const number = document.createElement('input');
  number.type = 'number';
  number.className = 'sb-number';
  number.min = String(field.min);
  number.max = String(field.max);
  number.step = String(field.step || 1);
  number.value = String(value);
  number.setAttribute('aria-label', field.label + ' exact value');
  const unit = field.unit ? node('small', 'sb-field-unit', field.unit) : null;

  const sync = next => {
    range.value = String(next);
    number.value = String(next);
    current.textContent = formatFieldValue(field, next);
  };
  const commit = raw => {
    if (raw === '') {
      sync(value);
      return;
    }
    sync(accepted(field, raw, onChange, options));
  };
  range.addEventListener('input', () => commit(range.value));
  number.addEventListener('change', () => commit(number.value));
  readout.append(current, number);
  if (unit) readout.append(unit);
  row.append(label, readout, range);
  const update = next => {
    value = next;
    sync(next);
  };
  return {element: row, update};
}

function colorControl(field, value, onChange, options) {
  const row = node('div', 'sb-field sb-field-color');
  const id = controlId(field.key);
  const label = node('label', 'sb-field-label', field.label);
  label.htmlFor = id;
  const swatch = document.createElement('input');
  swatch.type = 'color';
  swatch.id = id;
  swatch.value = value;
  swatch.setAttribute('aria-label', field.label);
  const hex = document.createElement('input');
  hex.type = 'text';
  hex.className = 'sb-hex';
  hex.maxLength = 7;
  hex.value = value;
  hex.spellcheck = false;
  hex.setAttribute('aria-label', field.label + ' hex value');
  const sync = next => {
    swatch.value = next;
    hex.value = next;
  };
  const commit = raw => sync(accepted(field, raw, onChange, options));
  swatch.addEventListener('input', () => commit(swatch.value));
  hex.addEventListener('change', () => commit(hex.value));
  row.append(label, swatch, hex);
  const update = next => {
    value = next;
    sync(next);
  };
  return {element: row, update};
}

function booleanControl(field, value, onChange, options) {
  const row = node('div', 'sb-field sb-field-boolean');
  const label = node('label', 'sb-toggle');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = Boolean(value);
  input.setAttribute('aria-label', field.label);
  const track = node('span', 'sb-toggle-track');
  const text = node('span', 'sb-toggle-text', field.label);
  label.append(input, track, text);
  input.addEventListener('change', () => {
    const next = accepted(field, input.checked, onChange, options);
    input.checked = Boolean(next);
  });
  row.append(label);
  const update = next => {
    value = next;
    input.checked = Boolean(next);
  };
  return {element: row, update};
}

function selectControl(field, value, onChange, options) {
  const row = node('div', 'sb-field sb-field-select');
  const id = controlId(field.key);
  const label = node('label', 'sb-field-label', field.label);
  label.htmlFor = id;
  const select = document.createElement('select');
  select.id = id;
  for (const option of field.options) {
    const item = document.createElement('option');
    item.value = option.value;
    item.textContent = option.label;
    select.append(item);
  }
  select.value = value;
  select.addEventListener('change', () => {
    select.value = String(accepted(field, select.value, onChange, options));
  });
  row.append(label, select);
  const update = next => {
    value = next;
    select.value = String(next);
  };
  return {element: row, update};
}

function textControl(field, value, onChange, options) {
  const row = node('div', 'sb-field sb-field-text');
  const id = controlId(field.key);
  const label = node('label', 'sb-field-label', field.label);
  label.htmlFor = id;
  const input = document.createElement('input');
  input.type = 'text';
  input.id = id;
  input.maxLength = field.maxLength || 80;
  input.value = value;
  input.autocomplete = 'off';
  input.addEventListener('input', () => accepted(field, input.value, onChange, options));
  row.append(label, input);
  const update = next => {
    value = next;
    if (document.activeElement !== input) input.value = next;
  };
  return {element: row, update};
}

export function createFieldControl(field, value, onChange, options = {}) {
  if (!field || typeof onChange !== 'function') {
    return {element: document.createElement('div'), update() {}};
  }
  if (field.type === 'range' || field.type === 'number') return rangeControl(field, value, onChange, options);
  if (field.type === 'color') return colorControl(field, value, onChange, options);
  if (field.type === 'boolean') return booleanControl(field, value, onChange, options);
  if (field.type === 'select') return selectControl(field, value, onChange, options);
  return textControl(field, value, onChange, options);
}

export function createFields(fields = [], values = {}, onChange, options = {}) {
  const wrap = node('div', 'sb-fields');
  const controls = new Map();
  for (const field of fields) {
    const control = createFieldControl(field, values?.[field.key], onChange, options);
    controls.set(field.key, control);
    wrap.append(control.element);
  }
  return {
    element: wrap,
    update(next = values) {
      for (const field of fields) controls.get(field.key)?.update(next?.[field.key]);
    }
  };
}

export function createTabStrip(tabs = [], activeId, onSelect, label = 'Inspector views') {
  const list = node('div', 'sb-tabs');
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', label);
  const order = tabs.map(tab => tab.id);
  for (const definition of tabs) {
    const tab = node('button', 'sb-tab', definition.label);
    tab.type = 'button';
    tab.dataset.tab = definition.id;
    tab.id = 'sb-tab-' + definition.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(activeId === definition.id));
    tab.setAttribute('aria-controls', 'sb-panel-' + definition.id);
    tab.tabIndex = activeId === definition.id ? 0 : -1;
    tab.addEventListener('click', () => onSelect(definition.id));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const current = order.indexOf(activeId);
      const index = event.key === 'Home' ? 0
        : event.key === 'End' ? order.length - 1
          : (current + (event.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length;
      onSelect(order[index]);
    });
    list.append(tab);
  }
  return list;
}
