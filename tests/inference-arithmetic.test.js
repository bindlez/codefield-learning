import test from 'node:test';
import assert from 'node:assert/strict';
import { inferVariables, inferExpression } from '../src/inference.js';

const vars = (language, code) => [...inferVariables(code, code.length, language).entries()];
const typeOf = (language, code) => Object.fromEntries(vars(language, code));

test('arithmetic assignments stay in the Code Map instead of vanishing', () => {
  assert.equal(typeOf('ruby', 'n = 40 + 2').n, 'Integer');
  assert.equal(typeOf('javascript', 'let n = 40 + 2;').n, 'Number');
  assert.equal(typeOf('python', 'n = 40 * 2').n, 'Integer');
  assert.equal(typeOf('ruby', 'total = 2 + 3 * 4').total, 'Integer');
  assert.equal(typeOf('ruby', 'a = 2\nb = 3\nsum = a + b').sum, 'Integer');
});

test('division and floats keep their numeric type', () => {
  assert.equal(typeOf('python', 'rate = 0.5 * 2').rate, 'Float');
  assert.equal(typeOf('ruby', 'half = 10 / 4').half, 'Float');
  assert.equal(typeOf('ruby', 't = 10.0 / 4').t, 'Float');
});

test('string concatenation and repetition stay strings', () => {
  assert.equal(typeOf('javascript', 'const s = "ab" + "cd";').s, 'String');
  assert.equal(typeOf('javascript', 'const label = "ab" * 3;').label, 'String');
});

test('mixed or unknown operands are left unknown, never guessed', () => {
  assert.equal(typeOf('ruby', 'flag = "a" - 1').flag, undefined);
  assert.equal(typeOf('javascript', 'const name = "a" + 1;').name, undefined);
  assert.equal(typeOf('ruby', 'x = foo.bar.baz + 1').x, undefined);
  assert.equal(typeOf('javascript', 'const total = price * qty;').total, undefined);
});

test('method call chains are unaffected by the arithmetic fallback', () => {
  assert.equal(typeOf('ruby', 'word = "hello".chars').word, 'Array');
  assert.equal(typeOf('python', 'parts = "a b".split()').parts, 'Array');
  assert.equal(inferExpression('"hello".length', new Map(), 'ruby').type, 'Integer');
  assert.equal(inferExpression('145', new Map(), 'ruby').type, 'Integer');
});

test('booleans and counters are visible', () => {
  assert.equal(typeOf('javascript', 'let ok = true;').ok, 'Boolean');
  assert.equal(typeOf('ruby', 'count = 0\ncount += 1').count, 'Integer');
});
