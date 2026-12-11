import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STRICT_LANGUAGES,
  STRICT_FINDING_LIMIT,
  analyzeStrictLanguage,
  formatStrictDiagnostic
} from '../app/strict-language.js';

const samples = {
  javascript: 'var total = 0;\nif (total == 1) { total = 2; }',
  python: 'def add(item, items=[]):\n    items.append(item)',
  ruby: 'begin\n  risky\nrescue Exception\n  nil\nend',
  rust: 'fn main() {\n  let value = Some(1).unwrap();\n}',
  go: 'package main\nfunc main() { panic("stop") }',
  c: 'int main(void) { char buf[8]; gets(buf); return 0; }',
  cpp: '#include <iostream>\nint main() { int* p = new int[3]; delete p; }',
  csharp: 'class C { async void Run() { } }',
  java: 'class C { boolean f(String a) { return a == "x"; } }',
  crystal: 'value.not_nil!',
  elixir: 'def f(input), do: String.to_atom(input)'
};

test('every strict language returns stable rustc-style findings', () => {
  for (const language of STRICT_LANGUAGES) {
    const result = analyzeStrictLanguage({ code: samples[language], language });
    assert.equal(result.language, language, `${language} keeps its normalized language`);
    assert.ok(result.findings.length >= 1, `${language} has at least one finding`);
    for (const finding of result.findings) {
      assert.match(finding.code, /^CF-S\d{2}$/, `${language} has a stable code`);
      assert.ok(['error', 'warning', 'note'].includes(finding.severity), `${language} has a UI severity`);
      assert.ok(Number.isInteger(finding.line) && finding.line >= 1, `${language} has a 1-based line`);
      assert.ok(Number.isInteger(finding.column) && finding.column >= 1, `${language} has a 1-based column`);
      assert.ok(finding.title.length > 0, `${language} has a title`);
      assert.ok(finding.message.length > 0, `${language} has a message`);
      assert.ok(finding.help.length > 0, `${language} has help`);
    }
    const summaryTotal = result.summary.errors + result.summary.warnings + result.summary.notes;
    assert.equal(summaryTotal, result.findings.length, `${language} summary matches the visible findings`);
  }
});

test('the adapter accepts language aliases', () => {
  const cpp = analyzeStrictLanguage({ code: samples.cpp, language: 'C++' });
  assert.equal(cpp.language, 'cpp');
  assert.ok(cpp.findings.some(item => item.code === 'CF-S30'));
  const js = analyzeStrictLanguage({ code: samples.javascript, language: 'js' });
  assert.equal(js.language, 'javascript');
  assert.ok(js.findings.some(item => item.code === 'CF-S06'));
});

test('strict output is capped and reports truncation', () => {
  const code = Array.from({ length: 20 }, (_, index) => `var value${index} = ${index};`).join('\n');
  const result = analyzeStrictLanguage({ code, language: 'javascript' });
  assert.equal(result.findings.length, STRICT_FINDING_LIMIT);
  assert.equal(result.truncated, true);
  assert.ok(result.total > result.findings.length);
});

test('formatStrictDiagnostic uses a rustc-style header, span and help', () => {
  const result = analyzeStrictLanguage({ code: samples.rust, language: 'rust' });
  const finding = result.findings.find(item => item.code === 'CF-S22');
  assert.ok(finding, 'unwrap finding exists');
  const text = formatStrictDiagnostic(finding);
  assert.match(text, /^error\[CF-S22\]:/);
  assert.match(text, / --> line 2:\d+/);
  assert.match(text, /= help:/);
});

test('unknown and empty inputs are safe', () => {
  const unknown = analyzeStrictLanguage({ code: 'something', language: 'brainfuck' });
  assert.deepEqual(unknown.findings, []);
  assert.deepEqual(unknown.summary, { errors: 0, warnings: 0, notes: 0 });
  assert.equal(unknown.truncated, false);
  const empty = analyzeStrictLanguage({ code: '', language: 'python' });
  assert.equal(empty.findings.length, 0);
  assert.equal(empty.checkedLines, 0);
});

