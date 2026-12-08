import test from 'node:test';
import assert from 'node:assert/strict';
import { localExecutionProviders, runLocalProgram } from '../app/local-execution.js';

// The module caches the provider probe between calls, so these tests run in
// order: the failure-TTL test first, then the successful probe used by the
// remaining tests. node:test runs these top-level tests sequentially.

function response(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body
  };
}

function capabilities(body = { providers: [{ language: 'rust', label: 'Rust' }] }) {
  return response(body);
}

function runResult(body) {
  return response(body);
}

test('a failed capability probe is cached only briefly, then retried', async () => {
  const realNow = Date.now;
  let offset = 0;
  let calls = 0;
  Date.now = () => realNow() + offset;
  const realFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => {
      calls += 1;
      throw new Error('offline');
    };
    assert.deepEqual(await localExecutionProviders(), []);
    assert.deepEqual(await localExecutionProviders(), []);
    assert.equal(calls, 1, 'a failed probe is cached instead of retried on every run');

    offset = 11_000;
    globalThis.fetch = async () => {
      calls += 1;
      return capabilities();
    };
    const providers = await localExecutionProviders();
    assert.equal(calls, 2, 'the probe is retried after the short failure window');
    assert.equal(providers[0].language, 'rust');
  } finally {
    Date.now = realNow;
    globalThis.fetch = realFetch;
  }
});

test('a successful local run keeps output and cache metadata', async () => {
  const realFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => runResult({
      ok: true,
      provider: 'local',
      language: 'rust',
      phase: 'run',
      exitCode: 0,
      output: 'hi\n',
      stderr: '',
      diagnostics: [],
      cached: true,
      compileMs: 0,
      durationMs: 9
    });
    const result = await runLocalProgram('rust', 'fn main() { println!("hi"); }');
    assert.equal(result.ok, true);
    assert.equal(result.output, 'hi\n');
    assert.equal(result.value, 'Program finished');
    assert.equal(result.cached, true);
    assert.equal(result.compileMs, 0);
    assert.deepEqual(result.diagnostics, []);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('a compile failure reports the compiler text once and keeps diagnostics', async () => {
  const realFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => runResult({
      ok: false,
      provider: 'local',
      language: 'rust',
      phase: 'compile',
      output: '',
      stderr: 'error[E0425]: cannot find value `missing` in this scope\n --> main.rs:2:20\n',
      error: 'Compilation failed.',
      diagnostics: [{ severity: 'error', message: 'cannot find value `missing` in this scope', file: 'main.rs', line: 2, column: 20, help: '' }],
      cached: false,
      compileMs: 31
    });
    const result = await runLocalProgram('rust', 'fn main() { missing }');
    assert.equal(result.ok, false);
    assert.equal(result.stderr, 'error[E0425]: cannot find value `missing` in this scope\n --> main.rs:2:20\n');
    assert.equal(result.error, 'Compilation failed.');
    assert.doesNotMatch(result.error, /E0425/);
    assert.equal(result.phase, 'compile');
    assert.equal(result.diagnostics.length, 1);
    assert.equal(result.diagnostics[0].line, 2);
    assert.equal(result.cached, false);
    assert.equal(result.compileMs, 31);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('missing routes, server failures and unusable payloads fall back to the remote provider', async () => {
  const realFetch = globalThis.fetch;
  const fallbacks = [
    ['no route', async () => response({ error: 'Not found' }, 404)],
    ['forbidden', async () => response({ error: 'Local execution is available only on this computer.' }, 403)],
    ['method missing', async () => response({}, 405)],
    ['not implemented', async () => response({}, 501)],
    ['server error', async () => response({ error: 'boom' }, 500)],
    ['bad gateway', async () => response({ error: 'boom' }, 502)],
    ['invalid json', async () => ({ ok: true, status: 200, json: async () => { throw new Error('Unexpected token <'); } })],
    ['non-object payload', async () => response(null)],
    ['unreadable result', async () => response({ output: 'no ok flag' })],
    ['toolchain missing', async () => response({ ok: false, unavailable: true, error: 'gcc is not installed on this computer.' })],
    ['network error', async () => { throw new Error('Failed to fetch'); }]
  ];
  try {
    for (const [label, handler] of fallbacks) {
      globalThis.fetch = handler;
      const result = await runLocalProgram('rust', 'fn main() {}');
      assert.equal(result, null, `${label} should defer to the remote provider`);
    }
    globalThis.fetch = async () => { throw new Error('should not be called'); };
    assert.equal(await runLocalProgram('python', 'print(1)'), null, 'a non-local language never probes the server');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('an aborted caller gets a cancelled result instead of a remote run', async () => {
  const realFetch = globalThis.fetch;
  let runCalls = 0;
  try {
    const preAborted = new AbortController();
    preAborted.abort();
    globalThis.fetch = async () => { throw new Error('should not be called'); };
    const early = await runLocalProgram('rust', 'fn main() {}', { signal: preAborted.signal });
    assert.equal(early.error, 'Cancelled.');

    const controller = new AbortController();
    globalThis.fetch = async () => {
      runCalls += 1;
      controller.abort();
      const error = new Error('The operation was aborted.');
      error.name = 'AbortError';
      throw error;
    };
    const during = await runLocalProgram('rust', 'fn main() {}', { signal: controller.signal });
    assert.equal(during.error, 'Cancelled.');
    assert.equal(runCalls, 1);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('a normal rejection from the route surfaces its message', async () => {
  const realFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => response({ error: 'Programs are limited to 200,000 bytes.' }, 413);
    const result = await runLocalProgram('rust', 'fn main() {}');
    assert.equal(result.ok, false);
    assert.match(result.error, /200,000 bytes/);
    assert.equal(result.stderr, '');
    assert.deepEqual(result.diagnostics, []);
  } finally {
    globalThis.fetch = realFetch;
  }
});
