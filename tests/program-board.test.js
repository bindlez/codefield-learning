import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  MAX_COMPONENTS,
  PRESETS,
  SCRIPT_LIBRARY,
  addComponent,
  componentSummary,
  createComponent,
  createPresetBoard,
  createSampleBoard,
  duplicateComponent,
  findComponent,
  formatValue,
  moveComponent,
  normalizeBoard,
  normalizeFieldValue,
  parseSource,
  pipelineSummary,
  removeComponent,
  runPipeline,
  scriptById,
  setComponentEnabled,
  updateField
} from '../app/program-board-model.js';
import {buildPipelineSource, buildStepView, fieldEffect, sourceText} from '../app/program-board-code.js';

test('program library is coherent and every script runs without throwing', () => {
  const ids = new Set();
  for (const script of SCRIPT_LIBRARY) {
    assert.equal(ids.has(script.id), false, 'duplicate script id: ' + script.id);
    ids.add(script.id);
    assert.ok(script.name && script.glyph && script.accent && script.blurb);
    assert.equal(typeof script.run, 'function');
    const keys = new Set();
    for (const field of script.fields) {
      assert.equal(keys.has(field.key), false, 'duplicate field: ' + field.key);
      keys.add(field.key);
      if (field.type === 'select') assert.ok(field.options.some(option => option.value === field.default));
      if (field.type === 'range') assert.ok(field.min <= field.default && field.default <= field.max);
    }
    for (const key of script.summary) assert.ok(keys.has(key), 'missing summary field: ' + key);
    const component = createComponent(script.id);
    const outcome = script.run('sample', component.values);
    assert.ok(outcome && 'value' in outcome && ['pass', 'fail'].includes(outcome.status), script.id);
  }
});

test('the request preset trims, slugs, validates, and formats a value', () => {
  const board = createPresetBoard('request');
  const result = runPipeline(board);
  assert.equal(result.error, null);
  assert.equal(result.steps.length, 5);
  assert.equal(result.steps[0].after, 'hello, world!');
  assert.equal(result.steps[1].after, 'hello,-world!');
  assert.equal(result.steps[2].status, 'pass');
  assert.equal(result.finalValue, 'slug: hello,-world!');
  assert.equal(result.status, 'pass');
  assert.equal(result.failed, 0);
  assert.match(pipelineSummary(result), /5 steps · 5 passed · 0 failed/);
});

test('a failed validation stops the pipeline at that step', () => {
  const board = createPresetBoard('request');
  board.source = ' a ';
  const result = runPipeline(board);
  assert.equal(result.status, 'stopped');
  assert.equal(result.stoppedAt, 3);
  assert.equal(result.steps.length, 3);
  assert.equal(result.blocked.length, 2);
  assert.equal(result.blocked[0].status, 'blocked');
  assert.equal(result.steps[2].status, 'fail');
  assert.match(result.steps[2].message, /below 3/);
  assert.equal(result.finalValue, 'a');
  assert.match(pipelineSummary(result), /5 steps · 2 passed · 1 failed · 2 blocked/);
});

test('stop on fail can be turned off so later steps still run', () => {
  const board = createPresetBoard('request');
  board.source = ' a ';
  const validate = board.components.find(component => component.scriptId === 'validate');
  updateField(board, validate.id, 'stopOnFail', false);
  const result = runPipeline(board);
  assert.equal(result.stoppedAt, null);
  assert.equal(result.steps.length, 5);
  assert.equal(result.failed, 1);
  assert.equal(result.status, 'warn');
});

test('the order guard accepts only the allowed state', () => {
  const board = createPresetBoard('order');
  const paid = runPipeline(board);
  assert.equal(paid.finalValue, 'paid');
  assert.equal(paid.status, 'pass');
  assert.match(paid.steps[1].message, /\[Info\] Payment accepted/);

  board.source = 'shipped';
  const rejected = runPipeline(board);
  assert.equal(rejected.status, 'stopped');
  assert.equal(rejected.stoppedAt, 1);
  assert.match(rejected.steps[0].message, /Cannot move from “shipped” to “paid”/);
});

test('the number preset parses, branches, and formats', () => {
  const board = createPresetBoard('number');
  board.source = '42';
  assert.equal(runPipeline(board).finalValue, 'Adult: 42');

  board.source = '12';
  const young = runPipeline(board);
  assert.equal(young.stoppedAt, 2);
  assert.equal(young.steps[1].status, 'fail');

  board.source = 'not a number';
  const broken = runPipeline(board);
  assert.equal(broken.status, 'stopped');
  assert.equal(broken.steps[0].status, 'fail');
  assert.match(broken.steps[0].message, /is not a number/);
});

test('the retry preset reports the successful attempt or the failure', () => {
  const board = createPresetBoard('retry');
  const ok = runPipeline(board);
  assert.equal(ok.status, 'pass');
  assert.match(ok.steps[0].message, /Succeeded on attempt 2 after 250ms/);

  const retry = board.components.find(component => component.scriptId === 'retry');
  updateField(board, retry.id, 'succeedOn', 5);
  const failed = runPipeline(board);
  assert.equal(failed.status, 'stopped');
  assert.match(failed.steps[0].message, /Failed after 3 attempts/);
});

test('source parsing reports clear errors for numbers and JSON', () => {
  assert.deepEqual(parseSource('12', 'number'), {value: 12});
  assert.match(parseSource('abc', 'number').error, /not a number/);
  assert.match(parseSource('', 'number').error, /Enter a number/);
  assert.deepEqual(parseSource('{"a":1}', 'json'), {value: {a: 1}});
  assert.match(parseSource('{oops', 'json').error, /valid JSON/);
  assert.deepEqual(parseSource('  keep  ', 'text'), {value: '  keep  '});

  const board = createPresetBoard('number');
  board.source = 'abc';
  board.sourceType = 'number';
  const result = runPipeline(board);
  assert.equal(result.status, 'error');
  assert.equal(result.steps.length, 0);
  assert.match(pipelineSummary(result), /Source error/);
});

test('disabled scripts are skipped and an empty pipeline returns the source', () => {
  const board = createPresetBoard('request');
  const replace = board.components.find(component => component.scriptId === 'replace');
  setComponentEnabled(board, replace.id, false);
  const result = runPipeline(board);
  assert.equal(result.steps.length, 4);
  assert.equal(result.finalValue, 'slug: hello, world!');

  board.components = [];
  const empty = runPipeline(board);
  assert.equal(empty.status, 'empty');
  assert.equal(empty.finalValue, '  Hello, World!  ');
  assert.match(pipelineSummary(empty), /No scripts attached/);
});

test('board hydration normalizes values and rejects unknown scripts', () => {
  assert.equal(normalizeBoard(null), null);
  assert.equal(normalizeBoard({}), null);
  const hydrated = normalizeBoard({
    preset: 'order',
    source: 'pending',
    sourceType: 'text',
    components: [
      {id: 'keep', scriptId: 'guard', values: {from: 'draft', to: 'paid', stopOnFail: 'false'}},
      {id: 'unknown', scriptId: 'not-a-script'},
      {scriptId: 'output', values: {format: 'nope'}}
    ]
  });
  assert.ok(hydrated);
  assert.equal(hydrated.components.length, 2);
  assert.equal(hydrated.components[0].values.from, 'draft');
  assert.equal(hydrated.components[0].values.stopOnFail, false);
  assert.equal(hydrated.components[1].values.format, 'string');
  assert.equal(hydrated.preset, 'order');

  const field = scriptById('retry').fields.find(item => item.key === 'maxAttempts');
  assert.equal(normalizeFieldValue(field, 99), 5);
  assert.equal(normalizeFieldValue(field, 'x'), 3);
});

test('steps can be added, moved, duplicated, and removed up to the limit', () => {
  const board = createSampleBoard();
  const added = addComponent(board, 'log');
  assert.ok(added);
  assert.equal(board.components.length, 6);
  assert.equal(moveComponent(board, added.id, -1), true);
  assert.equal(board.components[4].id, added.id);
  const copy = duplicateComponent(board, added.id);
  assert.ok(copy);
  assert.notEqual(copy.id, added.id);
  assert.notEqual(copy.values, added.values);
  assert.equal(removeComponent(board, copy.id), true);
  assert.equal(findComponent(board, copy.id), null);

  while (board.components.length < MAX_COMPONENTS) assert.ok(addComponent(board, 'log'));
  assert.equal(addComponent(board, 'log'), null);
  assert.equal(duplicateComponent(board, board.components[0].id), null);
});

test('every preset is valid and produces a readable summary', () => {
  for (const preset of PRESETS) {
    const board = createPresetBoard(preset.id);
    assert.equal(board.components.length, preset.components.length);
    const result = runPipeline(board);
    assert.equal(result.error, null, preset.id);
    assert.ok(result.steps.length > 0, preset.id);
    for (const component of board.components) assert.ok(componentSummary(component).length > 0, preset.id);
  }
});

test('step source and pipeline source reflect live values', () => {
  const board = createPresetBoard('order');
  const guard = board.components[0];
  const view = buildStepView(guard, scriptById('guard'), runPipeline(board).steps[0]);
  assert.equal(view.filename, 'guard.step.js');
  assert.equal(view.bindings.length, 3);
  assert.equal(fieldEffect('guard', 'from'), 'allowed state');
  assert.equal(fieldEffect('guard', 'missing'), 'drives the step');
  assert.match(sourceText(view), /^function guard\(value, options\) \{/m);
  assert.match(sourceText(view), /const from = "pending"; \/\/ allowed state/);

  updateField(board, guard.id, 'to', 'shipped');
  const updated = buildStepView(guard, scriptById('guard'));
  assert.match(sourceText(updated), /const to = "shipped"/);

  const pipeline = buildPipelineSource(board, runPipeline(board));
  assert.match(pipeline, /let value = "pending";/);
  assert.match(pipeline, /value = guard\(value, \{ from: "pending", to: "shipped", stopOnFail: true \}\);/);
  assert.match(pipeline, /\/\/ final: "shipped"/);
});

test('pipeline pseudocode marks blocked steps and source errors', () => {
  const board = createPresetBoard('request');
  board.source = ' a ';
  const stopped = runPipeline(board);
  const stoppedSource = buildPipelineSource(board, stopped);
  assert.match(stoppedSource, /blocked by an earlier step/);
  assert.doesNotMatch(stoppedSource, /value = format\(/);
  assert.doesNotMatch(stoppedSource, /value = output\(/);

  board.source = 'abc';
  board.sourceType = 'number';
  const broken = runPipeline(board);
  const brokenSource = buildPipelineSource(board, broken);
  assert.match(brokenSource, /source error: .*not a number/);
  assert.doesNotMatch(brokenSource, /value = trim\(/);
});

test('value formatting keeps strings quoted and long values short', () => {
  assert.equal(formatValue('abc'), '"abc"');
  assert.equal(formatValue('he said "hi"'), '"he said \\"hi\\""');
  assert.equal(formatValue(12), '12');
  assert.equal(formatValue(null), 'null');
  assert.equal(formatValue(undefined), 'undefined');
  assert.equal(formatValue({a: 1}), '{"a":1}');
  assert.equal(formatValue('x'.repeat(200)).length, 120);
});

test('the visual board opts out of the editor-only core layer', () => {
  const html = readFileSync(new URL('../app/program-board.html', import.meta.url), 'utf8');
  assert.match(html, /<body[^>]*\bdata-core="off"/);
});
