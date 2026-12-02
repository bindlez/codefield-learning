import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_ATTRIBUTE_DEFAULTS,
  APP_ATTRIBUTE_FIELDS,
  accentInk,
  applyAppAttributes,
  normalizeAppAttributes,
  setAppAttribute
} from '../app/app-attributes-model.js';

test('app attributes use the board field types and keep unique keys', () => {
  const keys = new Set();
  const types = new Set();
  for (const field of APP_ATTRIBUTE_FIELDS) {
    assert.equal(keys.has(field.key), false, 'duplicate app attribute: ' + field.key);
    keys.add(field.key);
    types.add(field.type);
    assert.ok(Object.hasOwn(APP_ATTRIBUTE_DEFAULTS, field.key));
    if (field.type === 'select') {
      assert.ok(field.options.some(option => option.value === field.default));
    }
    if (field.type === 'range') {
      assert.ok(field.min <= field.default && field.default <= field.max);
      assert.ok(field.step > 0);
    }
  }
  assert.deepEqual([...types].sort(), ['boolean', 'color', 'range', 'select']);
});

test('app attributes clamp to the board schema and fall back to defaults', () => {
  const wide = normalizeAppAttributes({radius: 999, text: '#not-a-number', density: 'airy', accent: '#ABC'});
  assert.equal(wide.radius, 18);
  assert.equal(wide.text, 14);
  assert.equal(wide.density, 'cozy');
  assert.equal(wide.accent, '#aabbcc');

  const fallback = normalizeAppAttributes({accent: 'nope', grid: 'off', motion: 0});
  assert.equal(fallback.accent, '#8bffda');
  assert.equal(fallback.grid, false);
  assert.equal(fallback.motion, false);

  const target = normalizeAppAttributes({});
  assert.deepEqual(target, {...APP_ATTRIBUTE_DEFAULTS});
});

test('setAppAttribute normalizes in place and ignores unknown keys', () => {
  const attributes = normalizeAppAttributes({});
  setAppAttribute(attributes, 'radius', 2);
  assert.equal(attributes.radius, 4);
  setAppAttribute(attributes, 'density', 'compact');
  assert.equal(attributes.density, 'compact');
  const before = {...attributes};
  setAppAttribute(attributes, 'nope', 1);
  assert.deepEqual(attributes, before);
});

test('applyAppAttributes writes the shared CSS variables and data flags', () => {
  const root = {
    style: {values: {}, setProperty(key, value) { this.values[key] = value; }},
    dataset: {}
  };
  const applied = applyAppAttributes({accent: '#111111', radius: 16, grid: false, motion: false, density: 'compact'}, root);
  assert.equal(applied.accent, '#111111');
  assert.equal(root.style.values['--ui-radius'], '16px');
  assert.equal(root.style.values['--ui-accent'], '#111111');
  assert.equal(root.style.values['--ui-accent-ink'], '#f2fffa');
  assert.equal(root.style.values['--ui-gap'], '7px');
  assert.equal(root.dataset.grid, 'off');
  assert.equal(root.dataset.motion, 'off');
  assert.equal(root.dataset.density, 'compact');
  assert.equal(accentInk('#8bffda'), '#08201a');
});
