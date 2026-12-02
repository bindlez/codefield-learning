import test from 'node:test';
import assert from 'node:assert/strict';
import {DEMO} from '../app/demo-content.js';

function runDemoCode(code = DEMO.code) {
  const logs = [];
  const fn = new Function('console', code);
  fn({log: (...args) => logs.push(args)});
  return logs;
}

test('the Phase One demo runs for exactly 1:45', () => {
  const total = DEMO.scenes.reduce((sum, scene) => sum + scene.duration, 0);
  assert.equal(total, 105);
  assert.deepEqual(DEMO.scenes.map(scene => scene.duration), [10, 22, 32, 25, 16]);
  assert.deepEqual(DEMO.scenes.map(scene => scene.id), ['open', 'write', 'see', 'learn', 'close']);
});

test('every scene has unique identifying copy, a cue, and narration', () => {
  const ids = new Set();
  for (const scene of DEMO.scenes) {
    assert.match(scene.id, /^[a-z][a-z0-9-]*$/);
    assert.equal(ids.has(scene.id), false, `duplicate scene id: ${scene.id}`);
    ids.add(scene.id);
    assert.match(scene.number, /^\d{2}$/);
    assert.ok(scene.label.length > 0);
    assert.ok(scene.duration > 0 && Number.isInteger(scene.duration));
    assert.ok(scene.cue.length > 20);
    assert.ok(scene.narration.length > 40);
    assert.doesNotMatch(scene.cue + scene.narration, /TODO|TBD|placeholder/i);
  }
});

test('the demo program prints the three strict local peaks', () => {
  const logs = runDemoCode();
  assert.equal(logs.length, 1);
  assert.deepEqual(logs[0][0], [6, 9, 8]);
  assert.deepEqual(JSON.parse(DEMO.expectedOutput), logs[0][0]);
  assert.equal(DEMO.expectedPeaks, 3);
});

test('the lesson plateau returns an empty list under the same strict rule', () => {
  const plateau = DEMO.code.replace('[2, 6, 3, 9, 4, 8, 1]', DEMO.lesson.sample);
  const logs = runDemoCode(plateau);
  assert.deepEqual(logs[0][0], []);
  assert.match(DEMO.code, /center > left && center > right/);
  assert.doesNotMatch(DEMO.code, />=|<=/);
});

test('the lesson has one correct answer and it is the strict peak result', () => {
  const correct = DEMO.lesson.options.filter(option => option.correct);
  assert.equal(correct.length, 1);
  assert.equal(correct[0].label, '[]');
  assert.match(correct[0].note, /strict comparisons/i);
  assert.equal(DEMO.lesson.sample, '[2, 6, 6, 2]');
  assert.match(DEMO.lesson.source.text, /Comparison operators/);
  assert.match(DEMO.lesson.source.href, /Comparison_Operators/);
});

test('the closing sequence keeps the three phase points in order', () => {
  assert.deepEqual(DEMO.closing.points.map(point => point.label), ['Write', 'Run', 'See']);
  assert.ok(DEMO.closing.body.length > 50);
  assert.match(DEMO.closing.title, /Write/);
  assert.match(DEMO.closing.title, /Run/);
  assert.match(DEMO.closing.title, /See/);
});

test('the demo copy uses the observed frame count and array output', () => {
  assert.equal(DEMO.expectedFrames, 39);
  assert.match(DEMO.scenes.find(scene => scene.id === 'write').cue, /list 6, 9, and 8/);
  assert.match(DEMO.scenes.find(scene => scene.id === 'write').narration, /three readings at a time/);
});
