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

test('control flow invalidates bindings it touches', () => {
  const js = liveBindings('let total = 1;\nif (ready) {\ntotal = 99;\n}\nconst next = total + 1;', 'javascript');
  assert.equal(js.get('total').known, false);
  assert.equal(js.get('next').known, false);
  const python = liveBindings('x = 0\nif x:\n  x = 2\ny = x + 1', 'python');
  assert.equal(python.get('x').known, false);
  assert.equal(python.get('y').known, false);
  const ruby = liveBindings('total = 1\nif ready\n  total = 99\nend\nnext = total + 1', 'ruby');
  assert.equal(ruby.get('total').known, false);
  assert.equal(ruby.get('next').known, false);
  const after = liveBindings('let total = 1;\nif (ready) {\ntotal = 99;\n}\ntotal = 2;\nconst next = total + 1;', 'javascript');
  assert.equal(after.get('next').value, 3);
});

test('language-specific rules fail closed instead of borrowing another language', () => {
  assert.equal(value('[1,2] == [1,2]').known, false);
  assert.deepEqual(value('0 == false'), { known: true, value: true });
  assert.deepEqual(value('0 in [10]'), { known: true, value: true });
  assert.deepEqual(value('[{a:1}].includes({a:1})'), { known: true, value: false });
  assert.equal(value('[1,2,3].sum()').known, false);
  assert.equal(value('[1,2].size').known, false);
  assert.equal(value('" hi ".trim').known, false);
  assert.equal(value('"\\u0041"').value, 'A');
  assert.deepEqual(value('Math.round(-2.5)'), { known: true, value: -2 });
  assert.equal(value('[1,2].length()').known, false);
  assert.deepEqual(value('"😀".length'), { known: true, value: 2 });
  assert.equal(value('[][0]').known, false);
  assert.equal(value('[1,2][9]').known, false);
  assert.equal(value('"abc"[9]').known, false);
  assert.deepEqual(value('round(2.5)', 'python'), { known: true, value: 2 });
  assert.deepEqual(value('[] and 5', 'python'), { known: true, value: [] });
  assert.equal(value('"\\d"', 'python').value, '\\d');
  assert.equal(value('[3,1,2].sort()', 'python').known, false);
  assert.equal(value('[1,2].first', 'python').known, false);
  assert.equal(value('[1,2][9]', 'python').known, false);
  assert.equal(value('min([])', 'python').known, false);
  assert.deepEqual(value('str(True)', 'python'), { known: true, value: 'True' });
  assert.deepEqual(value('str(None)', 'python'), { known: true, value: 'None' });
  assert.equal(value(':a == "a"', 'ruby').known, false);
  assert.equal(value('[1,2].includes(1)', 'ruby').known, false);
  assert.equal(value('"-".join(["a","b"])', 'ruby').known, false);
  assert.deepEqual(value('(-2.5).round', 'ruby'), { known: true, value: -3 });
  assert.deepEqual(value('"hello".length', 'ruby'), { known: true, value: 5 });
  assert.deepEqual(value('"hello".size', 'ruby'), { known: true, value: 5 });
  assert.deepEqual(value('"42".to_i', 'ruby'), { known: true, value: 42 });
  assert.deepEqual(value('42.even?', 'ruby'), { known: true, value: true });
  assert.deepEqual(value('42.to_s', 'ruby'), { known: true, value: '42' });
  assert.deepEqual(value('nil.to_s', 'ruby'), { known: true, value: '' });
  assert.equal(value('"\\u0041"', 'ruby').value, 'A');
});

test('callbacks receive their index and object properties stay readable', () => {
  assert.deepEqual(value('[10,20].map((x, i) => i)'), { known: true, value: [0, 1] });
  assert.deepEqual(value('[10,20].filter((x, i) => i === 0)'), { known: true, value: [10] });
  assert.deepEqual(value('({name: "Ada"}).name'), { known: true, value: 'Ada' });
  assert.equal(value('({name: "Ada"}).name.toUpperCase()').value, 'ADA');
});

test('mutations, aliases and index writes invalidate dependents', () => {
  const shift = liveBindings('const arr = [1, 2];\nconst first = arr.shift();\nconst next = arr[0];', 'javascript');
  assert.equal(shift.get('arr').known, false);
  assert.equal(shift.get('first').known, false);
  assert.equal(shift.get('next').known, false);
  const index = liveBindings('const arr = [1, 2];\narr[0] = 9;\nconst first = arr[0];', 'javascript');
  assert.equal(index.get('first').known, false);
  const alias = liveBindings('const a = [1, 2];\nconst b = a;\na.push(3);\nconst len = b.length;', 'javascript');
  assert.equal(alias.get('a').known, false);
  assert.equal(alias.get('b').known, false);
  assert.equal(alias.get('len').known, false);
  const ruby = liveBindings('s = "hi"\ns.upcase!\nt = s', 'ruby');
  assert.equal(ruby.get('s').known, false);
  assert.equal(ruby.get('t').known, false);
  const update = liveBindings('let total = 0;\ntotal++;\nconst next = total + 1;', 'javascript');
  assert.equal(update.get('total').known, false);
  assert.equal(update.get('next').known, false);
  const orAssign = liveBindings('let total = 5;\ntotal ||= 2;\nconst next = total;', 'javascript');
  assert.equal(orAssign.get('total').known, false);
  const called = liveBindings('const nums = [1, 2];\nfunction mutate(a) { a.push(3); }\nmutate(nums);\nconst len = nums.length;', 'javascript');
  assert.equal(called.get('nums').known, false);
  assert.equal(called.get('len').known, false);
  const assigned = liveBindings('const nums = [1, 2];\nObject.assign(nums, {a: 1});\nconst len = nums.length;', 'javascript');
  assert.equal(assigned.get('nums').known, false);
});

test('an unfinished multi-line chain stays unknown', () => {
  const chain = liveBindings('const prices = [12, 5, 20];\nconst total = prices\n  .filter(p => p > 5)\n  .map(p => p * 10);', 'javascript');
  assert.equal(chain.get('total').known, false);
  const partial = liveBindings('const total = [1, 2]\n  .map(n => n * 2);', 'javascript');
  assert.equal(partial.get('total').known, false);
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

test('a Ruby do block returns its last expression at any depth', () => {
  const source = 'nums = [1, 2, 3]\ndoubled = nums.map do |n|\n  n * 2\nend';
  const preview = expressionPreview(source, source.indexOf('n * 2') + 3, 'ruby');
  assert.equal(preview.available, true);
  assert.deepEqual(preview.after, [2, 4, 6]);
  assert.match(preview.label, /block result/);

  const nested = 'rows = [[1, 2], [3, 4]]\nresult = rows.map do |row|\n  row.map do |n|\n    n + 1\n  end\nend';
  // At the inner body the nearest block owns the value; the outer sample still
  // supplies `row`, so the inner result is known rather than "unknown".
  assert.deepEqual(expressionPreview(nested, nested.indexOf('n + 1') + 2, 'ruby').after, [2, 3]);
});

test('Ruby block parameters get a clearly labelled first-iteration sample', () => {
  const source = 'items = ["a", "b"]\nitems.each_with_index do |item, index|\n  item.upcase\nend';
  const bindings = visibleBindings(source.slice(0, source.indexOf('item.upcase') + 4), 'ruby', null);
  assert.equal(bindings.get('item').value, 'a');
  assert.equal(bindings.get('index').value, 0);
  assert.match(bindings.get('item').origin, /first iteration/);
});

test('a Ruby block local feeds the block return value at depth', () => {
  const source = 'numbers = [1, 2, 3]\nresult = numbers.map do |n|\n  doubled = n * 2\n  doubled + 1\nend';
  const preview = expressionPreview(source, source.indexOf('doubled + 1') + 9, 'ruby');
  assert.equal(preview.available, true);
  assert.deepEqual(preview.after, [3, 5, 7]);
  assert.match(preview.label, /block result/);
});

test('Ruby block locals are live bindings for method discovery', () => {
  const source = 'numbers = [1, 2, 3]\nnumbers.map do |n|\n  doubled = n * 2\n  doubled + 1\nend';
  const bindings = visibleBindings(source, 'ruby');
  assert.equal(bindings.get('doubled').value, 2);
  assert.match(bindings.get('doubled').origin, /first iteration/);
});

test('Ruby brace blocks return values and expose locals', () => {
  const inline = 'numbers = [1, 2, 3]\nresult = numbers.map { |n| doubled = n * 2; doubled + 1 }';
  const at = inline.indexOf('doubled + 1') + 9;
  assert.deepEqual(expressionPreview(inline, at, 'ruby').after, [3, 5, 7]);
  const bindings = visibleBindings(inline.slice(0, at), 'ruby');
  assert.equal(bindings.get('n').value, 1);
  assert.equal(bindings.get('doubled').value, 2);

  const multiline = 'numbers = [1, 2, 3]\nresult = numbers.map { |n|\n  doubled = n * 2\n  doubled + 1\n}';
  assert.deepEqual(expressionPreview(multiline, multiline.indexOf('doubled + 1') + 9, 'ruby').after, [3, 5, 7]);
});

test('Ruby reduce and inject blocks keep an initial accumulator', () => {
  const reduce = 'numbers = [1, 2, 3]\nresult = numbers.reduce(0) { |sum, n| sum + n }';
  assert.equal(expressionPreview(reduce, reduce.indexOf('sum + n') + 7, 'ruby').after, 6);
  const inject = 'numbers = [1, 2, 3]\nresult = numbers.inject(10) { |sum, n| sum + n }';
  assert.equal(expressionPreview(inject, inject.indexOf('sum + n') + 7, 'ruby').after, 16);
  const bindings = visibleBindings(inject.slice(0, inject.indexOf('sum + n') + 3), 'ruby');
  assert.equal(bindings.get('sum').value, 10);
  assert.equal(bindings.get('n').value, 1);
});
