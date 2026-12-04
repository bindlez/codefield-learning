import test from 'node:test';
import assert from 'node:assert/strict';

import {beatWindow, planWalkthrough} from '../app/trace-walkthrough-model.js';
import {TRACE_WALKTHROUGHS, walkthroughCode, walkthroughFor} from '../app/trace-walkthrough-data.js';
import {curriculum} from '../app/curriculum.js';

const source = `const nums = [4, 8];
let total = 0;
for (let i = 0; i < nums.length; i++) {
  total = total + nums[i];
}
console.log(total);`;

test('beats are selected from real trace steps and keep the last step', () => {
  const steps = [
    {line: 1, event: 'assignment', variables: [{name: 'nums', value: '[4, 8]'}]},
    {line: 2, event: 'assignment', variables: [{name: 'total', value: '0'}]},
    {line: 3, event: 'assignment', variables: [{name: 'i', value: '0'}]},
    {line: 4, event: 'assignment', variables: [{name: 'total', value: '4'}]},
    {line: 3, event: 'assignment', variables: [{name: 'i', value: '1'}]},
    {line: 4, event: 'assignment', variables: [{name: 'total', value: '12'}]},
    {line: 3, event: 'condition', variables: [{name: 'i', value: '2'}], result: false},
    {line: 6, event: 'return', variables: [{name: 'total', value: '12'}]}
  ];
  const plan = planWalkthrough(source, steps, {notes: [{match: 'total = total', text: 'Read the old total first.'}]});
  assert.equal(plan.source, 'trace');
  assert.equal(plan.stepCount, 8);
  assert.equal(plan.beats.length, 5);
  assert.deepEqual(plan.beats.map(beat => beat.line), [1, 2, 3, 4, 6]);
  assert.equal(plan.beats.at(-1).line, 6);
  const assignment = plan.beats.find(beat => beat.line === 4);
  assert.equal(assignment.note, 'Read the old total first.');
  assert.equal(assignment.variables[0].name, 'total');
});

test('code-only beats are readable when no trace is available', () => {
  const plan = planWalkthrough(source, [], {notes: [{match: 'console.log', text: 'The print runs last.'}]});
  assert.equal(plan.source, 'code');
  assert.equal(plan.stepCount, 0);
  assert.ok(plan.beats.length >= 3);
  assert.equal(plan.beats.at(-1).note, 'The print runs last.');
  assert.equal(plan.beats.some(beat => beat.line === 5), false);
});

test('an empty source produces no invented beats', () => {
  const plan = planWalkthrough('', []);
  assert.deepEqual(plan.beats, []);
  assert.equal(plan.lines.length, 1);
});

test('beat windows stay inside the source and mark the active line', () => {
  const lines = ['a', 'b', 'c', 'd', 'e'];
  const rows = beatWindow({line: 1}, lines, 2);
  assert.deepEqual(rows.map(row => row.line), [1, 2, 3]);
  assert.equal(rows[0].active, true);
  const end = beatWindow({line: 5}, lines, 2);
  assert.deepEqual(end.map(row => row.line), [3, 4, 5]);
  assert.equal(end.at(-1).active, true);
});

test('shipped walkthroughs reference real lessons and runnable code', () => {
  assert.ok(Object.keys(TRACE_WALKTHROUGHS).length >= 3);
  for (const [id, config] of Object.entries(TRACE_WALKTHROUGHS)) {
    const lesson = curriculum.lessons.find(item => item.id === id);
    assert.ok(lesson, id);
    const code = walkthroughCode(lesson);
    assert.match(code, /console\.log/);
    const walkthrough = walkthroughFor(lesson);
    assert.equal(walkthrough.title, config.title);
    assert.equal(walkthrough.code, code);
    assert.ok(config.notes.length >= 2);
  }
  assert.equal(walkthroughFor(curriculum.lessons.find(item => item.id === 'welcome')), null);
});
