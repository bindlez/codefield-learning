import test from 'node:test';
import assert from 'node:assert/strict';
import {rustProgram} from '../app/rust-snippet.js';
import {mapResultWithOfficial} from '../src/official-error.js';
import {nudgeEligible} from '../app/brain-model.js';

test('a wrapped Rust snippet carries the generated-main offset', () => {
  const snippet = rustProgram('let values = vec![1];\nvalues.push(2);');
  assert.equal(snippet.wrapped, true);
  assert.equal(snippet.lineOffset, 1);
  assert.match(snippet.code, /^fn main\(\) \{\n/);

  const complete = rustProgram('fn main() {\n    println!("ok");\n}');
  assert.equal(complete.wrapped, false);
  assert.equal(complete.lineOffset, 0);
});

test('wrapped rustc coordinates and echoed gutters map back to editor lines', () => {
  const raw = {
    ok: false,
    phase: 'compile',
    stderr: [
      'error[E0502]: cannot borrow `values` as mutable',
      ' --> main.rs:4:5',
      '  |',
      '4 |     values.push(2);',
      '  |     ^^^^^^^^^^^^^^',
      'help: consider a new binding'
    ].join('\n'),
    diagnostics: [{line: 4, column: 5, severity: 'error', message: 'cannot borrow `values` as mutable'}]
  };
  const mapped = mapResultWithOfficial(raw, 1, 'rust');

  assert.match(mapped.stderr, /--> main\.rs:3:5/);
  assert.match(mapped.stderr, /\n3 \|     values\.push\(2\);/);
  assert.doesNotMatch(mapped.stderr, /main\.rs:4:5/);
  assert.equal(mapped.diagnostics[0].line, 3);
  assert.equal(mapped.official.issues[0].line, 3);
});

test('a compiler failure is not eligible for a timed Brain nudge', () => {
  assert.equal(nudgeEligible({kind: 'error', compilerFailure: true}), false);
  assert.equal(nudgeEligible({kind: 'mismatch', compilerFailure: true}), false);
  assert.equal(nudgeEligible({kind: 'start'}), false);
  assert.equal(nudgeEligible({kind: 'error'}), true);
  assert.equal(nudgeEligible({kind: 'mismatch'}), true);
});
