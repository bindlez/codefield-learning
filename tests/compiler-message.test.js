import test from 'node:test';
import assert from 'node:assert/strict';
import {compilerBaseline, compilerSummary, rustCompilerBaseline} from '../src/compiler-baseline.js';
import {compilerToastModel} from '../app/compiler-toast-model.js';
import {normalizeRunResult} from '../app/run-pipeline.js';
import {compilerFirstFor, setPlainCompilerMessages} from '../app/compiler-preferences.js';
import {readOfficialFixture} from './official-fixtures.js';

test('Rust keeps its exact diagnostic and error-code link', () => {
  const result = normalizeRunResult(
    {ok: false, error: 'Compilation failed.', stderr: readOfficialFixture('rust-borrow.txt')},
    {language: 'rust'}
  );
  const baseline = compilerBaseline(result, 'rust');

  assert.ok(baseline);
  assert.equal(baseline.code, 'E0502');
  assert.equal(baseline.location, 'main.rs:6:5');
  assert.match(baseline.headline, /cannot borrow `values`/);
  assert.match(baseline.help, /new binding/);
  assert.equal(baseline.reference, 'https://doc.rust-lang.org/error_codes/E0502.html');
  assert.match(compilerSummary(baseline), /main\.rs:6:5/);
  assert.match(compilerSummary(baseline), /Fix:/);
});

test('C++ gets one short human message with a location and fix', () => {
  const result = normalizeRunResult({
    ok: false,
    phase: 'compile',
    tool: 'g++',
    stderr: "main.cpp:4:2: error: expected ';' before '}'\nhelp: add a semicolon"
  }, {language: 'cpp'});
  const baseline = compilerBaseline(result, 'cpp');

  assert.ok(baseline);
  assert.equal(baseline.tool, 'g++');
  assert.equal(baseline.line, 4);
  assert.equal(baseline.column, 2);
  assert.equal(baseline.location, 'main.cpp:4:2');
  assert.match(baseline.headline, /expected ';'/);
  assert.match(baseline.help, /semicolon/);
  assert.match(compilerSummary(baseline), /main\.cpp:4:2/);
  assert.doesNotMatch(compilerSummary(baseline), /Compilation failed/);

  const toast = compilerToastModel(result, 'cpp');
  assert.ok(toast);
  assert.match(toast.title, /expected ';'/);
  assert.match(toast.detail, /line 4/);
  assert.match(toast.detail, /Fix: add a semicolon/);
});

test('C# keeps its compiler code and source location', () => {
  const result = normalizeRunResult({
    ok: false,
    error: 'Build failed',
    phase: 'compile',
    tool: 'dotnet',
    stderr: "<source>(2,46): error CS1525: Invalid expression term ';'"
  }, {language: 'csharp'});
  const baseline = compilerBaseline(result, 'csharp');

  assert.ok(baseline);
  assert.equal(baseline.code, 'CS1525');
  assert.equal(baseline.line, 2);
  assert.equal(baseline.column, 46);
  assert.equal(baseline.location, '<source>:2:46');
  assert.match(baseline.headline, /Invalid expression term/);
  assert.match(compilerSummary(baseline), /CS1525|Invalid expression/);
});

test('JavaScript runtime failures and Rust panics are not compiler messages', () => {
  assert.equal(compilerBaseline(normalizeRunResult({ok: false, error: 'TypeError: bad call'}, {language: 'javascript'}), 'javascript'), null);
  assert.equal(compilerBaseline(normalizeRunResult({ok: false, error: 'thread main panicked', phase: 'run'}, {language: 'rust'}), 'rust'), null);
  assert.equal(compilerBaseline(normalizeRunResult({ok: true, stderr: 'error: hidden'}, {language: 'cpp'}), 'cpp'), null);
  assert.equal(compilerToastModel(normalizeRunResult({
    ok: false, error: 'Compilation failed.', phase: 'compile', tool: 'g++'
  }, {language: 'cpp'}), 'cpp'), null);
});

test('the legacy Rust helper stays Rust-only', () => {
  const cpp = normalizeRunResult({
    ok: false,
    phase: 'compile',
    tool: 'g++',
    stderr: 'main.cpp:1:1: error: broken'
  }, {language: 'cpp'});
  assert.equal(rustCompilerBaseline(cpp, 'cpp'), null);
});

test('exact compiler output is opt-in outside Rust', () => {
  const previous = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value))
  };
  try {
    assert.equal(compilerFirstFor('rust'), true);
    assert.equal(compilerFirstFor('cpp'), false);
    setPlainCompilerMessages(true);
    assert.equal(compilerFirstFor('cpp'), true);
    setPlainCompilerMessages(false);
    assert.equal(compilerFirstFor('cpp'), false);
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});
