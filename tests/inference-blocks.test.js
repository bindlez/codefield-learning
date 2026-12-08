import test from 'node:test';
import assert from 'node:assert/strict';
import {inferVariables, inferCurrent, inferContext} from '../src/inference.js';

// The method explorer lives inside nested code as much as at the top level.
// These cases pin the conservative element tracking that keeps it useful.
test('Ruby block parameters keep the element type of their collection', () => {
  const code = 'words = ["Hello", "world"]\nwords.each do |word|\n  puts word.upcase\nend';
  const inside = code.lastIndexOf('\nend');
  const vars = inferVariables(code, inside, 'ruby');
  assert.equal(vars.get('word'), 'String');
  assert.equal(inferContext(code, inside, 'ruby', 'word', ['upcase']).type, 'String');
});

test('Ruby nested blocks resolve the inner element too', () => {
  const code = 'words = ["Hello"]\nwords.each do |word|\n  word.chars.each do |letter|\n    puts letter.upcase\n  end\nend';
  const inside = code.indexOf('  end');
  const vars = inferVariables(code, inside, 'ruby');
  assert.equal(vars.get('word'), 'String');
  assert.equal(vars.get('letter'), 'String');
  assert.equal(inferContext(code, inside, 'ruby', 'letter', ['upcase']).type, 'String');
});

test('Ruby block parameters cover indexes, hash keys and integers', () => {
  const indexed = 'words = ["a"]\nwords.each_with_index do |word, index|\n  puts index + 1\nend';
  const indexedInside = indexed.lastIndexOf('\nend');
  const indexedVars = inferVariables(indexed, indexedInside, 'ruby');
  assert.equal(indexedVars.get('index'), 'Integer');
  assert.equal(inferContext(indexed, indexedInside, 'ruby', 'index', ['to_s']).type, 'String');

  const hashed = 'totals = {"a" => 1, "b" => 2}\ntotals.each do |key, value|\n  puts key.upcase\nend';
  const hashedInside = hashed.lastIndexOf('\nend');
  const hashedVars = inferVariables(hashed, hashedInside, 'ruby');
  assert.equal(hashedVars.get('key'), 'String');
  assert.equal(inferContext(hashed, hashedInside, 'ruby', 'key', ['upcase']).type, 'String');

  const times = '3.times do |step|\n  puts step + 1\nend';
  const timesVars = inferVariables(times, times.lastIndexOf('\nend'), 'ruby');
  assert.equal(timesVars.get('step'), 'Integer');
});

test('the current line inside a Ruby block is typed', () => {
  const code = 'words = ["a"]\nwords.each do |word|\n  word.up';
  const current = inferCurrent(code, code.length, 'ruby');
  assert.ok(current);
  assert.equal(current.type, 'String');
});

test('JavaScript for-of, for-in and array callbacks infer their parameters', () => {
  const forOf = 'const words = ["Hello"];\nfor (const word of words) {\n  console.log(word.toUpperCase());\n}';
  assert.equal(inferVariables(forOf, forOf.lastIndexOf('\n}'), 'javascript').get('word'), 'String');

  const objectKeys = 'const names = {a: 1};\nfor (const name in names) {\n  console.log(name.toUpperCase());\n}';
  assert.equal(inferVariables(objectKeys, objectKeys.lastIndexOf('\n}'), 'javascript').get('name'), 'String');

  const callback = 'const words = ["Hello"];\nwords.forEach((word) => {\n  console.log(word.toUpperCase());\n});';
  assert.equal(inferVariables(callback, callback.lastIndexOf('\n});'), 'javascript').get('word'), 'String');
  assert.equal(inferContext(callback, callback.lastIndexOf('\n});'), 'javascript', 'word', ['toUpperCase']).type, 'String');

  const current = 'const words = ["Hello"];\nwords.forEach((word) => {\n  console.log(word.toUp';
  assert.equal(inferCurrent(current, current.length, 'javascript')?.type, 'String');
});

test('Python for loops understand lists, enumerate, zip and dict items', () => {
  const loop = 'words = ["Hello"]\nfor word in words:\n    print(word.upper())';
  assert.equal(inferVariables(loop, loop.length, 'python').get('word'), 'String');

  const enumerated = 'words = ["Hello"]\nfor index, word in enumerate(words):\n    print(index + 1)';
  const enumeratedVars = inferVariables(enumerated, enumerated.length, 'python');
  assert.equal(enumeratedVars.get('index'), 'Integer');
  assert.equal(enumeratedVars.get('word'), 'String');

  const zipped = 'letters = ["a"]\nnumbers = [1]\nfor letter, number in zip(letters, numbers):\n    print(letter.upper())';
  const zippedVars = inferVariables(zipped, zipped.length, 'python');
  assert.equal(zippedVars.get('letter'), 'String');
  assert.equal(zippedVars.get('number'), 'Integer');

  const pairs = 'scores = {"Ada": 1}\nfor name, score in scores.items():\n    print(name.upper())';
  assert.equal(inferVariables(pairs, pairs.length, 'python').get('name'), 'String');

  const current = 'words = ["Hello"]\nfor word in words:\n    print(word.upp';
  assert.equal(inferCurrent(current, current.length, 'python')?.type, 'String');
});

test('Rust for loops resolve references and iterators', () => {
  const byReference = 'let words = vec!["Hello", "world"];\nfor word in &words {\n    println!("{}", word.to_uppercase());\n}';
  assert.equal(inferVariables(byReference, byReference.lastIndexOf('\n}'), 'rust').get('word'), '&str');

  const iterator = 'let words = vec!["Hello"];\nfor word in words.iter() {\n    println!("{}", word.to_uppercase());\n}';
  assert.equal(inferVariables(iterator, iterator.lastIndexOf('\n}'), 'rust').get('word'), '&str');

  const enumerated = 'let words = vec!["Hello"];\nfor (index, word) in words.iter().enumerate() {\n    println!("{}", index + 1);\n}';
  const enumeratedVars = inferVariables(enumerated, enumerated.lastIndexOf('\n}'), 'rust');
  assert.equal(enumeratedVars.get('index'), 'usize');
  assert.equal(enumeratedVars.get('word'), '&str');
});

test('Go range loops keep the element, not just the index', () => {
  const code = 'words := []string{"Hello"}\nfor _, word := range words {\n  fmt.Println(strings.ToUpper(word))\n}';
  assert.equal(inferVariables(code, code.lastIndexOf('\n}'), 'go').get('word'), 'string');

  const indexed = 'words := []string{"Hello"}\nfor index, word := range words {\n  fmt.Println(index, word)\n}';
  const indexedVars = inferVariables(indexed, indexed.lastIndexOf('\n}'), 'go');
  assert.equal(indexedVars.get('index'), 'int');
  assert.equal(indexedVars.get('word'), 'string');

  const current = 'words := []string{"Hello"}\nfor _, word := range words {\n  fmt.Println(strings.ToUp';
  assert.equal(inferCurrent(current, current.length, 'go'), null);
});

test('C++, Java, C# and Crystal loop variables keep their element type', () => {
  const cpp = 'std::vector<std::string> words = {"Hello"};\nfor (const auto& word : words) {\n  std::cout << word.size();\n}';
  assert.equal(inferVariables(cpp, cpp.lastIndexOf('\n}'), 'cpp').get('word'), 'CppString');

  const java = 'List<String> words = new ArrayList<>();\nfor (String word : words) {\n  System.out.println(word.toUpperCase());\n}';
  assert.equal(inferVariables(java, java.lastIndexOf('\n}'), 'java').get('word'), 'String');

  const javaVar = 'var words = List.of("Hello");\nfor (var word : words) {\n  System.out.println(word.toUpperCase());\n}';
  assert.equal(inferVariables(javaVar, javaVar.lastIndexOf('\n}'), 'java').get('word'), 'String');

  const csharp = 'var words = new[] {"Hello"};\nforeach (var word in words) {\n  Console.WriteLine(word.ToUpper());\n}';
  assert.equal(inferVariables(csharp, csharp.lastIndexOf('\n}'), 'csharp').get('word'), 'String');

  const crystal = 'words = ["Hello"]\nwords.each do |word|\n  puts word.upcase\nend';
  assert.equal(inferVariables(crystal, crystal.lastIndexOf('\nend'), 'crystal').get('word'), 'String');
});

test('one-line block bodies type the value under the caret', () => {
  const ruby = 'words = ["Hello"]\nwords.each { |word| puts word.upcase }';
  const rubyCaret = ruby.indexOf('word.upcase') + 4;
  assert.equal(inferCurrent(ruby, rubyCaret, 'ruby')?.type, 'String');

  const javascript = 'const words = ["Hello"];\nwords.forEach(word => console.log(word.toUpperCase()))';
  const javascriptCaret = javascript.indexOf('word.toUpperCase') + 4;
  assert.equal(inferCurrent(javascript, javascriptCaret, 'javascript')?.type, 'String');

  const python = 'words = ["Hello"]\nfor word in words: print(word.upper())';
  const pythonCaret = python.indexOf('word.upper') + 4;
  assert.equal(inferCurrent(python, pythonCaret, 'python')?.type, 'String');

  const nested = 'words = ["Hello"]\nwords.each { |word| word.chars.each { |letter| puts letter.upcase } }';
  const nestedCaret = nested.indexOf('letter.upcase') + 6;
  assert.equal(inferCurrent(nested, nestedCaret, 'ruby')?.type, 'String');
});

test('return bodies, comment braces and implicit-return arrows keep deep types', () => {
  const returned = 'const words = ["Hello"];\nwords.forEach(word => {\n  return word.toUpperCase();\n});';
  const returnedCaret = returned.indexOf('word.toUpperCase') + 4;
  assert.equal(inferCurrent(returned, returnedCaret, 'javascript')?.type, 'String');

  const commented = 'const words = ["Hello"];\nwords.forEach(word => {\n  // }\n  console.log(word.toUpperCase());\n});';
  const commentedCaret = commented.indexOf('word.toUpperCase') + 4;
  assert.equal(inferCurrent(commented, commentedCaret, 'javascript')?.type, 'String');

  const implicit = 'const words = ["Hello"];\nwords.map(word =>\n  word.toUpperCase()\n);';
  const implicitCaret = implicit.indexOf('word.toUpperCase') + 4;
  assert.equal(inferCurrent(implicit, implicitCaret, 'javascript')?.type, 'String');
});

test('an unknown collection leaves the loop variable unknown', () => {
  const ruby = 'items.each do |item|\n  puts item.upcase\nend';
  assert.equal(inferVariables(ruby, ruby.lastIndexOf('\nend'), 'ruby').has('item'), false);

  const javascript = 'for (const item of items) {\n  console.log(item.toUpperCase());\n}';
  assert.equal(inferVariables(javascript, javascript.lastIndexOf('\n}'), 'javascript').has('item'), false);
});

test('chained multiline block headers keep the receiver', () => {
  const code = 'words = ["Hello"]\nwords\n  .each do |word|\n    puts word.upcase\n  end';
  const caret = code.indexOf('word.upcase') + 4;
  const vars = inferVariables(code, caret, 'ruby');
  assert.equal(vars.get('word'), 'String');
  assert.equal(inferContext(code, caret, 'ruby', 'word', ['upcase']).type, 'String');
});

test('JavaScript reduce does not mistake the element for an index', () => {
  const code = 'const joined = ["a", "b"].reduce((acc, value) => {\n  return acc + value;\n});';
  const caret = code.indexOf('value;') + 2;
  const vars = inferVariables(code, caret, 'javascript');
  assert.equal(vars.get('value'), 'String');
  assert.equal(vars.has('acc'), false);
});

test('block parameters are removed once their block ends', () => {
  const inline = 'word = 42\n["a"].each { |word| word.upcase }\nword';
  assert.equal(inferVariables(inline, inline.length, 'ruby').get('word'), 'Integer');

  const multiline = 'word = 42\n["a"].each do |word|\n  word.upcase\nend\nword';
  assert.equal(inferVariables(multiline, multiline.length, 'ruby').get('word'), 'Integer');
});

test('Go understands make maps and does not guess unknown range slots', () => {
  const code = 'counts := make(map[string]int)\nfor key, value := range counts {\n  fmt.Println(key, value)\n}';
  const caret = code.lastIndexOf('\n}');
  const vars = inferVariables(code, caret, 'go');
  assert.equal(vars.get('key'), 'string');
  assert.equal(vars.get('value'), 'int');

  const unknown = 'for key, value := range unknownCollection {\n  fmt.Println(key, value)\n}';
  const unknownVars = inferVariables(unknown, unknown.lastIndexOf('\n}'), 'go');
  assert.equal(unknownVars.has('key'), false);
  assert.equal(unknownVars.has('value'), false);
});
