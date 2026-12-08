import test from 'node:test';
import assert from 'node:assert/strict';
import {debugReport, frictionFor} from '../app/debug-ladder.js';

test('an unknown name becomes a located report with a spelling suggestion', () => {
  const report = debugReport({error:"NameError: name 'tota' is not defined", code:'tota = 1\nprint(total)', language:'python'});
  assert.equal(report.code, 'CF010');
  assert.equal(report.tag, 'UNKNOWN NAME');
  assert.match(report.help.join(' '), /did you mean `total`\?/);
  assert.match(report.ask, /which name/i);
  assert.ok(report.hint.length > 20);
});

test('an unbalanced bracket is named with the line that opened it', () => {
  const report = debugReport({error:'SyntaxError: unexpected end of input', code:'def foo(\n  x = 1\nend', language:'ruby'});
  assert.equal(report.code, 'CF001');
  assert.match(report.title, /line 1/);
  assert.match(report.help.join(' '), /`\(` opened on line 1 is never closed/);
  assert.equal(report.frame.rows.some(row => row.caret), true);
});

test('a wrong example is a warning, not a compiler error', () => {
  const report = debugReport({error:'', expected:[1,2], actual:[1,3], code:'def pair\n  [1, 3]\nend'});
  assert.equal(report.tone, 'warn');
  assert.equal(report.code, 'CF040');
  assert.match(report.help.join(' '), /expected \[1,2\], returned \[1,3\]/);
  assert.match(report.ask, /first failing example/i);
});

test('runaway recursion is called runaway work', () => {
  const report = debugReport({error:'RangeError: Maximum call stack size exceeded', code:'function down(n){ return down(n + 1); }'});
  assert.equal(report.code, 'CF050');
  assert.match(report.help.join(' '), /base case/);
});

test('a type failure points at the receiver, not the spelling', () => {
  const report = debugReport({error:"TypeError: Cannot read properties of undefined (reading 'length')", code:'const rows = [];\nconsole.log(rows.length)', language:'javascript'});
  assert.equal(report.code, 'CF020');
  assert.match(report.note, /type error/i);
});

test('a JavaScript runtime error uses its structured frame and class', () => {
  const report = debugReport({
    error: 'TypeError: Cannot read properties of null (reading length)',
    code: 'const rows = null;\nconsole.log(rows.length);',
    language: 'javascript',
    errorInfo: {className: 'TypeError', message: 'Cannot read properties of null', line: 2, column: 13}
  });
  assert.equal(report.code, 'CF020');
  assert.equal(report.errorClass, 'TypeError');
  assert.equal(report.languageLabel, 'JavaScript');
  assert.equal(report.line, 2);
  assert.equal(report.column, 13);
  assert.equal(report.frame.rows.some(row => row.caret), true);
});

test('a Go compiler error keeps the file, line and missing name', () => {
  const report = debugReport({
    error: './main.go:3:2: undefined: tota',
    code: 'package main\nfunc main() {\n\ttota := 1\n\tprintln(tota)\n}',
    language: 'go',
    phase: 'compile'
  });
  assert.equal(report.code, 'CF010');
  assert.match(report.title, /tota/);
  assert.equal(report.line, 3);
  assert.equal(report.file, './main.go');
});

test('a compiler diagnostic that names the missing identifier wins over an earlier warning', () => {
  const report = debugReport({
    error: '.\\main.go:6:2: declared and not used: total\n.\\main.go:7:14: undefined: tota',
    code: 'package main\nfunc main() {\n\ttotal := 1\n\tprintln(tota)\n}',
    language: 'go',
    phase: 'compile',
    diagnostics: [
      {severity: 'error', message: 'declared and not used: total', file: 'main.go', line: 3, column: 2},
      {severity: 'error', message: 'undefined: tota', file: 'main.go', line: 4, column: 14}
    ]
  });
  assert.equal(report.code, 'CF010');
  assert.equal(report.line, 4);
  assert.equal(report.column, 14);
  assert.match(report.help.join(' '), /did you mean `total`/);
});

test('a C# compiler diagnostic supplies the frame and help', () => {
  const report = debugReport({
    error: 'Compilation failed.',
    code: 'class Program {\n  static void Main() {\n    Console.WriteLine(missing);\n  }\n}',
    language: 'csharp',
    phase: 'compile',
    diagnostics: [{severity: 'error', message: "The name 'missing' does not exist in the current context", file: 'Program.cs', line: 3, column: 23, help: 'Declare missing before this line.'}]
  });
  assert.equal(report.errorClass, '');
  assert.equal(report.file, 'Program.cs');
  assert.equal(report.line, 3);
  assert.equal(report.column, 23);
  assert.match(report.help.join(' '), /Declare missing/);
});

test('Java and Go runtime errors are classified, not left generic', () => {
  const java = debugReport({
    error: 'Exception in thread "main" java.lang.NullPointerException: Cannot invoke "String.length()" because "name" is null\n\tat Main.main(Main.java:4)',
    code: 'public class Main {\n  public static void main(String[] a) {\n    String name = null;\n    name.length();\n  }\n}',
    language: 'java'
  });
  assert.equal(java.errorClass, 'NullPointerException');
  assert.equal(java.code, 'CF020');
  assert.equal(java.line, 4);
  const go = debugReport({
    error: 'panic: runtime error: index out of range [3] with length 3',
    code: 'package main\nfunc main() {\n\titems := []int{1, 2, 3}\n\tprintln(items[3])\n}',
    language: 'go'
  });
  assert.equal(go.errorClass, 'panic');
  assert.equal(go.code, 'CF011');
});

test('C and C++ failures get the same located diagnostic treatment', () => {
  const c = debugReport({
    error: "main.c:3:5: error: 'total' undeclared (first use in this function)",
    code: 'int main(void) {\n  int x = 1;\n  return total;\n}',
    language: 'c',
    phase: 'compile'
  });
  assert.equal(c.code, 'CF010');
  assert.equal(c.file, 'main.c');
  assert.equal(c.line, 3);
  assert.match(c.title, /total/);
  const cpp = debugReport({
    error: "terminate called after throwing an instance of 'std::out_of_range'\n  what():  vector::_M_range_check",
    code: '#include <vector>\nint main() {\n  std::vector<int> v;\n  return v.at(2);\n}',
    language: 'cpp'
  });
  assert.equal(cpp.code, 'CF020');
  assert.match(cpp.note, /type error/i);
});

test('a Rust type mismatch is a build error, not a syntax error', () => {
  const report = debugReport({
    error: 'error[E0308]: mismatched types\n --> main.rs:3:18\n  |\n3 |     let n: i32 = "three";\n  |                  ^^^^^^^ expected `i32`, found `&str`',
    code: 'fn main() {\n    let n: i32 = "three";\n    println!("{n}");\n}',
    language: 'rust',
    phase: 'compile'
  });
  assert.equal(report.code, 'E0308');
  assert.equal(report.line, 3);
  assert.equal(report.column, 18);
});

test('clean code produces no friction', () => {
  assert.deepEqual(frictionFor({code:'const x = 1;\nconsole.log(x);', language:'javascript'}), []);
  assert.deepEqual(frictionFor({}), []);
});

test('an unused name is reported once, on its declaration line', () => {
  const issues = frictionFor({code:'let unused = 1;\nconsole.log("hi");', language:'javascript'});
  assert.equal(issues.length, 1);
  assert.equal(issues[0].line, 1);
  assert.match(issues[0].message, /never used/);
});

test('an assignment in a condition is flagged before it runs', () => {
  const issues = frictionFor({code:'if (ready = true) {\n  go();\n}', language:'javascript'});
  assert.ok(issues.some(issue => issue.kind === 'assign'));
});

test('an empty handler is flagged as swallowed evidence', () => {
  const issues = frictionFor({code:'try {\n  go();\n} catch (error) {}\n', language:'javascript'});
  assert.ok(issues.some(issue => issue.kind === 'swallow'));
});
