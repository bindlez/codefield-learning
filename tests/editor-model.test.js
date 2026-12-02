import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDITOR_SURFACES, createEditorModel, editorPlan } from '../app/editor-model.js';
import { sourceVersion } from '../src/trace-contract.js';

test('every named surface is a layer preset, not a separate editor', () => {
  for (const name of Object.keys(EDITOR_SURFACES)) {
    const plan = editorPlan(name);
    assert.equal(plan.surface, name);
    assert.ok(plan.layers.has('language'), name + ' keeps the language layer');
  }
});

test('popout is the one lean surface and keeps the same model', () => {
  const plan = editorPlan('popout');
  assert.deepEqual([...plan.layers], ['language']);
  assert.equal(plan.minimal, true);
  assert.equal(plan.has('insights'), false);
  assert.equal(plan.has('workspace'), false);
});

test('minimal remains a compatibility layer over the same presets', () => {
  const plan = editorPlan('practice', { minimal: true });
  assert.deepEqual([...plan.layers], ['language']);
  assert.equal(plan.surface, 'practice');
});

test('unknown surfaces fall back to the default preset', () => {
  const plan = editorPlan('not-a-surface');
  assert.equal(plan.surface, 'default');
  assert.equal(plan.has('insights'), true);
});

test('the editor model tracks source, observation, steps, and stale state', () => {
  const model = createEditorModel({ surface: 'practice', language: 'javascript', source: 'function solve() {}' });
  const events = [];
  const off = model.subscribe((reason) => events.push(reason));
  assert.equal(model.has('insights'), true);
  assert.equal(model.stale, false);

  model.observe([{ name: 'x', value: '1' }], 'Example 1');
  assert.deepEqual(model.observation, { values: [{ name: 'x', value: '1' }], label: 'Example 1' });

  model.recordTrace({ version: 2, sourceVersion: sourceVersion(model.source), steps: [{ id: 's0' }, { id: 's1' }] });
  assert.equal(model.steps.length, 2);
  assert.equal(model.stale, false);
  assert.equal(model.stepForward().id, 's1');
  assert.equal(model.stepIndex, 1);

  model.setSource('function solve() { return 1; }');
  assert.equal(model.stale, true);
  assert.equal(model.isStale(model.source), true);
  assert.equal(model.isStale('function solve() {}'), false);
  assert.deepEqual(events, ['observation', 'trace', 'step', 'source']);
  off();
  model.clearTrace();
  assert.equal(model.steps.length, 0);
  assert.equal(model.stale, false);
});

test('recordTrace without a source version hashes the current source', () => {
  const model = createEditorModel({ surface: 'playground', language: 'ruby', source: 'def solve\nend' });
  model.recordTrace({ version: 2, steps: [] });
  assert.equal(model.stale, false);
  model.setSource('def solve\n  :changed\nend');
  assert.equal(model.stale, true);
});
