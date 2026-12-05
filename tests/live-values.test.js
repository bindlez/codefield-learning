import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateExpression,liveBindings} from '../src/live-values.js';
import {expressionPreview,visibleBindings} from '../src/method-preview.js';

const value = (text, language = 'javascript', bindings = {}) => evaluateExpression(text, bindings, language);
const binding = (source, language, name) => liveBindings(source, language).get(name);

test('live arithmetic resolves bindings in order', () => {
  const bindings = liveBindings('const price = 12;\nconst qty = 3;\nconst total = price * qty;', 'javascript');
  assert.deepEqual(bindings.get('price'), { known: true, value: 12, origin: 'Assigned' });
  assert.deepEqual(bindings.get('qty'), { known: true, value: 3, origin: 'Assigned' });
  assert.deepEqual(bindings.get('total'), { known: true, value: 36, origin: 'Typing preview' });
});

test('live values cover strings and chained pure methods', () => {
  assert.deepEqual(value('name.toUpperCase()', 'javascript', { name: 'ada' }), { known: true, value: 'ADA' });
  assert.deepEqual(value('" a b ".trim().split(" ")'), { known: true, value: ['a', 'b'] });
  assert.deepEqual(value('"abc".toUpperCase()'), { known: true, value: 'ABC' });
  assert.deepEqual(value('"-".join(["a", "b"])', 'python'), { known: true, value: 'a-b' });
  assert.deepEqual(value('"hello".chars', 'ruby'), { known: true, value: ['h', 'e', 'l', 'l', 'o'] });
});

test('live arrays map, filter and reduce without executing callbacks', () => {
  const source = 'const prices = [12, 5, 20];\nconst budget = 30;\nconst affordable = prices.filter(p => p <= budget);\nconst doubled = prices.map(p => p * 2);\nconst total = prices.reduce((sum, p) => sum + p, 0);';
  const bindings = liveBindings(source, 'javascript');
  assert.deepEqual(bindings.get('affordable').value, [12, 5, 20]);
  assert.deepEqual(bindings.get('doubled').value, [24, 10, 40]);
  assert.equal(bindings.get('total').value, 37);
});

test('python and ruby callbacks and helpers resolve', () => {
  const python = liveBindings('nums = [1, 2, 3]\ntotal = sum(nums)\nbig = total * 2\nnames = ["a", "b"]\njoined = "-".join(names)', 'python');
  assert.equal(python.get('total').value, 6);
  assert.equal(python.get('big').value, 12);
  assert.equal(python.get('joined').value, 'a-b');
  const ruby = liveBindings('nums = [1, 2, 3]\nbig = nums.select { |n| n > 1 }\nup = "hi".upcase', 'ruby');
  assert.deepEqual(ruby.get('big').value, [2, 3]);
  assert.equal(ruby.get('up').value, 'HI');
});

test('unknown values stay unknown instead of guessing', () => {
  const bindings = liveBindings('const a = 1;\nconst b = readInput();\nconst c = a + b;', 'javascript');
  assert.equal(bindings.get('b').known, false);
  assert.equal(bindings.get('c').known, false);
  assert.equal(value('user.age > 18').known, false);
  assert.equal(value('1 / 0').known, false);
  assert.equal(value('"#{danger()}"', 'ruby').known, false);
  assert.equal(value('`a ${b}`', 'javascript').known, false);
});

test('mutating calls invalidate a previously known binding', () => {
  const bindings = liveBindings('const nums = [1, 2];\nnums.push(3);\nconst total = nums.length;', 'javascript');
  assert.equal(bindings.get('nums').known, false);
  assert.equal(bindings.get('total').known, false);
});

test('control flow bodies are not applied as unconditional values', () => {
  const bindings = liveBindings('let total = 1;\nif (ready) {\ntotal = 99;\n}\nconst next = total + 1;', 'javascript');
  assert.equal(bindings.get('total').value, 1);
  assert.equal(bindings.get('next').value, 2);
});

test('expression preview updates a computed line and keeps chain previews', () => {
  const source = 'const prices = [12, 5, 20];\nconst budget = 30;\nconst affordable = prices.filter(p => p <= budget);';
  const preview = expressionPreview(source, source.length, 'javascript');
  assert.equal(preview.available, true);
  assert.deepEqual(preview.after, [12, 5, 20]);
  assert.match(preview.label, /Typing preview/);
  const chain = 'word = "hello"\nword.chars';
  assert.deepEqual(expressionPreview(chain, chain.length, 'ruby').after, ['h', 'e', 'l', 'l', 'o']);
  assert.equal(expressionPreview('word = "hello"\nword.chars(1)', 27, 'ruby'), null);
  assert.deepEqual(expressionPreview('1 + 2', 5, 'javascript').after, 3);
});

test('visible bindings keep runtime observations authoritative', () => {
  const bindings = visibleBindings('const total = 1 + 1;', 'javascript', { label: 'Last observed', values: { total: 8 } });
  assert.deepEqual(bindings.get('total'), { known: true, value: 8, origin: 'Last observed' });
});

test('c char arrays still read their literal value', () => {
  assert.equal(visibleBindings('char word[] = "é";', 'c').get('word').value, 'é');
});

test('live evaluation stays bounded on large input', () => {
  const huge = '1 + '.repeat(3000) + '1';
  assert.equal(value(huge).known, false);
  const longArray = `[${Array.from({ length: 300 }, (_, i) => i).join(',')}]`;
  assert.equal(value(longArray).known, false);
});
