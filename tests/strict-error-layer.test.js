import test from 'node:test';
import assert from 'node:assert/strict';
import {strictErrorFindingsFor} from '../app/strict-error-layer.js';

test('Rust standard errors receive nearby strict observations', () => {
  const findings = strictErrorFindingsFor({
    code: 'fn main() {\n    let unused = 1;\n    let value = Some(1).unwrap();\n}',
    language: 'rust',
    line: 3
  });
  assert.equal(findings.length, 1);
  assert.equal(findings[0].rule, 'rust-unwrap');
  assert.equal(findings[0].severity, 'safety');
});

test('a distant strict note does not masquerade as the compiler line', () => {
  const findings = strictErrorFindingsFor({
    code: 'fn main() {\n    let _ = 1;\n}\nfn far_away() {\n    let unused = 2;\n}',
    language: 'rust',
    line: 1
  });
  assert.deepEqual(findings, []);
});

test('the big-brother layer is limited to Rust diagnostics', () => {
  const code = 'let unused = 1;\nconsole.log("hi");';
  assert.deepEqual(strictErrorFindingsFor({code, language: 'javascript', line: 1}), []);
  assert.deepEqual(strictErrorFindingsFor({code, language: '', line: 1}), []);
});
