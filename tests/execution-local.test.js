import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDiagnostics, runLocal } from '../server/execution.js';

test('Rust diagnostics keep the file, line, column and help', () => {
  const diagnostics = parseDiagnostics('rust', [
    'error[E0425]: cannot find value `missing` in this scope',
    ' --> main.rs:2:20',
    '  |',
    '2 |     println!("{}", missing);',
    '  |                    ^^^^^^^ not found in this scope',
    '  |',
    'help: a local variable with a similar name exists: `message`',
    ''
  ].join('\n'));
  assert.equal(diagnostics.length, 1);
  assert.deepEqual(
    {severity: diagnostics[0].severity, file: diagnostics[0].file, line: diagnostics[0].line, column: diagnostics[0].column},
    {severity: 'error', file: 'main.rs', line: 2, column: 20}
  );
  assert.match(diagnostics[0].message, /cannot find value/);
  assert.match(diagnostics[0].help, /similar name exists/);
});

test('C, C++ and Go diagnostics are normalised to the same shape', () => {
  const c = parseDiagnostics('c', 'main.c:3:5: error: expected expression before \'}\' token\n');
  assert.deepEqual(c[0], {
    severity: 'error',
    message: "expected expression before '}' token",
    file: 'main.c',
    line: 3,
    column: 5,
    help: ''
  });
  const go = parseDiagnostics('go', './main.go:4:9: undefined: missing\n');
  assert.equal(go[0].message, 'undefined: missing');
  assert.equal(go[0].line, 4);
});

test('local execution rejects unsupported, empty and oversized requests', async () => {
  await assert.rejects(() => runLocal({language: 'python', code: 'print(1)'}), /not available/i);
  await assert.rejects(() => runLocal({language: 'rust', code: '   '}), /empty/i);
  await assert.rejects(() => runLocal({language: 'rust', code: 'x'.repeat(200_001)}), /limited/i);
});

test('local Rust executes code and reports rustc diagnostics', async () => {
  if (!process.env.CODEFIELD_TEST_COMPILERS) return;
  const success = await runLocal({
    language: 'rust',
    code: 'fn main() {\n    println!("local runner");\n}\n'
  });
  assert.equal(success.ok, true, success.error || success.stderr);
  assert.equal(success.provider, 'local');
  assert.equal(success.phase, 'run');
  assert.match(success.output, /local runner/);

  const failure = await runLocal({
    language: 'rust',
    code: 'fn main() {\n    println!("{}", missing);\n}\n'
  });
  assert.equal(failure.ok, false);
  assert.equal(failure.phase, 'compile');
  assert.match(failure.stderr, /cannot find value/);
  assert.ok(failure.diagnostics.some(item => item.line === 2));
});

test('local C++ compiles and executes with the compiler runtime available', async () => {
  if (!process.env.CODEFIELD_TEST_COMPILERS) return;
  const result = await runLocal({language:'cpp',code:'#include <iostream>\nint main() { std::cout << "cpp pipeline ready"; }'});
  assert.equal(result.ok, true, result.error || result.stderr);
  assert.match(result.output, /cpp pipeline ready/);
});
