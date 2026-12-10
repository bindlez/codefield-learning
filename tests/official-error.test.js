import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractOfficial,
  firstActionableIssue,
  mapResultWithOfficial,
  parseOfficial,
  SHARE_TEXT_LIMIT,
  shareableOfficialText
} from '../src/official-error.js';
import {normalizeRunResult} from '../app/run-pipeline.js';
import {runLocalProgram} from '../app/local-execution.js';
import {readOfficialFixture} from './official-fixtures.js';

function fixture(name) {
  return readOfficialFixture(name);
}

test('official parsers cover the priority compiler and runtime families', () => {
  const cases = [
    ['rust', 'rust-borrow.txt', {file: 'main.rs', line: 6, column: 5, code: 'E0502'}],
    ['c', 'gcc-expression.txt', {file: 'main.c', line: 3, column: 5, code: ''}],
    ['cpp', 'cpp-template.txt', {file: 'main.cpp', line: 7, column: 12, code: ''}],
    ['javascript', 'javascript-typeerror.txt', {file: 'main.js', line: 4, column: 18, code: ''}],
    ['python', 'python-traceback.txt', {file: 'main.py', line: 4, column: null, code: ''}],
    ['ruby', 'ruby-no-method.txt', {file: 'main.rb', line: 4, column: null, code: ''}],
    ['go', 'go-build.txt', {file: './main.go', line: 4, column: 9, code: ''}],
    ['java', 'java-error.txt', {file: 'Main.java', line: 3, column: null, code: ''}],
    ['csharp', 'csharp-error.txt', {file: 'Program.cs', line: 3, column: 9, code: 'CS0103'}],
    ['crystal', 'crystal-error.txt', {file: 'main.cr', line: 4, column: 5, code: ''}]
  ];
  for (const [language, name, expected] of cases) {
    const issues = parseOfficial(language, fixture(name));
    assert.ok(issues.length, language + ' should parse an issue');
    const issue = firstActionableIssue(issues);
    assert.equal(issue.file, expected.file, language + ' file');
    assert.equal(issue.line, expected.line, language + ' line');
    assert.equal(issue.column, expected.column, language + ' column');
    assert.equal(issue.code, expected.code, language + ' code');
    assert.equal(issue.severity, 'error', language + ' severity');
    assert.ok(issue.message, language + ' message');
  }
});

test('Java parses virtual <source> locations from the remote compiler', () => {
  const issues = parseOfficial('java', "<source>:2: error: ';' expected\n        int x = ;\n                ^\n");
  assert.equal(issues.length, 1);
  assert.equal(issues[0].file, '<source>');
  assert.equal(issues[0].line, 2);
  assert.match(issues[0].message, /expected/);
});

test('Crystal pairs its In file header with the following Error line', () => {
  const issues = parseOfficial('crystal', 'In example.cr:1:5\n\nError: unexpected token: EOF\n');
  assert.equal(issues.length, 1);
  assert.equal(issues[0].file, 'example.cr');
  assert.equal(issues[0].line, 1);
  assert.equal(issues[0].column, 5);
  assert.match(issues[0].message, /unexpected token: EOF/);
});

test('official raw text is verbatim apart from newline normalization', () => {
  const raw = 'error[E0425]: cannot find value `missing` in this scope\r\n --> main.rs:2:20\r\n  |\r\n2 |     missing\r\n';
  const official = extractOfficial({
    language: 'rust',
    result: {
      ok: false,
      stderr: raw,
      error: 'Compilation failed.',
      phase: 'compile',
      provider: 'local',
      tool: 'rustc',
      exitCode: 101,
      errorLimited: true
    }
  });
  assert.equal(official.officialRaw, raw.replace(/\r\n/g, '\n'));
  assert.equal(official.officialMapped, '');
  assert.equal(official.offset, 0);
  assert.equal(official.tool, 'rustc');
  assert.equal(official.phase, 'compile');
  assert.equal(official.exitCode, 101);
  assert.equal(official.truncated, true);
  assert.equal(official.issues[0].line, 2);
});

test('stderr wins over a generic error and old fields remain available', () => {
  const stderr = fixture('gcc-expression.txt');
  const result = normalizeRunResult({
    ok: false,
    error: 'Compilation failed.',
    stderr,
    phase: 'compile',
    provider: 'local',
    tool: 'gcc',
    exitCode: 1
  });
  assert.equal(result.error, 'Compilation failed.');
  assert.equal(result.stderr, stderr);
  assert.equal(result.officialRaw, stderr);
  assert.equal(result.officialMapped, '');
  assert.equal(result.official.tool, 'gcc');
  assert.equal(result.official.offset, 0);
  assert.equal(result.official.phase, 'compile');
  assert.equal(result.official.exitCode, 1);
  assert.equal(result.official.issues[0].line, 3);
  assert.equal(result.phase, 'compile');
  assert.equal(result.provider, 'local');
  assert.equal(result.tool, 'gcc');
  assert.equal(result.exitCode, 1);
});

test('wrapper mapping changes displayed text and issue coordinates, not the raw record', () => {
  const raw = fixture('rust-borrow.txt');
  const mapped = mapResultWithOfficial({ok: false, stderr: raw, error: 'Compilation failed.'}, 2, 'rust');
  assert.match(mapped.stderr, /main\.rs:4:5/);
  assert.equal(mapped.error, 'Compilation failed.');
  assert.match(mapped.officialRaw, /main\.rs:6:5/);
  assert.match(mapped.officialMapped, /main\.rs:4:5/);
  assert.equal(mapped.official.issues[0].line, 4);
  assert.equal(mapped.official.offset, 2);

  const normalized = normalizeRunResult(mapped, {language: 'rust'});
  assert.equal(normalized.official.issues[0].line, 4);
  assert.equal(normalized.official.offset, 2);
  assert.match(normalized.officialRaw, /main\.rs:6:5/);
  assert.match(normalized.officialMapped, /main\.rs:4:5/);
});

test('structured runtime details fill a missing parser line without inventing raw text', () => {
  const official = extractOfficial({
    language: 'ruby',
    result: {
      ok: false,
      error: 'NoMethodError: undefined method `even?` for "4"',
      errorInfo: {className: 'NoMethodError', message: 'undefined method `even?` for "4"', line: 3}
    }
  });
  assert.equal(official.issues[0].line, 3);
  assert.match(official.issues[0].message, /NoMethodError/);
  assert.equal(official.officialRaw, 'NoMethodError: undefined method `even?` for "4"');
  assert.equal(firstActionableIssue([{severity: 'warning', message: 'unused'}]).severity, 'warning');
});

test('sharing strips source excerpts unless Include code is on', () => {
  const rust = fixture('rust-borrow.txt');
  const redacted = shareableOfficialText(rust);
  assert.match(redacted, /E0502/);
  assert.match(redacted, /main\.rs:6:5/);
  assert.match(redacted, /help:/);
  assert.doesNotMatch(redacted, /values\.push/);
  assert.doesNotMatch(redacted, /let first/);
  assert.equal(shareableOfficialText(rust, true), rust);

  const python = fixture('python-traceback.txt');
  const pythonRedacted = shareableOfficialText(python);
  assert.match(pythonRedacted, /TypeError/);
  assert.doesNotMatch(pythonRedacted, /print\(score/);
  assert.doesNotMatch(pythonRedacted, /~+\^~/);
  assert.equal(shareableOfficialText('    3 | return 1;\n      | ^~~~\n'), '');

  const javaRedacted = shareableOfficialText(fixture('java-error.txt'));
  assert.match(javaRedacted, /cannot find symbol/);
  assert.doesNotMatch(javaRedacted, /System\.out/);
  assert.match(javaRedacted, /symbol:/);

  const ruby34 = 'main.rb:4:in `<main>\' : undefined method \'missing\' (NoMethodError)\n> 4 | puts missing\n    |      ^^^^^^^\n';
  assert.match(shareableOfficialText(ruby34), /NoMethodError/);
  assert.doesNotMatch(shareableOfficialText(ruby34), /puts missing/);
  const csharpSource = "Program.cs(3,9): error CS0103: The name 'missing' does not exist\n        Console.WriteLine(missing);\n                  ^\n";
  assert.match(shareableOfficialText(csharpSource), /CS0103/);
  assert.doesNotMatch(shareableOfficialText(csharpSource), /Console\.WriteLine/);

  const long = 'error: ' + 'x'.repeat(SHARE_TEXT_LIMIT + 100);
  const capped = shareableOfficialText(long);
  assert.ok(capped.startsWith('error: '));
  assert.match(capped, /official text truncated/);
  assert.equal(capped.length, SHARE_TEXT_LIMIT);
  assert.equal(shareableOfficialText(long, true).length, SHARE_TEXT_LIMIT);
});

test('a structured error object produces issues without inventing official text', () => {
  const result = normalizeRunResult({ok: false, error: {name: 'TypeError', message: 'bad call'}});
  assert.equal(result.error, 'TypeError: bad call');
  assert.equal(result.officialRaw, '');
  assert.equal(result.officialMapped, '');
  assert.equal(result.official.issues.length, 1);
  assert.equal(result.official.issues[0].message, 'TypeError: bad call');
});

test('a local failure keeps its compiler text and provenance', async () => {
  const originalFetch = globalThis.fetch;
  const raw = 'main.rs:2:20: error: cannot find value `missing`\n';
  globalThis.fetch = async url => {
    if (String(url).includes('/capabilities')) {
      return new Response(JSON.stringify({providers: [{language: 'rust'}]}), {status: 200, headers: {'Content-Type': 'application/json'}});
    }
    return new Response(JSON.stringify({
      ok: false,
      output: '',
      stderr: raw,
      error: 'Compilation failed.',
      diagnostics: [{severity: 'error', message: 'cannot find value `missing`', file: 'main.rs', line: 2, column: 20}],
      phase: 'compile',
      tool: 'rustc',
      exitCode: 1
    }), {status: 200, headers: {'Content-Type': 'application/json'}});
  };
  try {
    const result = await runLocalProgram('rust', 'fn main() {}');
    assert.equal(result.stderr, raw);
    assert.equal(result.error, 'Compilation failed.');
    assert.equal(result.phase, 'compile');
    assert.equal(result.tool, 'rustc');
    assert.equal(result.exitCode, 1);
    assert.equal(result.language, 'rust');
    assert.equal(result.provider, 'local');
    const normalized = normalizeRunResult(result, {language: 'rust'});
    assert.equal(normalized.officialRaw, raw);
    assert.equal(normalized.officialMapped, '');
    assert.equal(normalized.official.offset, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
