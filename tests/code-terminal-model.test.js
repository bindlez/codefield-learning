import test from 'node:test';
import assert from 'node:assert/strict';
import {
  commandSuggestions,
  completionParts,
  contextFromWorkspace,
  inputComplete,
  literalType,
  parseTerminalLine,
  promoteTopLevelDeclarations,
  valueVisual
} from '../app/code-terminal-model.js';

test('terminal commands accept names, aliases and a leading slash', () => {
  assert.deepEqual(parseTerminalLine('help'), {kind: 'command', name: 'help', arg: '', raw: 'help'});
  assert.equal(parseTerminalLine('/clear').name, 'clear');
  assert.equal(parseTerminalLine('reload!').name, 'use');
  assert.equal(parseTerminalLine('local_variables').name, 'vars');
  assert.equal(parseTerminalLine('quit').name, 'exit');
  assert.equal(parseTerminalLine('helpfulName').kind, 'code');
  assert.equal(parseTerminalLine('x = 1').kind, 'code');
  assert.equal(parseTerminalLine('methods "hello"').arg, '"hello"');
  assert.equal(parseTerminalLine('   ').kind, 'empty');
});

test('command suggestions filter by prefix', () => {
  assert.deepEqual(commandSuggestions('cl').map(item => item.label), ['clear']);
  assert.deepEqual(commandSuggestions('').map(item => item.label), ['help', 'clear', 'reset', 'use', 'lang', 'methods', 'vars', 'history', 'time', 'exit']);
});

test('the live runner waits for complete input', () => {
  assert.equal(inputComplete('2 + 3'), true);
  assert.equal(inputComplete('2 +'), false);
  assert.equal(inputComplete('if (x) {'), false);
  assert.equal(inputComplete('if (x) { y(); }'), true);
  assert.equal(inputComplete('"hello'), false);
  assert.equal(inputComplete("'hello'"), true);
  assert.equal(inputComplete('`hello ${name}`'), true);
  assert.equal(inputComplete('[1, 2, 3].map(n => n * 2)'), true);
  assert.equal(inputComplete('def greet', 'ruby'), false);
  assert.equal(inputComplete('def greet\n  "hi"\nend', 'ruby'), true);
  assert.equal(inputComplete('for n in range(3):', 'python'), false);
  assert.equal(inputComplete('if x:\n  print(x)', 'python'), true);
  assert.equal(inputComplete('value ='), false);
  assert.equal(inputComplete(''), false);
});

test('completion finds a receiver, chain and prefix', () => {
  assert.deepEqual(completionParts('x = "hello".up', 14), {
    receiver: '"hello"',
    base: '"hello"',
    chain: [],
    prefix: 'up',
    start: 12
  });
  const chained = completionParts('items.map(Number).rev', 21);
  assert.equal(chained.receiver, 'items.map(Number)');
  assert.equal(chained.base, 'items');
  assert.deepEqual(chained.chain, ['map']);
  assert.equal(chained.prefix, 'rev');
  const split = completionParts('"hi".split.', 11);
  assert.equal(split.base, '"hi"');
  assert.deepEqual(split.chain, ['split']);
  assert.equal(completionParts('items.', 6).receiver, 'items');
  assert.equal(completionParts('hel', 3).receiver, null);
  assert.equal(completionParts('hel', 3).prefix, 'hel');
});

test('literal types are inferred without running code', () => {
  assert.equal(literalType('"hello"'), 'String');
  assert.equal(literalType('`hello`', 'ruby'), 'String');
  assert.equal(literalType('[1, 2]'), 'Array');
  assert.equal(literalType('{a: 1}'), 'Object');
  assert.equal(literalType('{a: 1}', 'ruby'), 'Hash');
  assert.equal(literalType('42'), 'Number');
  assert.equal(literalType('42', 'python'), 'Integer');
  assert.equal(literalType('4.5'), 'Float');
  assert.equal(literalType('true'), 'Boolean');
  assert.equal(literalType('variable'), '');
});

test('numeric arrays get bars and metrics', () => {
  const visual = valueVisual('[3, 1, 4]', 'javascript', 'object');
  assert.equal(visual.kind, 'array');
  assert.equal(visual.size, 3);
  assert.equal(visual.bars.length, 3);
  assert.equal(visual.metrics[0].value, 3);
  assert.equal(visual.metrics[1].value, 8);
  assert.equal(visual.bars[0].width, 75);
  assert.equal(valueVisual('[1, 2]', 'javascript', 'object').type, 'Array');
  assert.equal(valueVisual('{"a": 1}', 'javascript', 'object').type, 'Object');
});

test('objects, strings, numbers and plain text have safe shapes', () => {
  const object = valueVisual('{"name":"Ada","score":9}', 'javascript', 'object');
  assert.equal(object.kind, 'object');
  assert.equal(object.size, 2);
  assert.equal(object.entries[0].key, 'name');

  const string = valueVisual('"hello world"', 'ruby', 'String');
  assert.equal(string.kind, 'string');
  assert.equal(string.metrics.find(item => item.label === 'chars').value, 11);
  assert.equal(string.metrics.find(item => item.label === 'words').value, 2);

  const number = valueVisual('42', 'python');
  assert.equal(number.kind, 'number');
  assert.equal(number.type, 'Integer');

  const text = valueVisual('{:name=>"Ada"}', 'ruby', 'Hash');
  assert.equal(text.kind, 'text');
  assert.match(text.preview, /Ada/);

  const rubyHash = valueVisual('{"name":"Ada","score":9}', 'ruby', 'Hash');
  assert.equal(rubyHash.kind, 'object');
  assert.equal(rubyHash.type, 'Hash');
  assert.equal(rubyHash.entries[0].key, 'name');

  const pythonDict = valueVisual('{"name": "Ada", "score": 9}', 'python', 'dict');
  assert.equal(pythonDict.kind, 'object');
  assert.equal(pythonDict.type, 'dict');

  const pythonList = valueVisual('[3, 1, 4]', 'python', 'list');
  assert.equal(pythonList.kind, 'array');
  assert.equal(pythonList.type, 'list');
  assert.equal(pythonList.bars.length, 3);

  const empty = valueVisual('nil', 'ruby', 'NilClass');
  assert.equal(empty.kind, 'empty');
});

test('top-level const and let survive an eval without changing nested blocks', () => {
  assert.equal(promoteTopLevelDeclarations('const x = 1;\nlet y = 2;'), 'var x = 1;\nvar y = 2;');
  assert.equal(promoteTopLevelDeclarations('if (ok) {\n  const inside = 1;\n}'), 'if (ok) {\n  const inside = 1;\n}');
  assert.equal(promoteTopLevelDeclarations('for (let i = 0; i < 2; i++) {}'), 'for (let i = 0; i < 2; i++) {}');
  assert.equal(promoteTopLevelDeclarations('const message = "let const";'), 'var message = "let const";');
  assert.equal(promoteTopLevelDeclarations('// const comment\nconst real = 1;'), '// const comment\nvar real = 1;');
  assert.equal(promoteTopLevelDeclarations('const {a, b} = pair;'), 'var {a, b} = pair;');
  assert.equal(promoteTopLevelDeclarations('this.const = 1;'), 'this.const = 1;');
  assert.equal(promoteTopLevelDeclarations('const re = /let const/;'), 'var re = /let const/;');
  assert.equal(promoteTopLevelDeclarations('console.log(/const/.test("x"));'), 'console.log(/const/.test("x"));');
  assert.equal(promoteTopLevelDeclarations('foo(); const x = 1;'), 'foo(); var x = 1;');
  assert.equal(promoteTopLevelDeclarations('if (ok) {} const y = 2;'), 'if (ok) {} var y = 2;');
});

test('workspace context prefers the requested supported language', () => {
  const saved = JSON.stringify({language: 'ruby', code: {ruby: 'puts "hi"', javascript: '2 + 3', rust: 'fn main() {}'}});
  assert.deepEqual(contextFromWorkspace(saved, 'javascript'), {language: 'javascript', code: '2 + 3'});
  assert.deepEqual(contextFromWorkspace(saved, 'rust'), {language: 'ruby', code: 'puts "hi"'});
  assert.equal(contextFromWorkspace('{bad json', 'ruby'), null);
  assert.equal(contextFromWorkspace(JSON.stringify({code: {ruby: '  '}}), 'ruby'), null);
});
