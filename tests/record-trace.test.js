import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRuntimeOutput } from '../app/record-trace.js';
import { buildTrace } from '../src/trace-normalize.js';

test('structured JavaScript probes become clean assignments and conditions', () => {
  const parsed = parseRuntimeOutput([
    '[step 2] {"x":"1"}',
    '[step 3] {"x":"1","Condition":"true"}',
    '[step 4] {"x":"1","Return":"1"}'
  ].join('\n'), 'javascript');
  assert.deepEqual(parsed.steps.map(step => [step.line, step.event]), [[2, 'assignment'], [3, 'condition'], [4, 'return']]);
  assert.deepEqual(parsed.steps[1], {line: 3, event: 'condition', variables: [{name: 'x', value: '1'}], result: true});
  assert.deepEqual(parsed.steps[2], {line: 4, event: 'return', variables: [{name: 'x', value: '1'}], result: 1});
  assert.equal(parsed.output, '');
});

test('scalar and Ruby probe lines stay on their own paths', () => {
  const scalar = parseRuntimeOutput('__CF_SCALAR_4_count__3\nvisible output', 'javascript');
  assert.deepEqual(scalar.steps, [{line: 4, event: 'assignment', variables: [{name: 'count', value: '3'}]}]);
  assert.equal(scalar.output, 'visible output');

  const ruby = parseRuntimeOutput('__CODEFIELD_STEP__{"line":3,"event":"line","variables":[]}', 'ruby');
  assert.deepEqual(ruby.steps, [{line: 3, event: 'line', variables: [], semantics: 'before'}]);
  assert.equal(ruby.output, '');
});

test('Ruby before-line snapshots do not claim the next assignment already happened', () => {
  const trace = buildTrace({
    language: 'ruby',
    source: 'word = "hello"',
    rawSteps: [{line: 1, event: 'line', semantics: 'before', variables: {word: 'nil'}}]
  });
  const line = trace.steps.find(step => step.event === 'line');
  assert.equal(line.changes.length, 0);
  assert.match(line.story, /^Line 1: line begins with word = nil\.$/);
});

test('malformed structured output remains visible instead of disappearing', () => {
  const parsed = parseRuntimeOutput('[step 2] {not-json}\nordinary output', 'javascript');
  assert.equal(parsed.steps.length, 0);
  assert.match(parsed.output, /not-json/);
  assert.match(parsed.output, /ordinary output/);
});
