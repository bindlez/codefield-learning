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
