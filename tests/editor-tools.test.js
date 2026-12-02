import test from 'node:test';
import assert from 'node:assert/strict';
import { duplicateLines, indentLines, insertLineBelow, outdentLines } from '../src/editing.js';
import { nextLineIndent, closerLineEdit, indentUnit } from '../src/indent.js';
import { formatLine, formatRange, formatSource } from '../src/format.js';
import { matchingBrackets, nextOccurrence, wordAt, wordOccurrences } from '../src/brackets.js';
import { sharedCompletion, memberMethods, methodInsert } from '../app/shared-completion.js';
import { rustMethods } from '../app/rust-methods.js';
import { csharpMethods } from '../app/csharp-methods.js';
import { javaMethods } from '../app/java-methods.js';
import { crystalMethods } from '../app/crystal-methods.js';

const apply = (source, result) => source.slice(0, result.from) + result.text + source.slice(result.to);
const complete = (language, source, receiver, prefix = '') => sharedCompletion(language, source, source.length, { receiver, chain: [], prefix });

test('duplicateLines duplicates the current line and selects the copy', () => {
  const duplicated = duplicateLines('a\nb\nc', 2, 3);
  assert.equal('a\nb\nc'.slice(0, duplicated.at) + duplicated.insertion + 'a\nb\nc'.slice(duplicated.at), 'a\nb\nb\nc');
  assert.equal(duplicated.selectionStart, 4);
  assert.equal(duplicated.selectionEnd, 5);
  const last = duplicateLines('a\nb', 2, 3);
  assert.equal('a\nb'.slice(0, last.at) + last.insertion + 'a\nb'.slice(last.at), 'a\nb\nb');
  const empty = duplicateLines('', 0, 0);
  assert.equal(empty.insertion, '\n');
});

test('nextOccurrence selects the word and then its next match', () => {
  assert.deepEqual(nextOccurrence('count = count + count', 0), {start: 0, end: 5});
  assert.deepEqual(nextOccurrence('count = count + count', 0, 5), {start: 8, end: 13});
  assert.deepEqual(nextOccurrence('count = count + count', 8, 13), {start: 16, end: 21});
  assert.deepEqual(nextOccurrence('count = count', 8, 13), {start: 0, end: 5});
  assert.equal(nextOccurrence('   ', 1), null);
});

test('insertLineBelow keeps the current line and its indentation', () => {
  const edit = insertLineBelow('  value = 1\nnext', 5);
  assert.equal(apply('  value = 1\nnext', edit), '  value = 1\n  \nnext');
  assert.deepEqual([edit.selectionStart, edit.selectionEnd], [14, 14]);
  assert.equal(apply('last', insertLineBelow('last', 2)), 'last\n');
});

test('indent and outdent selected lines without losing the selection text', () => {
  const inner = indentLines('a\nb\nc', 0, 3);
  assert.equal(apply('a\nb\nc', inner), '  a\n  b\nc');
  assert.deepEqual([inner.selectionStart, inner.selectionEnd], [2, 7]);
  const outer = outdentLines('    a\n    b', 4, 11);
  assert.equal(apply('    a\n    b', outer), '  a\n  b');
  assert.equal(outdentLines('a', 0, 1).changed, false);
  assert.equal(indentUnit('if (x) {\n    body\n}'), '    ');
  assert.equal(indentUnit('if (x) {\n\tbody\n}'), '\t');
});

test('typing a closing keyword moves its own line back', () => {
  const ruby = 'def greet\n  puts "hi"\n  end';
  const rubyEdit = closerLineEdit(ruby, ruby.length, 'ruby');
  assert.equal(rubyEdit.from, ruby.lastIndexOf('\n') + 1);
  assert.equal(rubyEdit.text, '');
  assert.equal(ruby.slice(0, rubyEdit.from) + rubyEdit.text + ruby.slice(rubyEdit.to), 'def greet\n  puts "hi"\nend');

  const brace = 'if (ready) {\n  work();\n  }';
  const braceEdit = closerLineEdit(brace, brace.length, 'javascript');
  assert.equal(braceEdit.text, '');
  assert.equal(brace.slice(0, braceEdit.from) + braceEdit.text + brace.slice(braceEdit.to), 'if (ready) {\n  work();\n}');

  const commented = '  end # stop';
  assert.equal(closerLineEdit(commented, commented.length, 'ruby').text, '');
  assert.equal(closerLineEdit('  end', 5, 'javascript'), null);
  assert.equal(closerLineEdit('end', 3, 'ruby'), null);
  assert.equal(closerLineEdit('  ending', 8, 'ruby'), null);
  assert.equal(closerLineEdit('\tend', 4, 'ruby').text, '');
});

test('Enter indents after openers and dedents after closers', () => {
  assert.equal(nextLineIndent('  if (ready) {', 14, 'javascript'), '    ');
  assert.equal(nextLineIndent('  }', 3, 'javascript'), '');
  assert.equal(nextLineIndent('if word:', 8, 'python'), '  ');
  assert.equal(nextLineIndent('items.each do |item|', 21, 'ruby'), '  ');
  assert.equal(nextLineIndent('  value = 1 # a note', 20, 'ruby'), '  ');
  assert.equal(nextLineIndent('  if (x) {}', 10, 'c'), '  ');
  assert.equal(nextLineIndent('  if (x) { doIt(); }', 10, 'c'), '    ');
  assert.equal(nextLineIndent('def greet', 9, 'ruby'), '  ');
  assert.equal(nextLineIndent('  class Word', 12, 'ruby'), '    ');
  assert.equal(nextLineIndent('def greet', 9, 'crystal'), '  ');
  assert.equal(nextLineIndent('puts word if ready', 19, 'ruby'), '');
  assert.equal(nextLineIndent('  when :ready', 13, 'ruby'), '    ');
  assert.equal(nextLineIndent('  } else {', 10, 'javascript'), '    ');
  assert.equal(nextLineIndent('if x then y end', 15, 'ruby'), '');
  assert.equal(nextLineIndent('const f = () => {}', 18, 'javascript'), '');
  assert.equal(nextLineIndent('[1, 2].each { |n| puts n }', 26, 'ruby'), '');
  assert.equal(nextLineIndent('/*\nif (x) {\n*/', 11, 'c'), '');
  assert.equal(nextLineIndent('"""\nif x:\n"""', 9, 'python'), '');
});

test('simple formatting rules add the missing parentheses', () => {
  assert.equal(formatLine('key.include? word', 'ruby'), 'key.include?(word)');
  assert.equal(formatLine('word.split " "', 'ruby'), 'word.split(" ")');
  assert.equal(formatLine('for i := range len word', 'go'), 'for i := range len(word)');
  assert.equal(formatLine('print word', 'python'), 'print(word)');
  assert.equal(formatLine('console.log value', 'javascript'), 'console.log(value)');
  assert.equal(formatLine('Some value', 'rust'), 'Some(value)');
  assert.equal(formatLine('Console.WriteLine word', 'csharp'), 'Console.WriteLine(word)');
  assert.equal(formatLine('System.out.println word', 'java'), 'System.out.println(word)');
  assert.equal(formatLine('  items.sort do |a, b|', 'ruby'), '  items.sort do |a, b|');
  assert.equal(formatLine('print a + b', 'python'), 'print a + b');
  assert.equal(formatLine('key.include? word && other', 'ruby'), 'key.include? word && other');
  assert.equal(formatLine('  text = "key.include? word"', 'ruby'), '  text = "key.include? word"');
  assert.equal(formatLine('  # key.include? word', 'ruby'), '  # key.include? word');
  for (const [line, language] of [['key.include? word', 'ruby'], ['for i := range len word', 'go'], ['print word', 'python']]) {
    assert.equal(formatLine(formatLine(line, language), language), formatLine(line, language), language);
  }
  assert.equal(formatSource('print word\nlen items', 'python'), 'print(word)\nlen(items)');
  assert.equal(formatSource('/*\nprintf "x"\n*/', 'c'), '/*\nprintf "x"\n*/');
  assert.equal(formatSource('"""\nprint word\n"""', 'python'), '"""\nprint word\n"""');
  assert.equal(formatSource('=begin\nprint word\n=end', 'ruby'), '=begin\nprint word\n=end');
  assert.equal(formatSource('/* note */\nprintf "x"', 'c'), '/* note */\nprintf("x")');
  const range = formatRange('x = 1\nprint word\ny = 2', 8, 8, 'python');
  assert.equal(apply('x = 1\nprint word\ny = 2', range), 'x = 1\nprint(word)\ny = 2');
});

test('bracket matching ignores strings and reports unmatched brackets', () => {
  assert.deepEqual(matchingBrackets('foo(bar[1])', 4, 'javascript'), [{ index: 3 }, { index: 10 }]);
  assert.deepEqual(matchingBrackets('call("("', 5, 'javascript'), [{ index: 4, unmatched: true }]);
  assert.equal(matchingBrackets('x = /\\(/', 6, 'javascript'), null);
  assert.deepEqual(matchingBrackets('x = a / (b)', 8, 'javascript'), [{ index: 8 }, { index: 10 }]);
  assert.equal(formatLine('x = /key.include? word/', 'ruby'), 'x = /key.include? word/');
  assert.equal(matchingBrackets('word', 2, 'ruby'), null);
  assert.deepEqual(wordAt('value.upper', 2), { word: 'value', start: 0, end: 5 });
  assert.equal(wordOccurrences('count = count + count', 0, 'python').length, 3);
  assert.equal(wordOccurrences('text = "count count"', 8, 'python').length, 0);
});

test('Rust constructors, turbofish and inherited methods are suggested', () => {
  const cases = [
    ['let values = Vec::new();', 'values', 'push'],
    ['let text = String::new();', 'text', 'split_whitespace'],
    ['let word = String::from("a b");', 'word', 'split_whitespace'],
    ['let values = vec![1, 2];', 'values', 'windows'],
    ['let values: Vec<i32> = Vec::new();', 'values', 'sort_by'],
    ['let letters: Vec<char> = word.chars().collect();', 'letters', 'join'],
    ['let word = "hi";\nlet letters = word.chars().collect::<Vec<_>>();', 'letters', 'windows'],
    ['let word = "hi";\nlet option = word.chars().next();', 'option', 'unwrap_or']
  ];
  for (const [source, receiver, method] of cases) {
    const items = complete('rust', source, receiver, method.slice(0, 2));
    assert.ok(items.some(item => item.label === method), `${receiver}.${method}`);
  }
  for (const [type, names] of Object.entries(rustMethods)) {
    for (const name of names) assert.ok(memberMethods('rust', type).includes(name), `${type}.${name}`);
  }
});

test('C# and Java insert method parentheses but keep properties bare', () => {
  assert.deepEqual(methodInsert('java', 'String', 'substring'), { insert: 'substring()', cursorOffset: 10 });
  assert.deepEqual(methodInsert('csharp', 'String', 'Substring'), { insert: 'Substring()', cursorOffset: 10 });
  assert.equal(methodInsert('csharp', 'String', 'Length'), null);
  assert.equal(methodInsert('csharp', 'List', 'Count'), null);
  assert.equal(methodInsert('java', 'Array', 'length'), null);
  assert.equal(methodInsert('crystal', 'String', 'upcase'), null);
  assert.equal(methodInsert('rust', 'Vec', 'len').cursorOffset, 5);
  assert.deepEqual(methodInsert('python', 'String', 'upper'), { insert: 'upper()', cursorOffset: 7 });
  assert.deepEqual(methodInsert('python', 'String', 'split'), { insert: 'split()', cursorOffset: 6 });
  assert.equal(methodInsert('javascript', 'Array', 'length'), null);
  assert.equal(methodInsert('javascript', 'Set', 'size'), null);
  assert.deepEqual(methodInsert('javascript', 'String', 'toUpperCase'), { insert: 'toUpperCase()', cursorOffset: 13 });
  assert.deepEqual(methodInsert('javascript', 'Array', 'push'), { insert: 'push()', cursorOffset: 5 });
});

test('C# and Java array declarations infer an Array receiver', () => {
  const source = 'int[] nums = new int[] {1, 2};';
  assert.ok(complete('csharp', source, 'nums', 'Len').some(item => item.label === 'Length'));
  assert.ok(complete('java', source, 'nums', 'cl').some(item => item.label === 'clone'));
  assert.ok(complete('csharp', 'var items = new List<int>();', 'items', 'Cou').some(item => item.label === 'Count'));
  assert.ok(complete('java', 'var items = new ArrayList<String>();', 'items', 'ad').some(item => item.label === 'add'));
  assert.ok(complete('csharp', 'var nums = new[] {1, 2};', 'nums', 'Len').some(item => item.label === 'Length'));
  assert.ok(complete('csharp', 'var items = new List<int> {1, 2};', 'items', 'Cou').some(item => item.label === 'Count'));
  assert.ok(complete('csharp', 'var items = new List<int>() {1, 2};', 'items', 'Cou').some(item => item.label === 'Count'));
});

test('C#, Java and Crystal offer their own members', () => {
  for (const [language, source, receiver, method] of [
    ['csharp', 'string word = "hi";', 'word', 'Substring'],
    ['csharp', 'List<int> items = new List<int>();', 'items', 'Add'],
    ['java', 'String word = "hi";', 'word', 'substring'],
    ['java', 'List<String> items = new ArrayList<>();', 'items', 'add'],
    ['crystal', 'word = "hi"', 'word', 'upcase']
  ]) {
    assert.ok(complete(language, source, receiver, method.slice(0, 2)).some(item => item.label === method), language + '.' + method);
  }
  assert.ok(memberMethods('csharp', 'Array').includes('Length'));
  for (const [language, catalog] of Object.entries({ csharp: csharpMethods, java: javaMethods, crystal: crystalMethods })) {
    for (const [type, names] of Object.entries(catalog)) {
      for (const name of names) assert.ok(memberMethods(language, type).includes(name), `${language} ${type}.${name}`);
    }
  }
});

test('Go, Elixir, C, Python and JavaScript keep native suggestions', () => {
  assert.ok(complete('go', 'word := "hello"', 'word', 'To').some(item => item.insert === 'strings.ToUpper(word)'));
  assert.ok(complete('elixir', 'word = "hello"', 'word', 'gra').some(item => item.insert === 'String.graphemes(word)'));
  assert.ok(complete('c', 'char word[] = "hello";', 'word', 'strl').some(item => item.insert === 'strlen(word)'));
  assert.ok(complete('python', 'word = "hello"', 'word', 'upp').some(item => item.label === 'upper'));
  assert.ok(complete('javascript', 'const word = "hello";', 'word', 'toU').some(item => item.label === 'toUpperCase'));
});

test('every language has a member list for its common parameter types', () => {
  const types = {
    c: ['String', 'Array'],
    go: ['string', 'Array'],
    elixir: ['String', 'List'],
    rust: ['String', 'Vec', '&str', 'Iterator'],
    cpp: ['CppString', 'CppVector'],
    python: ['String', 'Array', 'Hash', 'Set'],
    javascript: ['String', 'Array'],
    ruby: ['String', 'Array'],
    csharp: ['String', 'Array', 'List'],
    java: ['String', 'List', 'Map'],
    crystal: ['String', 'Array']
  };
  for (const [language, list] of Object.entries(types)) {
    for (const type of list) assert.ok(memberMethods(language, type).length > 0, `${language} ${type}`);
  }
});
