import test from 'node:test';
import assert from 'node:assert/strict';
import {compilerToastModel} from '../app/compiler-toast-model.js';
import {normalizeRunResult} from '../app/run-pipeline.js';
import {readOfficialFixture} from './official-fixtures.js';

test('a Rust compiler error becomes a short toast without losing its code or line', () => {
  const result = normalizeRunResult({ok: false, error: 'Compilation failed.', stderr: readOfficialFixture('rust-borrow.txt')}, {language: 'rust'});
  const toast = compilerToastModel(result, 'rust');
  assert.ok(toast);
  assert.equal(toast.code, 'E0502');
  assert.equal(toast.line, 6);
  assert.match(toast.title, /cannot borrow `values`/);
  assert.doesNotMatch(toast.title, /^error\[/);
  assert.match(toast.detail, /line 6/);
});

test('remote compiler diagnostics use the same toast path', () => {
  const result = normalizeRunResult({ok: false, error: 'Compilation failed.', phase: 'compile', language: 'cpp', diagnostics: [
    {severity: 'error', message: 'expected `;` before `}`', line: 4, column: 2}
  ]}, {language: 'cpp'});
  const toast = compilerToastModel(result, 'cpp');
  assert.ok(toast);
  assert.equal(toast.line, 4);
  assert.equal(toast.detail, 'line 4');
});

test('dotnet diagnostics from the build stdout become a located toast', () => {
  const result = normalizeRunResult({
    ok: false,
    error: 'Build failed',
    phase: 'compile',
    tool: 'dotnet',
    stderr: '<source>(2,46): error CS1525: Invalid expression term \';\''
  }, {language: 'csharp'});
  const toast = compilerToastModel(result, 'csharp');
  assert.ok(toast);
  assert.equal(toast.code, 'CS1525');
  assert.equal(toast.line, 2);
  assert.match(toast.title, /Invalid expression term/);
  assert.match(toast.detail, /line 2/);
});

test('Java <source> diagnostics use the same toast shape', () => {
  const result = normalizeRunResult({
    ok: false,
    error: '<source>:1: error: \';\' expected',
    phase: 'compile',
    tool: 'javac',
    stderr: "<source>:1: error: ';' expected\n        int x = ;\n                ^"
  }, {language: 'java'});
  const toast = compilerToastModel(result, 'java');
  assert.ok(toast);
  assert.equal(toast.line, 1);
  assert.match(toast.title, /';' expected/);
  assert.match(toast.detail, /line 1/);
});

test('Crystal In-file diagnostics become a readable toast', () => {
  const result = normalizeRunResult({
    ok: false,
    error: 'In example.cr:1:5\nError: unexpected token: EOF',
    phase: 'compile',
    tool: 'crystal',
    stderr: 'In example.cr:1:5\n\nError: unexpected token: EOF'
  }, {language: 'crystal'});
  const toast = compilerToastModel(result, 'crystal');
  assert.ok(toast);
  assert.equal(toast.line, 1);
  assert.match(toast.title, /unexpected token: EOF/);
  assert.doesNotMatch(toast.title, /^5$/);
  assert.match(toast.detail, /line 1/);
});

test('runtime failures do not raise a compiler toast', () => {
  assert.equal(compilerToastModel(normalizeRunResult({ok: false, error: 'TypeError: bad call'}, {language: 'javascript'})), null);
  assert.equal(compilerToastModel(normalizeRunResult({ok: false, error: 'thread main panicked', phase: 'run'}, {language: 'rust'}), 'rust'), null);
  assert.equal(compilerToastModel(normalizeRunResult({ok: true}, {language: 'rust'}), 'rust'), null);
});