import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COMPONENTS,
  SCRIPT_LIBRARY,
  addComponent,
  boardUsesCompactLayout,
  clamp,
  componentSummary,
  createComponent,
  createSampleBoard,
  duplicateComponent,
  findComponent,
  formatFieldValue,
  layerComponent,
  moveComponent,
  normalizeBoard,
  normalizeFieldValue,
  removeComponent,
  sceneSummary,
  scriptById,
  setComponentEnabled,
  tidyLayout,
  updateField
} from '../app/script-board-model.js';
import {buildScriptView, fieldEffect, sourceText} from '../app/script-board-code.js';

test('script library is internally coherent and exposes every field type', () => {
  const ids = new Set();
  const types = new Set();
  for (const script of SCRIPT_LIBRARY) {
    assert.equal(ids.has(script.id), false, 'duplicate script id: ' + script.id);
    ids.add(script.id);
    assert.ok(script.name && script.glyph && script.accent && script.blurb);
    assert.ok(Array.isArray(script.fields) && script.fields.length);
    const keys = new Set();
    for (const field of script.fields) {
      assert.equal(keys.has(field.key), false, 'duplicate field: ' + field.key);
      keys.add(field.key);
      types.add(field.type);
      if (field.type === 'select') {
        assert.ok(Array.isArray(field.options) && field.options.length);
        assert.ok(field.options.some(option => option.value === field.default));
      }
      if (field.type === 'range') {
        assert.ok(field.min <= field.default && field.default <= field.max);
        assert.ok(field.step > 0);
      }
    }
    for (const key of script.summary) assert.ok(keys.has(key), 'missing summary field: ' + key);
  }
  assert.deepEqual([...types].sort(), ['boolean', 'color', 'range', 'select', 'text']);
});

test('board density requests compact cards before the three-row grid can collide', () => {
  assert.equal(boardUsesCompactLayout(305), true);
  assert.equal(boardUsesCompactLayout(395), true);
  assert.equal(boardUsesCompactLayout(396), false);
  assert.equal(boardUsesCompactLayout(442), false);
  assert.equal(boardUsesCompactLayout(0), false);
  assert.equal(boardUsesCompactLayout(Number.NaN), false);
});

test('field values are clamped, normalized, and kept in their declared shape', () => {
  const radius = scriptById('orbit').fields.find(field => field.key === 'radius');
  assert.equal(normalizeFieldValue(radius, 9999), 340);
  assert.equal(normalizeFieldValue(radius, -5), 40);
  assert.equal(normalizeFieldValue(radius, 'not a number'), 180);
  assert.equal(normalizeFieldValue(radius, 100.6), 101);

  const color = scriptById('orbit').fields.find(field => field.key === 'color');
  assert.equal(normalizeFieldValue(color, '#ABC'), '#aabbcc');
  assert.equal(normalizeFieldValue(color, 'not-a-color'), '#8bffda');

  const direction = scriptById('orbit').fields.find(field => field.key === 'direction');
  assert.equal(normalizeFieldValue(direction, 'ccw'), 'ccw');
  assert.equal(normalizeFieldValue(direction, 'sideways'), 'cw');

  const text = scriptById('label').fields.find(field => field.key === 'text');
  assert.equal(normalizeFieldValue(text, 'a'.repeat(90)).length, 40);
  assert.equal(clamp(Number.NaN, 2, 9), 2);
});

test('components start with defaults and sample boards contain several scripts', () => {
  const component = createComponent('particles', {x: 9, y: -3});
  assert.ok(component);
  assert.equal(component.scriptId, 'particles');
  assert.equal(component.x, 0.96);
  assert.equal(component.y, 0.02);
  assert.equal(component.values.count, 90);
  assert.equal(component.values.shape, 'drift');
  assert.equal(component.enabled, true);

  const board = createSampleBoard();
  assert.equal(board.version, 1);
  assert.equal(board.components.length, 7);
  assert.equal(new Set(board.components.map(item => item.id)).size, 7);
  assert.ok(board.components.every(item => scriptById(item.scriptId)));
  assert.match(sceneSummary(board), /^A live scene with 7 scripts:/);
});

test('the sample board holds seven scripts in clean slots', () => {
  const board = createSampleBoard();
  assert.equal(board.components.length, 7);
  const spots = new Set(board.components.map(component => component.x.toFixed(2) + ':' + component.y.toFixed(2)));
  assert.equal(spots.size, 7);
  const extra = addComponent(board, 'pulse');
  assert.ok(extra);
  assert.equal(board.components.length, 8);
  assert.deepEqual([extra.x, extra.y], [0.5, 0.78]);
});

test('board hydration accepts empty boards and rejects unknown or malformed scripts', () => {
  assert.deepEqual(normalizeBoard({components: []}), {version: 1, components: []});
  assert.equal(normalizeBoard(null), null);
  assert.equal(normalizeBoard({}), null);
  assert.equal(normalizeBoard({components: 'nope'}), null);

  const hydrated = normalizeBoard({
    components: [
      {id: 'keep', scriptId: 'orbit', x: 0.42, y: 0.51, enabled: false, values: {radius: 999, color: '#ABC', direction: 'ccw'}},
      {id: 'unknown', scriptId: 'not-a-script'},
      {id: 'keep', scriptId: 'pulse', x: 1.4, y: -2},
      {scriptId: 'label', values: {text: 'kept'}}
    ]
  });
  assert.ok(hydrated);
  assert.equal(hydrated.components.length, 3);
  assert.equal(hydrated.components[0].values.radius, 340);
  assert.equal(hydrated.components[0].values.color, '#aabbcc');
  assert.equal(hydrated.components[0].enabled, false);
  assert.notEqual(hydrated.components[1].id, 'keep');
  assert.equal(hydrated.components[1].x, 0.96);
  assert.equal(hydrated.components[1].y, 0.02);
  assert.equal(hydrated.components[2].values.text, 'kept');
});

test('multiple components can be added, moved, layered, duplicated, disabled, and removed', () => {
  const board = {version: 1, components: []};
  const first = addComponent(board, 'orbit', {x: 0.2, y: 0.2});
  const second = addComponent(board, 'pulse', {x: 0.7, y: 0.4});
  assert.ok(first && second);
  assert.equal(board.components.length, 2);
  assert.equal(addComponent(board, 'not-real'), null);

  moveComponent(board, first.id, -1, 3);
  assert.equal(first.x, 0.02);
  assert.equal(first.y, 0.96);

  assert.equal(layerComponent(board, first.id, 1), true);
  assert.deepEqual(board.components.map(item => item.scriptId), ['pulse', 'orbit']);
  assert.equal(layerComponent(board, first.id, -1), true);
  assert.deepEqual(board.components.map(item => item.scriptId), ['orbit', 'pulse']);

  const duplicate = duplicateComponent(board, first.id);
  assert.ok(duplicate);
  assert.notEqual(duplicate.id, first.id);
  assert.notEqual(duplicate.values, first.values);
  duplicate.values.radius = 77;
  assert.equal(first.values.radius, 180);

  updateField(board, first.id, 'radius', 30);
  assert.equal(first.values.radius, 40);
  setComponentEnabled(board, first.id, false);
  assert.equal(first.enabled, false);
  assert.equal(removeComponent(board, second.id), true);
  assert.equal(findComponent(board, second.id), null);
  assert.equal(removeComponent(board, second.id), false);
  assert.match(componentSummary(first), /Radius 40px/);
  assert.match(componentSummary(first), /Speed 0.8×/);
});

test('atmosphere is a singleton so two backdrops cannot hide each other', () => {
  const board = createSampleBoard();
  const backdrop = board.components.find(component => component.scriptId === 'backdrop');
  assert.ok(backdrop);
  assert.equal(addComponent(board, 'backdrop'), null);
  assert.equal(duplicateComponent(board, backdrop.id), null);
  assert.equal(board.components.filter(component => component.scriptId === 'backdrop').length, 1);
});

test('the board refuses more than the component limit', () => {
  const board = {version: 1, components: []};
  for (let index = 0; index < MAX_COMPONENTS; index++) {
    assert.ok(addComponent(board, 'wave', {x: 0.1, y: 0.1}));
  }
  assert.equal(board.components.length, MAX_COMPONENTS);
  assert.equal(addComponent(board, 'wave'), null);
  assert.equal(duplicateComponent(board, board.components[0].id), null);
});

test('tidy layout assigns every component a unique slot without changing layer order', () => {
  const board = createSampleBoard();
  const order = board.components.map(component => component.id);
  tidyLayout(board);
  assert.deepEqual(board.components.map(component => component.id), order);
  const spots = new Set(board.components.map(component => component.x.toFixed(2) + ':' + component.y.toFixed(2)));
  assert.equal(spots.size, board.components.length);
  const backdrop = board.components.find(component => component.scriptId === 'backdrop');
  assert.deepEqual([backdrop.x, backdrop.y], [0.17, 0.17]);
  assert.deepEqual([board.components[1].x, board.components[1].y], [0.5, 0.17]);
  assert.deepEqual([board.components[2].x, board.components[2].y], [0.83, 0.17]);
  tidyLayout(board);
  assert.equal(new Set(board.components.map(component => component.x + ':' + component.y)).size, board.components.length);
});

test('code visualization reflects live values and scene bindings', () => {
  const board = createSampleBoard();
  const orbit = board.components.find(component => component.scriptId === 'orbit');
  const view = buildScriptView(orbit, scriptById('orbit'));
  assert.equal(view.filename, 'orbit.script');
  assert.equal(view.fields.length, 7);
  assert.equal(view.bindings.length, 7);
  assert.equal(fieldEffect('orbit', 'radius'), 'ellipse radius');
  assert.equal(fieldEffect('orbit', 'not-a-field'), 'drives the scene');
  assert.match(sourceText(view), /^script Orbit \{$/m);
  assert.match(sourceText(view), /radius: 180, \/\/ ellipse radius/);
  assert.match(sourceText(view), /direction: "cw", \/\/ orbit direction/);
  assert.equal(view.bindings.find(binding => binding.key === 'size').display, '8px');

  updateField(board, orbit.id, 'radius', 260);
  const updated = buildScriptView(orbit, scriptById('orbit'));
  assert.match(sourceText(updated), /radius: 260, \/\/ ellipse radius/);
  assert.doesNotMatch(sourceText(updated), /radius: 180/);

  const label = board.components.find(component => component.scriptId === 'label');
  const labelSource = sourceText(buildScriptView(label, scriptById('label')));
  assert.match(labelSource, /text: "HELLO, FIELD", \/\/ rendered string/);
  assert.doesNotMatch(labelSource, /<|>/);
});

test('every exposed field has an explicit scene binding in the code view', () => {
  for (const script of SCRIPT_LIBRARY) {
    const component = createComponent(script.id);
    const view = buildScriptView(component, script);
    assert.equal(view.bindings.length, script.fields.length);
    for (const field of script.fields) {
      assert.notEqual(fieldEffect(script.id, field.key), 'drives the scene', script.id + '.' + field.key);
    }
  }
});

test('inspector formatting keeps units, labels, and escaped text human-readable', () => {
  const board = createSampleBoard();
  const orbit = board.components.find(item => item.scriptId === 'orbit');
  assert.equal(formatFieldValue(scriptById('orbit').fields.find(field => field.key === 'radius'), 180), '180px');
  assert.equal(formatFieldValue(scriptById('orbit').fields.find(field => field.key === 'speed'), 0.8), '0.8×');
  assert.equal(formatFieldValue(scriptById('orbit').fields.find(field => field.key === 'direction'), 'cw'), 'Clockwise');
  const label = board.components.find(item => item.scriptId === 'label');
  assert.equal(label.values.text, 'HELLO, FIELD');
  assert.match(componentSummary(label), /Text “HELLO, FIELD”/);
  assert.match(sceneSummary(board), /Backdrop, Orbit, Pulse, Particles, Scan, Wave, Label/);
});
