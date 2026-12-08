import test from 'node:test';
import assert from 'node:assert/strict';
import { LEARN_PROGRESS_KEY, readLearnProgress, writeLearnProgress } from '../app/learn-progress.js';

function fakeStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    values
  };
}

test('Learn progress has one storage key and tolerates missing or corrupt data', () => {
  assert.equal(LEARN_PROGRESS_KEY, 'codefield.learn.v1');
  assert.deepEqual(readLearnProgress(fakeStorage()), {});
  assert.deepEqual(readLearnProgress(fakeStorage({ [LEARN_PROGRESS_KEY]: '{bad json' })), {});
  assert.deepEqual(readLearnProgress(fakeStorage({ [LEARN_PROGRESS_KEY]: '[]' })), {});
});

test('Learn progress round-trips through the shared storage helper', () => {
  const storage = fakeStorage();
  const progress = { completed: { 'ltl-01-loop': 'done' }, xp: 50 };
  assert.equal(writeLearnProgress(progress, storage), true);
  assert.deepEqual(JSON.parse(storage.values.get(LEARN_PROGRESS_KEY)), progress);
  assert.deepEqual(readLearnProgress(storage), progress);
});