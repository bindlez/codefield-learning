import test from 'node:test';
import assert from 'node:assert/strict';
import {methodDockStatus} from '../app/method-dock.js';

test('a normal online list has no notice', () => {
  assert.deepEqual(methodDockStatus({online: true, count: 6}), {
    kind: 'ready',
    label: '',
    message: '',
    hint: ''
  });
  assert.equal(methodDockStatus({online: true, count: null}).kind, 'ready');
});

test('an empty result explains the next useful move', () => {
  const state = methodDockStatus({online: true, count: 0});
  assert.equal(state.kind, 'empty');
  assert.match(state.label, /No methods/);
  assert.match(state.message, /No methods for this value/);
  assert.match(state.hint, /caret.*variable|variable.*string/i);
});

test('offline keeps the local catalogue usable', () => {
  const state = methodDockStatus({online: false, count: 12});
  assert.equal(state.kind, 'offline');
  assert.match(state.label, /Offline/);
  assert.match(state.message, /Built-in methods only/);
  assert.match(state.hint, /local catalogue still works/);
});

test('a fetch failure wins over the offline and empty states', () => {
  const state = methodDockStatus({online: false, count: 0, error: 'The method list could not load.'});
  assert.equal(state.kind, 'error');
  assert.match(state.label, /Methods unavailable/);
  assert.match(state.message, /could not load/);
  assert.match(state.hint, /Built-in methods still work/);
});

test('the error state accepts a caller message and falls back safely', () => {
  assert.match(methodDockStatus({error: 'Network request failed.'}).message, /Network request failed/);
  assert.match(methodDockStatus({error: '   '}).kind, /ready/);
});
