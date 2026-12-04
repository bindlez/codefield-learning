import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeRubyError, rubyErrorHint, rubyErrorKind, rubyPreviewHint} from '../app/ruby-error.js';

test('a Ruby NoMethodError keeps its class, message, line and user frames', () => {
  const error = normalizeRubyError({
    class: 'NoMethodError',
    message: "undefined method 'even?' for an instance of String",
    detail: "undefined method 'even?' for an instance of String",
    line: 3,
    frames: [
      {line: 3, label: '<main>', path: '(playground)'},
      {line: 2, label: 'each', path: '(playground)'},
      {line: 2, label: '<main>', path: '(playground)'}
    ]
  });
  assert.equal(error.className, 'NoMethodError');
  assert.equal(error.message, "undefined method 'even?' for an instance of String");
  assert.equal(error.line, 3);
  assert.equal(error.kind, 'no-method');
  assert.deepEqual(error.frames, [
    {line: 3, label: '<main>', path: '(playground)'},
    {line: 2, label: 'each', path: '(playground)'},
    {line: 2, label: '<main>', path: '(playground)'}
  ]);
  assert.match(error.hint, /String/);
  assert.match(error.hint, /even\?/);
});

test('a syntax error recovers its line and the caret note from Ruby output', () => {
  const error = normalizeRubyError({
    class: 'SyntaxError',
    message: 'syntax errors found',
    detail: [
      '\u001b[2m(playground):2: syntax errors found\u001b[m',
      '  1 | x = 1',
      '> 2 | y = ',
      '    |   ^ expected an expression after `=`',
      '    |     ^ unexpected end-of-input'
    ].join('\n'),
    frames: []
  });
  assert.equal(error.line, 2);
  assert.equal(error.column, 3);
  assert.equal(error.kind, 'syntax');
  assert.match(error.message, /expected an expression after `=`/);
  assert.match(error.message, /unexpected end-of-input/);
  assert.match(error.hint, /line 2/);
  assert.doesNotMatch(error.detail, /\u001b/);
});

test('a NameError identifies the missing name and line', () => {
  const error = normalizeRubyError({
    class: 'NameError',
    message: "undefined local variable or method 'missing' for main",
    line: 2,
    frames: [{line: 2, label: '<main>', path: '(playground)'}]
  });
  assert.equal(error.kind, 'name');
  assert.equal(error.line, 2);
  assert.match(error.hint, /missing/);
  assert.match(error.hint, /line 2/);
});

test('Ruby hints cover the errors learners hit most often', () => {
  assert.match(rubyErrorHint({className: 'ZeroDivisionError', message: 'divided by 0', line: 4, kind: 'zero-division'}), /divisor/);
  assert.match(rubyErrorHint({className: 'ArgumentError', message: 'wrong number of arguments (given 2, expected 0..1)', line: 1, kind: 'argument'}), /2 arguments/);
  assert.match(rubyErrorHint({className: 'TypeError', message: 'no implicit conversion of nil into String', line: 5, kind: 'type'}), /nil value/);
  assert.match(rubyErrorHint({className: 'KeyError', message: 'key not found: :b', line: 6, kind: 'key'}), /default/);
  assert.equal(rubyErrorKind('SyntaxError', 'anything'), 'syntax');
  const expectedValue = rubyErrorHint({
    className: 'SyntaxError',
    message: 'expected an expression after `=`',
    detail: 'unexpected end-of-input',
    line: 2,
    kind: 'syntax'
  });
  assert.match(expectedValue, /expected a value after an operator/);
  assert.doesNotMatch(expectedValue, /quote, bracket or block/);
  const nilTarget = rubyErrorHint({
    className: 'NoMethodError',
    message: "undefined method 'upcase' for nil:NilClass",
    line: 1,
    kind: 'no-method'
  });
  assert.match(nilTarget, /called on nil/);
  const previewName = rubyPreviewHint({
    className: 'NameError',
    message: "undefined local variable or method 'x' for main",
    line: 1,
    kind: 'name'
  });
  assert.match(previewName, /fresh preview/);
  assert.match(previewName, /Run in session/);
  assert.match(previewName, /`x`/);
});

test('a malformed Ruby payload is ignored instead of reaching the UI', () => {
  assert.equal(normalizeRubyError(null), null);
  assert.equal(normalizeRubyError({}), null);
  assert.equal(normalizeRubyError({class: 'NoMethodError', message: '   '}), null);
});

test('Ruby error text is bounded and ANSI-free', () => {
  const error = normalizeRubyError({
    class: 'RuntimeError',
    message: '\u001b[31mboom\u001b[0m ' + 'x'.repeat(5000),
    detail: '\u001b[31mboom\u001b[0m ' + 'x'.repeat(5000)
  });
  assert.equal(error.message, 'boom ' + 'x'.repeat(3995) + '…');
  assert.doesNotMatch(error.message, /\u001b/);
});
