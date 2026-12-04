import test from 'node:test';
import assert from 'node:assert/strict';

import {sharedCompletion, memberMethods, instanceMembers, methodInsert} from '../app/shared-completion.js';
import {methodInfo} from '../app/method-info.js';

const complete = (language, source, receiver, prefix = '') =>
  sharedCompletion(language, source, source.length, {receiver, chain: [], prefix}, {});

const find = (items, label) => items.find(item => item.label === label);

test('representative receivers complete with language-correct insertion', () => {
  const cases = [
    ['javascript', 'const word = "hello";\nword.toU', 'word', 'toU', 'toUpperCase', 'toUpperCase()'],
    ['python', 'word = "hello"\nword.upp', 'word', 'upp', 'upper', 'upper()'],
    ['ruby', 'word = "hello"\nword.upc', 'word', 'upc', 'upcase', 'upcase'],
    ['go', 'word := "hello"\nword.To', 'word', 'To', 'ToUpper', 'strings.ToUpper(word)'],
    ['rust', 'let word = String::from("hello");\nword.to_upp', 'word', 'to_upp', 'to_uppercase', 'to_uppercase()'],
    ['cpp', 'std::string word = "hello";\nword.sub', 'word', 'sub', 'substr', 'substr()'],
    ['csharp', 'string word = "hello";\nword.ToU', 'word', 'ToU', 'ToUpper', 'ToUpper()'],
    ['java', 'String word = "hello";\nword.toU', 'word', 'toU', 'toUpperCase', 'toUpperCase()'],
    ['crystal', 'word = "hello"\nword.upc', 'word', 'upc', 'upcase', 'upcase'],
    ['elixir', 'word = "hello"\nword.upc', 'word', 'upc', 'upcase', 'String.upcase(word)'],
    ['c', 'char word[] = "hello";\nword.strl', 'word', 'strl', 'strlen', 'strlen(word)']
  ];
  for (const [language, source, receiver, prefix, label, insert] of cases) {
    const items = complete(language, source, receiver, prefix);
    assert.ok(items.length > 0, `${language} returned suggestions`);
    const item = find(items, label);
    assert.ok(item, `${language} ${label} is suggested`);
    assert.equal(item.insert, insert, `${language} ${label} insertion`);
    assert.equal(new Set(items.map(entry => entry.label)).size, items.length, `${language} has no duplicate labels`);
  }
});

test('properties stay bare while methods become calls', () => {
  assert.equal(find(complete('csharp', 'string word = "hi";\nword.Le', 'word', 'Le'), 'Length').insert, 'Length');
  assert.equal(find(complete('csharp', 'var items = new List<int>();\nitems.Cou', 'items', 'Cou'), 'Count').insert, 'Count');
  assert.equal(find(complete('csharp', 'int[] nums = new int[] {1, 2};\nnums.Ra', 'nums', 'Ra'), 'Rank').insert, 'Rank');
  assert.equal(find(complete('java', 'int[] nums = new int[] {1, 2};\nnums.len', 'nums', 'len'), 'length').insert, 'length');
  assert.equal(find(complete('javascript', 'const nums = [1, 2];\nnums.len', 'nums', 'len'), 'length').insert, 'length');
  assert.equal(find(complete('python', 'nums = [1, 2]\nnums.app', 'nums', 'app'), 'append').insert, 'append()');
  assert.equal(find(complete('rust', 'let mut nums = vec![1];\nnums.pus', 'nums', 'pus'), 'push').insert, 'push()');
  assert.equal(find(complete('cpp', 'std::vector<int> nums{1};\nnums.pus', 'nums', 'pus'), 'push_back').insert, 'push_back()');
});

test('numeric receivers have useful local members in interpreted and compiled languages', () => {
  const cases = [
    ['python', 'value = 7\nvalue.bit_', 'value', 'bit_', 'bit_length', 'bit_length()'],
    ['python', 'value = 7.5\nvalue.is_', 'value', 'is_', 'is_integer', 'is_integer()'],
    ['ruby', 'value = 7\nvalue.bit_', 'value', 'bit_', 'bit_length', 'bit_length'],
    ['ruby', 'value = 7.5\nvalue.fin', 'value', 'fin', 'finite?', 'finite?'],
    ['rust', 'let value = 7;\nvalue.max', 'value', 'max', 'max', 'max()'],
    ['go', 'value := 7\nvalue.For', 'value', 'For', 'FormatInt', 'strconv.FormatInt(int64(value), 10)']
  ];
  for (const [language, source, receiver, prefix, label, insert] of cases) {
    const item = find(complete(language, source, receiver, prefix), label);
    assert.ok(item, `${language} ${label} is suggested`);
    assert.equal(item.insert, insert, `${language} ${label} insertion`);
  }
});

test('static and impossible members stay out of instance completions', () => {
  const csharpArray = instanceMembers('csharp', 'Array');
  for (const name of ['BinarySearch', 'Copy', 'IndexOf', 'LastIndexOf', 'Reverse', 'Sort']) {
    assert.equal(csharpArray.includes(name), false, `C# Array.${name} is static`);
  }
  const csharpString = instanceMembers('csharp', 'String');
  assert.equal(csharpString.includes('Join'), false);
  assert.equal(csharpString.includes('Chars'), false);
  const javaInteger = instanceMembers('java', 'Integer');
  for (const name of ['compare', 'parseInt', 'valueOf']) assert.equal(javaInteger.includes(name), false);
  const rustUnsigned = instanceMembers('rust', 'usize');
  assert.equal(rustUnsigned.includes('abs'), false);
  assert.equal(rustUnsigned.includes('is_negative'), false);
  assert.equal(memberMethods('csharp', 'Array').includes('BinarySearch'), true, 'raw catalog remains complete');
});

test('JavaScript collection conversions do not duplicate native method labels', () => {
  const source = 'const map = new Map();\nmap.';
  const items = sharedCompletion('javascript', source, source.length, {receiver: 'map', chain: [], prefix: ''}, {});
  assert.deepEqual(items.filter(item => ['keys', 'values', 'entries'].includes(item.label)).map(item => item.label).sort(), ['entries', 'keys', 'values']);
  assert.equal(find(items, 'keys').insert, 'keys()');
  assert.equal(find(items, 'values').insert, 'values()');
  assert.equal(find(items, 'entries').insert, 'entries()');
});

test('unknown receivers still insert call-shaped references where the language requires parentheses', () => {
  const csharp = complete('csharp', 'mystery.', 'mystery');
  assert.equal(find(csharp, 'ToUpper').insert, 'ToUpper()');
  assert.equal(find(csharp, 'Length').insert, 'Length');
  const java = complete('java', 'mystery.', 'mystery');
  assert.equal(find(java, 'toUpperCase').insert, 'toUpperCase()');
  const python = complete('python', 'mystery.', 'mystery');
  assert.equal(find(python, 'append').insert, 'append()');
});

test('method details use property signatures and normalized scalar types', () => {
  assert.equal(methodInfo('csharp', 'string', 'Length', null).signature, 'String.Length');
  assert.equal(methodInfo('javascript', 'string', 'length', null).signature, 'text.length');
  assert.equal(methodInfo('java', 'int', 'toString', null).signature, 'Integer.toString()');
  assert.equal(methodInfo('elixir', 'int', 'to_string', null).signature, 'Integer.to_string(value)');
  assert.equal(methodInsert('csharp', 'String', 'Substring').insert, 'Substring()');
  assert.equal(methodInsert('java', 'String', 'length').insert, 'length()');
});