import test from 'node:test';
import assert from 'node:assert/strict';
import {createExecutionAdapter, backendInfo, DEFAULT_LIMITS} from '../app/execution.js';

const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return {promise, resolve, reject};
}

test('backend capabilities distinguish local and remote execution and limits', () => {
  assert.deepEqual(backendInfo('javascript'), {
    language: 'javascript',
    execution: 'local',
    destination: 'Browser worker',
    timeoutMs: DEFAULT_LIMITS.timeoutMs,
    maxOutputChars: DEFAULT_LIMITS.maxOutputChars
  });
  assert.equal(backendInfo('rust').execution, 'remote');
  assert.equal(backendInfo('rust').destination, 'Rust Playground');
  assert.equal(backendInfo('cpp').execution, 'remote');
  assert.equal(backendInfo('cpp').destination, 'Compiler Explorer');
  assert.equal(backendInfo('unknown'), null);
  assert.equal(backendInfo('ruby', {timeoutMs: 25, maxOutputChars: 20}).timeoutMs, 25);
  assert.throws(() => createExecutionAdapter({language: 'unknown', execute() {}}), /Unsupported language/);
  assert.throws(() => createExecutionAdapter({language: 'javascript'}), /needs an execute/);
  assert.throws(() => createExecutionAdapter({language: 'javascript', execute() {}, timeoutMs: 0}), /positive/);
});

test('successful local execution returns a normalized result and request', async () => {
  let seen;
  const adapter = createExecutionAdapter({
    language: 'javascript',
    execute: async (request, {signal}) => {
      seen = {request, signal};
      return {ok: true, output: '4', error: ''};
    }
  });
  assert.equal(adapter.info.execution, 'local');
  const result = await adapter.run({code: 'return 2 + 2;', source: 'editor'});
  assert.equal(result.status, 'success');
  assert.equal(result.ok, true);
  assert.equal(result.output, '4');
  assert.equal(result.error, '');
  assert.equal(result.execution, 'local');
  assert.equal(result.destination, 'Browser worker');
  assert.equal(result.requestId, 1);
  assert.equal(result.language, 'javascript');
  assert.equal(result.truncated, false);
  assert.equal(typeof result.durationMs, 'number');
  assert.deepEqual(seen.request, {language: 'javascript', code: 'return 2 + 2;', requestId: 1, source: 'editor'});
  assert.ok(seen.signal instanceof AbortSignal);
});

test('compile failures and runtime failures stay distinct on remote backends', async () => {
  const compile = createExecutionAdapter({
    language: 'rust',
    execute: async () => ({ok: false, stage: 'compile', error: 'error[E0308]: mismatched types'})
  });
  const compiled = await compile.run({code: 'fn main() {}'});
  assert.equal(compiled.status, 'compile-error');
  assert.equal(compiled.ok, false);
  assert.equal(compiled.stage, 'compile');
  assert.equal(compiled.execution, 'remote');
  assert.equal(compiled.destination, 'Rust Playground');
  assert.match(compiled.error, /E0308/);

  const runtime = createExecutionAdapter({
    language: 'cpp',
    execute: async () => ({ok: false, stage: 'run', output: 'partial', error: 'exit code 1'})
  });
  const failed = await runtime.run({code: 'int main() { return 1; }'});
  assert.equal(failed.status, 'runtime-error');
  assert.equal(failed.ok, false);
  assert.equal(failed.output, 'partial');
  assert.equal(failed.error, 'exit code 1');
  assert.equal(failed.destination, 'Compiler Explorer');

  const thrown = createExecutionAdapter({
    language: 'cpp',
    execute: async () => { throw new Error('service unreachable'); }
  });
  const broken = await thrown.run({code: 'x'});
  assert.equal(broken.status, 'runtime-error');
  assert.equal(broken.ok, false);
  assert.equal(broken.error, 'service unreachable');
});

test('timeout aborts backend work and ignores late responses', async () => {
  const pending = deferred();
  let backendSignal;
  const adapter = createExecutionAdapter({
    language: 'ruby',
    timeoutMs: 20,
    execute: (request, {signal}) => {
      backendSignal = signal;
      return pending.promise;
    }
  });
  const result = await adapter.run({code: 'sleep'});
  assert.equal(result.status, 'timeout');
  assert.equal(result.ok, false);
  assert.match(result.error, /timed out after 20 ms/);
  assert.equal(backendSignal.aborted, true);
  pending.resolve({ok: true, output: 'too late'});
  await tick();
  assert.equal(result.status, 'timeout');
  assert.equal(result.output, '');
});

test('cancellation honors an external signal and adapter.cancel()', async () => {
  const pending = deferred();
  let backendSignal;
  const adapter = createExecutionAdapter({
    language: 'python',
    execute: (request, {signal}) => {
      backendSignal = signal;
      return pending.promise;
    }
  });
  const controller = new AbortController();
  const running = adapter.run({code: 'while True: pass'}, {signal: controller.signal});
  await tick();
  controller.abort();
  const cancelled = await running;
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(cancelled.ok, false);
  assert.equal(cancelled.error, 'Execution cancelled.');
  assert.equal(backendSignal.aborted, true);

  let calls = 0;
  const idle = createExecutionAdapter({
    language: 'javascript',
    execute: async () => { calls++; return {ok: true, output: 'ran'}; }
  });
  const already = new AbortController();
  already.abort();
  const stopped = await idle.run({code: 'x'}, {signal: already.signal});
  assert.equal(stopped.status, 'cancelled');
  assert.equal(calls, 0);

  const second = deferred();
  const cancelling = createExecutionAdapter({
    language: 'javascript',
    execute: () => second.promise
  });
  const task = cancelling.run({code: 'y'});
  await tick();
  assert.equal(cancelling.cancel(), true);
  assert.equal((await task).status, 'cancelled');
  assert.equal(cancelling.cancel(), false);
});

test('stale responses never win when a newer request supersedes an earlier one', async () => {
  const first = deferred();
  const second = deferred();
  const calls = [];
  const adapter = createExecutionAdapter({
    language: 'rust',
    execute: (request, {signal}) => {
      calls.push({code: request.code, requestId: request.requestId, signal});
      return calls.length === 1 ? first.promise : calls.length === 2 ? second.promise : Promise.resolve({ok: true, output: 'third'});
    }
  });
  const one = adapter.run({code: 'one'});
  await tick();
  const two = adapter.run({code: 'two'});
  await tick();
  assert.equal(calls[0].requestId, 1);
  assert.equal(calls[0].signal.aborted, true);
  assert.equal(calls[1].requestId, 2);
  second.resolve({ok: true, output: 'two'});
  const resultTwo = await two;
  assert.equal(resultTwo.status, 'success');
  assert.equal(resultTwo.output, 'two');
  assert.equal(resultTwo.requestId, 2);
  first.resolve({ok: true, output: 'late one'});
  const resultOne = await one;
  assert.equal(resultOne.status, 'stale');
  assert.equal(resultOne.ok, false);
  assert.equal(resultOne.output, '');
  assert.equal(resultOne.error, 'Superseded by a newer request.');
  assert.equal(resultOne.requestId, 1);
  await tick();
  assert.equal(resultOne.status, 'stale');
  const resultThree = await adapter.run({code: 'three'});
  assert.equal(resultThree.status, 'success');
  assert.equal(resultThree.output, 'third');
  assert.equal(resultThree.requestId, 3);
});

test('output limits truncate text and flag the result', async () => {
  const adapter = createExecutionAdapter({
    language: 'javascript',
    timeoutMs: 500,
    maxOutputChars: 6,
    execute: async request => request.code === 'long'
      ? {ok: true, output: '0123456789', error: ''}
      : request.code === 'error'
        ? {ok: false, stage: 'run', output: '1234567', error: 'abcdefghi'}
        : {ok: false, stage: 'run', output: 'ok', error: 'bad'}
  });
  const long = await adapter.run({code: 'long'});
  assert.equal(long.output, '012345');
  assert.equal(long.truncated, true);
  assert.equal(long.status, 'success');
  const both = await adapter.run({code: 'error'});
  assert.equal(both.output, '123456');
  assert.equal(both.error, 'abcdef');
  assert.equal(both.truncated, true);
  const short = await adapter.run({code: 'short'});
  assert.equal(short.output, 'ok');
  assert.equal(short.error, 'bad');
  assert.equal(short.truncated, false);
});
