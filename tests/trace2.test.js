import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createValueFormatter, formatSnapshot, formatValue } from '../src/trace-format.js';
import { diffValues, diffSnapshots } from '../src/trace-diff.js';
import { storyForStep } from '../src/trace-story.js';
import { buildTrace, normalizeTraceLanguage } from '../src/trace-normalize.js';
import { validateTrace, sourceVersion } from '../src/trace-contract.js';
import { createTraceView } from '../src/trace-view.js';
import { rawPracticeSteps, traceFromPracticeLogs } from '../app/practice-trace.js';

test('trace format never invokes getters and bounds containers', () => {
  let calls = 0;
  const value = { a: 1, get trap() { calls++; return 2; }, list: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] };
  const result = createValueFormatter({ maxEntries: 3 }).format(value);
  assert.equal(calls, 0);
  assert.equal(result.type, 'Object');
  assert.match(result.display, /a: 1/);
  assert.doesNotMatch(result.display, /trap/);
  assert.match(result.display, /…/);
});

test('trace format keeps stable refs and deterministic set order', () => {
  const formatter = createValueFormatter();
  const array = [1, 2];
  const first = formatter.format(array);
  const second = formatter.format(array);
  assert.equal(first.ref, second.ref);
  assert.equal(formatter.format(new Set([3, 1, 2])).display, 'Set (3) {1, 2, 3}');
  assert.equal(formatter.format(new Map([['a', 1]])).display, 'Map (1) {"a" => 1}');
});

test('trace formatSnapshot filters private bindings and preserves order', () => {
  const snapshot = formatSnapshot({ b: 2, __internal: 9, a: 'x' });
  assert.deepEqual(snapshot.vars.map(variable => variable.name), ['b', 'a']);
  assert.deepEqual(snapshot.vars[1], { name: 'a', type: 'String', display: '"x"', size: 1 });
});

test('trace formatSnapshot and arrays never invoke user getters', () => {
  let calls = 0;
  const bindings = { safe: 1 };
  Object.defineProperty(bindings, 'danger', {enumerable: true, get() { calls++; return 42; }});
  assert.deepEqual(formatSnapshot(bindings).vars.map(item => item.name), ['safe']);
  const array = [1];
  Object.defineProperty(array, 1, {enumerable: true, get() { calls++; return 42; }});
  array.length = 2;
  const formatted = formatValue(array);
  assert.equal(calls, 0);
  assert.equal(formatted.display, '[1, undefined]');
});

test('trace formatSnapshot bounds the number of variables', () => {
  const bindings = Object.fromEntries(Array.from({length: 100}, (_, index) => ['v' + index, index]));
  assert.equal(formatSnapshot(bindings, {maxVariables: 5}).vars.length, 5);
});

test('diffValues reports nested array, map, set, and object paths', () => {
  const array = diffValues({ nums: [1, 2, 3] }, { nums: [2, 2, 3] });
  assert.deepEqual(array.map(change => [change.kind, change.path]), [['set', 'nums[0]']]);

  const append = diffValues({ nums: [1, 2] }, { nums: [1, 2, 7] });
  assert.deepEqual(append.map(change => [change.kind, change.path]), [['add', 'nums[2]']]);
  assert.equal(append[0].sizeBefore, 2);
  assert.equal(append[0].sizeAfter, 3);

  const map = diffValues({ seen: new Map([['a', 1]]) }, { seen: new Map([['a', 2]]) });
  assert.deepEqual(map.map(change => change.path), ['seen["a"]']);

  const set = diffValues({ tags: new Set([1, 2]) }, { tags: new Set([1, 3]) });
  assert.deepEqual(set.map(change => [change.kind, change.path]), [['add', 'tags{3}'], ['remove', 'tags{2}']]);

  const object = diffValues({ node: { value: 1 } }, { node: { value: 2 } });
  assert.deepEqual(object.map(change => change.path), ['node.value']);
});

test('diffValues does not invoke array accessors', () => {
  let calls = 0;
  const before = [1];
  Object.defineProperty(before, 1, {enumerable: true, get() { calls++; return 9; }});
  before.length = 2;
  const changes = diffValues({values: before}, {values: [1, 2]});
  assert.equal(calls, 0);
  assert.deepEqual(changes.map(change => [change.kind, change.path]), [['add', 'values[1]']]);
});

test('diffSnapshots is the honest top-level fallback', () => {
  const before = [{ name: 'total', type: 'Integer', display: '0' }, { name: 'gone', type: 'String', display: '"x"' }];
  const after = [{ name: 'total', type: 'Integer', display: '2' }, { name: 'nums', type: 'Array', display: '[1]' }];
  const changes = diffSnapshots(before, after);
  assert.deepEqual(changes.map(change => [change.kind, change.path]), [
    ['set', 'total'],
    ['add', 'nums'],
    ['remove', 'gone']
  ]);
});

test('stories are deterministic and use canonical paths', () => {
  const base = { event: 'assignment', line: 5, stack: [{ name: 'solve', depth: 0 }] };
  assert.equal(storyForStep({ ...base, changes: diffValues({ nums: [1, 2, 3] }, { nums: [2, 2, 3] }) }), 'Line 5: nums[0] changed from 1 to 2.');
  assert.equal(storyForStep({ ...base, line: 9, changes: diffValues({ nums: [1, 2] }, { nums: [1, 2, 7] }) }), 'Line 9: added 7 at index 2 of nums; nums now has 3 items.');
  assert.equal(storyForStep({ ...base, line: 4, changes: diffValues({ tags: new Set([1, 2]) }, { tags: new Set([1, 3]) }) }), 'Line 4: added 3 to tags; removed 2 from tags.');
  assert.equal(storyForStep({ event: 'condition', line: 4, result: false, stack: [{ name: 'solve', depth: 0 }] }), 'Line 4: condition was false.');
  assert.equal(storyForStep({ event: 'call', line: 5, snapshot: { vars: [{ name: 'x', type: 'Integer', display: '4' }] }, stack: [{ name: 'solve', depth: 0 }, { name: 'helper', depth: 1 }] }), 'Line 5: called helper with x = 4; entered helper at depth 1.');
  assert.equal(storyForStep({ event: 'return', line: 2, result: { type: 'Integer', display: '8' }, stack: [{ name: 'helper', depth: 0 }] }), 'Line 2: helper returned 8 to the caller.');
  assert.equal(storyForStep({ event: 'exception', line: 2, error: { type: 'Error', message: 'boom' }, stack: [{ name: 'solve', depth: 0 }] }), 'Line 2: Error: boom.');
  assert.equal(storyForStep({ event: 'output', line: 2, outputDelta: 'start\n', stack: [{ name: 'solve', depth: 0 }] }), 'Line 2: printed "start".');
  assert.equal(storyForStep({ event: 'end' }), 'Recording ended.');
});

test('buildTrace produces a valid canonical trace from adapter observations', () => {
  const source = 'function solve(nums) {\n  let total = 0;\n  let i = 0;\n  nums[i] = nums[i] + 1;\n  return total;\n}';
  const trace = buildTrace({
    language: 'Vanilla JS',
    source,
    entryName: 'solve',
    entryVars: [{ name: 'nums', value: [1, 2, 3] }],
    rawSteps: [
      { line: 2, event: 'after', variables: { total: '0', i: '0', nums: '[1, 2, 3]' } },
      { line: 4, event: 'after', variables: { total: '0', i: '0', nums: '[2, 2, 3]' } },
      { line: 5, event: 'return', variables: { total: '0', i: '0', nums: '[2, 2, 3]' }, result: '0' }
    ],
    output: ''
  });
  assert.equal(trace.version, 2);
  assert.equal(trace.language, 'javascript');
  assert.equal(trace.status, 'complete');
  assert.equal(trace.steps[0].event, 'start');
  assert.equal(trace.steps[0].line, 1);
  assert.equal(trace.steps[0].snapshot.vars[0].display, '[1, 2, 3]');
  assert.equal(trace.steps[1].event, 'assignment');
  assert.equal(trace.steps.at(-1).event, 'end');
  assert.equal(validateTrace(trace).ok, true);
});

test('buildTrace reports an exception step without a top-level error', () => {
  const trace = buildTrace({
    language: 'javascript',
    source: 'function solve() {\n  throw new Error("bad");\n}',
    rawSteps: [{line: 2, event: 'exception', variables: []}]
  });
  assert.equal(trace.status, 'error');
  assert.ok(trace.error);
  assert.equal(trace.steps.at(-1).event, 'exception');
  assert.ok(trace.steps.every(step => step.event !== 'end'));
  validateTrace(trace);
});

test('buildTrace accepts canonical descriptors without losing their display', () => {
  const trace = buildTrace({
    language: 'javascript',
    source: 'const x = 1;',
    rawSteps: [{line: 1, event: 'line', snapshot: {vars: [{name: 'x', type: 'Integer', display: '1'}]}}]
  });
  const step = trace.steps.find(item => item.snapshot?.vars?.some(value => value.name === 'x'));
  assert.equal(step.snapshot.vars[0].display, '1');
  assert.equal(step.snapshot.vars[0].type, 'Integer');
  validateTrace(trace);
});

test('buildTrace never reads accessor entry variables', () => {
  let calls = 0;
  const entryVars = {safe: 1};
  Object.defineProperty(entryVars, 'danger', {enumerable: true, get() { calls++; return 2; }});
  const trace = buildTrace({language: 'javascript', source: '', entryVars});
  assert.equal(calls, 0);
  assert.deepEqual(trace.steps[0].snapshot.vars.map(value => value.name), ['safe']);
});

test('buildTrace removes a raw end step after an exception', () => {
  const trace = buildTrace({
    language: 'ruby',
    source: 'def solve\n  raise "bad"\nend',
    rawSteps: [
      {line: 2, event: 'exception', variables: []},
      {line: null, event: 'end', variables: []}
    ]
  });
  assert.equal(trace.status, 'error');
  assert.ok(trace.steps.every(step => step.event !== 'end'));
  validateTrace(trace);
});

test('buildTrace preserves a returned null', () => {
  const trace = buildTrace({
    language: 'python',
    source: 'def solve():\n  return None',
    rawSteps: [{line: 2, event: 'return', variables: [], result: null}]
  });
  const returned = trace.steps.find(step => step.event === 'return');
  assert.equal(returned.result.type, 'Null');
  assert.equal(returned.result.display, 'null');
  validateTrace(trace);
});

test('buildTrace keeps the value produced by an iteration', () => {
  const trace = buildTrace({
    language: 'ruby',
    source: 'numbers = [1, 2]\nnumbers.map { |number| number * 2 }',
    rawSteps: [{line: 2, event: 'iteration', variables: {number: '1'}, result: '2'}]
  });
  const iteration = trace.steps.find(step => step.event === 'iteration');
  assert.equal(iteration.result.type, 'Integer');
  assert.equal(iteration.result.display, '2');
  assert.equal(iteration.story, 'Line 2: iteration produced 2.');
  validateTrace(trace);
});

test('buildTrace keeps prior steps on error and omits the end step', () => {
  const trace = buildTrace({
    language: 'python',
    source: 'def solve():\n    raise ValueError("boom")',
    rawSteps: [{ line: 1, event: 'line', variables: {} }],
    error: 'ValueError: boom'
  });
  assert.equal(trace.status, 'error');
  assert.equal(trace.steps.at(-1).event, 'exception');
  assert.equal(trace.steps.at(-1).error.type, 'ValueError');
  assert.equal(trace.steps.at(-1).error.message, 'boom');
  assert.equal(trace.steps.some(step => step.event === 'end'), false);
  assert.equal(validateTrace(trace).ok, true);
});

test('empty input still yields a valid, honest envelope', () => {
  const trace = buildTrace({ language: 'ruby', source: '', rawSteps: [] });
  assert.deepEqual(trace.steps.map(step => step.event), ['start', 'end']);
  assert.equal(validateTrace(trace).ok, true);
});

test('language aliases resolve without a second adapter', () => {
  assert.equal(normalizeTraceLanguage('Vanilla JS'), 'javascript');
  assert.equal(normalizeTraceLanguage('python3'), 'python');
  assert.equal(normalizeTraceLanguage('Ruby'), 'ruby');
});

test('practice structured logs adapt to the canonical trace', () => {
  const logs = [
    '[step 1] {"x":"1"}',
    '[step 2] {"x":"2","Condition":"true"}',
    '[step 3] {"x":"2","Return":"2"}',
    '__CODEFIELD_CASE__2'
  ];
  const raw = rawPracticeSteps(logs);
  assert.deepEqual(raw.map(step => step.event), ['assignment', 'condition', 'return']);
  const trace = traceFromPracticeLogs(logs, 'javascript', 'function solve() {}');
  assert.equal(trace.steps.length, 5);
  assert.equal(trace.steps.at(-1).event, 'end');
  validateTrace(trace);
});

test('interpreted branch lines become condition steps with observed truth', () => {
  const source = 'x = 6\nif x.odd?\n  puts "odd"\nend';
  const taken = traceFromPracticeLogs([
    '[line 1] {"x":"6"}',
    '[line 2] {"x":"6"}',
    '[line 3] {"x":"6"}',
    '[line 4] {"x":"6"}'
  ], 'ruby', source);
  assert.equal(taken.steps.find(step => step.event === 'condition')?.result, true);

  const skipped = traceFromPracticeLogs([
    '[line 1] {"x":"6"}',
    '[line 2] {"x":"6"}',
    '[line 4] {"x":"6"}'
  ], 'ruby', source);
  assert.equal(skipped.steps.find(step => step.event === 'condition')?.result, false);
});

test('trace view selects, filters, pins, and detects stale source', () => {
  const source = 'one\ntwo\nthree';
  const trace = buildTrace({
    language: 'javascript',
    source,
    rawSteps: [
      { line: 1, event: 'after', variables: { x: '1' } },
      { line: 2, event: 'condition', variables: { x: '1' }, result: true },
      { line: 3, event: 'after', variables: { x: '2' } }
    ]
  });
  const view = createTraceView(trace);
  assert.equal(view.selectedStep().event, 'start');
  view.select(trace.steps[1].id);
  assert.equal(view.selectedStep().event, 'assignment');
  assert.equal(view.nextChange().line, 3);
  view.setFilter('calls');
  const visible = view.visibleSteps();
  assert.equal(visible[0].id, view.selectedId);
  assert.equal(visible[0].pinned, true);
  assert.equal(view.stale(source), false);
  assert.equal(view.stale('changed'), true);
  assert.deepEqual(view.sourcePeek(source).lines.map(line => line.line), [1, 2]);
});
