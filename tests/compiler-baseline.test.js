import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeRunResult} from '../app/run-pipeline.js';
import {rustCompilerBaseline} from '../src/compiler-baseline.js';

const rustBorrow = readFileSync(new URL('./fixtures/official-errors/rust-borrow.txt', import.meta.url), 'utf8');

test('a rust compiler diagnostic becomes the verbatim baseline', () => {
  const result = normalizeRunResult(
    {ok: false, error: 'Compilation failed.', stderr: rustBorrow},
    {language: 'rust'}
  );
  const baseline = rustCompilerBaseline(result, 'rust');

  assert.ok(baseline);
  assert.equal(baseline.text, rustBorrow.trimEnd());
  assert.match(baseline.text, /error\[E0502\]: cannot borrow `values`/);
  assert.match(baseline.text, /help: consider creating a new binding/);
  assert.equal(baseline.tool, 'rustc');
  assert.equal(baseline.code, 'E0502');
  assert.equal(baseline.location, 'main.rs:6:5');
  assert.equal(baseline.line, 6);
  assert.equal(baseline.label, 'rustc · E0502 · main.rs:6:5');
  assert.equal(baseline.reference, 'https://doc.rust-lang.org/error_codes/E0502.html');
});

test('the mapped compiler text wins when a wrapper shifted the lines', () => {
  const result = {
    ok: false,
    language: 'rust',
    officialRaw: 'error[E0425]: cannot find value `answer` in this scope\n --> main.rs:7:5',
    officialMapped: 'error[E0425]: cannot find value `answer` in this scope\n --> main.rs:6:5',
    official: {tool: 'rustc', issues: [{severity: 'error', code: 'E0425', line: 6, column: 5}]}
  };
  const baseline = rustCompilerBaseline(result);

  assert.ok(baseline);
  assert.match(baseline.text, /main\.rs:6:5/);
  assert.doesNotMatch(baseline.text, /main\.rs:7:5/);
});

test('an earlier warning does not steal the error code or span', () => {
  const baseline = rustCompilerBaseline({
    ok: false,
    language: 'rust',
    phase: 'compile',
    stderr: 'warning: unused variable: `x`\n --> main.rs:1:9\nerror[E0596]: cannot borrow `y` as mutable\n --> main.rs:5:5'
  }, 'rust');

  assert.equal(baseline.code, 'E0596');
  assert.equal(baseline.line, 5);
  assert.equal(baseline.column, 5);
  assert.equal(baseline.label, 'rustc · E0596 · main.rs:5:5');
  assert.equal(baseline.headline, 'error[E0596]: cannot borrow `y` as mutable');
});

test('provenance follows the displayed diagnostic when a structured issue points elsewhere', () => {
  const baseline = rustCompilerBaseline({
    ok: false,
    language: 'rust',
    phase: 'compile',
    stderr: 'error[E0502]: cannot borrow `values` as mutable\n --> main.rs:6:5',
    official: {tool: 'rustc', issues: [{severity: 'error', code: 'E0502', file: 'main.rs', line: 9, column: 2}]}
  }, 'rust');

  assert.equal(baseline.line, 6);
  assert.equal(baseline.column, 5);
  assert.equal(baseline.location, 'main.rs:6:5');
  assert.equal(baseline.label, 'rustc · E0502 · main.rs:6:5');
});

test('rust runtime panics keep the guided card', () => {
  const baseline = rustCompilerBaseline({
    ok: false,
    language: 'rust',
    error: "thread 'main' panicked at src/main.rs:2:5:\nattempt to subtract with overflow"
  }, 'rust');

  assert.equal(baseline, null);
});

test('a run-phase program that prints error-like text is not called a compiler failure', () => {
  assert.equal(rustCompilerBaseline({
    ok: false,
    language: 'rust',
    phase: 'run',
    stderr: 'error: user program failed\n --> not-a-compiler.rs:1:1'
  }, 'rust'), null);
});

test('other languages and compiler messages without a diagnostic do not trigger it', () => {
  assert.equal(rustCompilerBaseline({ok: false, error: 'TypeError: bad call'}, 'javascript'), null);
  assert.equal(rustCompilerBaseline({ok: false, error: 'Compilation failed.', language: 'rust'}, 'rust'), null);
  assert.match(rustCompilerBaseline({ok: false, error: 'error: linking with `cc` failed', language: 'rust'}, 'rust')?.text || '', /linking with/);
  assert.equal(rustCompilerBaseline({ok: true, stderr: rustBorrow}, 'rust'), null);
  assert.equal(rustCompilerBaseline(null, 'rust'), null);
});
