import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnostic} from '../app/compact-error.js';

test('a Ruby hint becomes the compact help line', () => {
  const data = diagnostic({
    ok: false,
    rubyError: {
      className: 'NameError',
      message: "undefined local variable or method 'x' for main",
      line: 1,
      hint: 'Define x before this line.'
    }
  }, 'ruby', 'x');
  assert.equal(data.code, 'NameError');
  assert.equal(data.line, 1);
  assert.equal(data.help, 'Define x before this line.');
});
