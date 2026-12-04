import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRunGuard, DIAGNOSTIC_LIMIT, formatDiagnostics, normalizeDiagnostics, normalizeRunResult, RUN_OUTPUT_LIMIT} from '../app/run-pipeline.js';

test('run results are normalized and errors stay explicit', () => {
  const success = normalizeRunResult({ok: true, output: 'hello', value: '3', type: 'number', methods: ['toFixed', 7]});
  assert.deepEqual(success, {ok: true, output: 'hello', stderr: '', value: '3', type: 'number', methods: ['toFixed']});

  const malformed = normalizeRunResult(null);
  assert.equal(malformed.ok, false);
  assert.match(malformed.error, /did not return a result/);

  const failed = normalizeRunResult({ok: true, error: {name: 'TypeError', message: 'bad call'}});
  assert.equal(failed.ok, false);
  assert.equal(failed.error, 'TypeError: bad call');
});

test('run output is bounded before it reaches the page', () => {
  const result = normalizeRunResult({ok: true, output: 'x'.repeat(RUN_OUTPUT_LIMIT + 20)});
  assert.equal(result.output.length, RUN_OUTPUT_LIMIT + '\n… output truncated at 200,000 characters.'.length);
  assert.match(result.output, /output truncated/);

  const workerBounded = normalizeRunResult({ok: true, output: 'x'.repeat(20), outputLimited: true});
  assert.equal(workerBounded.outputLimited, true);
  assert.match(workerBounded.output, /output truncated/);
});

test('structured diagnostics survive normalization with a bound', () => {
  const kept = normalizeRunResult({ok: false, error: 'Compilation failed.', diagnostics: [
    {severity: 'error', message: 'cannot find value `missing` in this scope', file: 'main.rs', line: 2, column: 20, help: 'a local variable with a similar name exists: `message`'},
    null,
    'not a diagnostic',
    {severity: 'warning'},
    {severity: 'ERROR', message: '  trailing space  ', file: '../bad', line: 0, column: 1.5}
  ]});
  assert.equal(kept.ok, false);
  assert.equal(kept.error, 'Compilation failed.');
  assert.equal(kept.diagnostics.length, 2);
  assert.deepEqual(kept.diagnostics[0], {
    severity: 'error',
    message: 'cannot find value `missing` in this scope',
    file: 'main.rs',
    line: 2,
    column: 20,
    help: 'a local variable with a similar name exists: `message`'
  });
  assert.deepEqual(kept.diagnostics[1], {
    severity: 'error',
    message: 'trailing space',
    file: '../bad',
    line: null,
    column: null,
    help: ''
  });
});

test('diagnostics are bounded and absent when empty', () => {
  const many = Array.from({length: 21}, (_, index) => ({severity: 'error', message: 'message ' + index, line: index + 1}));
  assert.equal(normalizeDiagnostics(many).length, DIAGNOSTIC_LIMIT);
  assert.equal(normalizeDiagnostics(many)[DIAGNOSTIC_LIMIT - 1].message, 'message 19');
  assert.equal(normalizeDiagnostics([]).length, 0);
  assert.equal(normalizeDiagnostics('nope').length, 0);
  assert.equal('diagnostics' in normalizeRunResult({ok: true}), false);
  assert.equal('diagnostics' in normalizeRunResult({ok: true, diagnostics: []}), false);
  assert.equal('diagnostics' in normalizeRunResult({ok: true, diagnostics: [null, {}]}), false);
});

test('a structured Ruby exception survives normalization', () => {
  const failed = normalizeRunResult({
    ok: false,
    error: "NoMethodError: undefined method 'even?' for an instance of String",
    output: 'start\n',
    errorInfo: {
      class: 'NoMethodError',
      message: "undefined method 'even?' for an instance of String",
      detail: "undefined method 'even?' for an instance of String",
      line: 3,
      frames: [{line: 3, label: '<main>', path: '(playground)'}]
    }
  });
  assert.equal(failed.ok, false);
  assert.equal(failed.output, 'start\n');
  assert.equal(failed.rubyError.className, 'NoMethodError');
  assert.equal(failed.rubyError.line, 3);
  assert.equal(failed.rubyError.kind, 'no-method');
  assert.match(failed.rubyError.hint, /String/);
  assert.equal('rubyError' in normalizeRunResult({ok: true, errorInfo: {class: 'NoMethodError', message: 'nope'}}), false);
  assert.equal('rubyError' in normalizeRunResult({ok: false, error: 'Runtime failed.'}), false);
});

test('formatDiagnostics prints location, severity, message and help', () => {
  const block = formatDiagnostics(normalizeDiagnostics([
    {severity: 'error', message: 'cannot find value `missing`', file: 'main.rs', line: 2, column: 20, help: 'a local variable with a similar name exists: `message`'},
    {severity: 'error', message: 'expected expression', file: 'main.c'},
    {severity: 'warning', message: 'unused variable', line: 7}
  ]));
  const lines = block.split('\n');
  assert.equal(lines[0], 'main.rs:2:20  error: cannot find value `missing`');
  assert.equal(lines[1], '  help: a local variable with a similar name exists: `message`');
  assert.equal(lines[2], 'main.c  error: expected expression');
  assert.equal(lines[3], 'line 7  warning: unused variable');
  assert.equal(formatDiagnostics([]), '');
  assert.equal(formatDiagnostics(null), '');
});

test('a cached run is reported only when the runner says so', () => {
  assert.equal(normalizeRunResult({ok: true, cached: true}).cached, true);
  assert.equal('cached' in normalizeRunResult({ok: true}), false);
  assert.equal('cached' in normalizeRunResult({ok: true, cached: 'yes'}), false);
});

test('observations survive normalization with their bound flag', () => {
  const result = normalizeRunResult({ok: true, observations: [{name: 'Result', value: '2'}], observationsLimited: true});
  assert.deepEqual(result.observations, [{name: 'Result', value: '2'}]);
  assert.equal(result.observationsLimited, true);
});

test('a newer run invalidates every callback from an older run', () => {
  const guard = createRunGuard();
  const first = guard.begin();
  assert.equal(guard.is(first), true);
  assert.equal(guard.begin(), null);
  guard.cancel();
  assert.equal(guard.is(first), false);
  const second = guard.begin();
  assert.equal(guard.end(first), false);
  assert.equal(guard.is(second), true);
  assert.equal(guard.end(second), true);
  assert.equal(guard.running, false);
});

test('ending a run makes its own late result stale', () => {
  const guard = createRunGuard();
  const id = guard.begin();
  assert.equal(guard.end(id), true);
  assert.equal(guard.is(id), false);
  assert.equal(guard.end(id), false);
});

test('the JavaScript runtime stops capturing output at the run limit', async () => {
  const source=readFileSync(new URL('../app/javascript-worker.js', import.meta.url), 'utf8');
  let message;
  const sandbox={self:{onmessage:null,postMessage:value=>{message=value;}},console:{log(){}}};
  runInNewContext(source,sandbox);
  await sandbox.self.onmessage({data:{code:'for (let i = 0; i < 30000; i++) console.log("x".repeat(100));'}});
  assert.equal(message.type,'result');
  assert.equal(message.result.outputLimited,true);
  assert.ok(message.result.output.length <= RUN_OUTPUT_LIMIT);
});
