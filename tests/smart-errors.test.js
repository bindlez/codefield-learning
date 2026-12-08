import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCode,
  maskSmartSource,
  normalizeSmartLanguage,
  strictFindingsNear,
  summarizeSmartErrors
} from '../src/smart-errors.js';

const rules = (code, language) => analyzeCode({code, language}).findings.map(item => item.rule);
const finding = (code, language, rule) => analyzeCode({code, language}).findings.find(item => item.rule === rule);

test('strict review keeps comments and strings out of structural rules', () => {
  const masked = maskSmartSource('const x = "if (a == a) { TODO }"; // x == x\n/* y != y */', 'javascript').masked;
  assert.doesNotMatch(masked, /TODO|==|!=|if \(/);
  assert.equal(masked.split('\n').length, 2);
  const noisy = 'const x = "if (a == a) { TODO }"; // x == x\nconsole.log(x);';
  assert.deepEqual(rules(noisy, 'javascript'), []);
});

test('JavaScript finds loose equality, var nesting and a missing await', () => {
  const code = [
    'async function load() { return 1; }',
    'var total = 0;',
    'function demo(items) {',
    '  if (total == "0") {',
    '    load();',
    '  }',
    '}'
  ].join('\n');
  const findings = analyzeCode({code, language: 'javascript'}).findings;
  assert.equal(findings.find(item => item.rule === 'loose-equality')?.line, 4);
  assert.equal(findings.find(item => item.rule === 'var-declaration')?.line, 2);
  assert.equal(findings.find(item => item.rule === 'floating-promise')?.line, 5);
});

test('JavaScript catches an assignment where a comparison was meant', () => {
  const finding = analyzeCode({code: 'if (ready = true) {\n  go();\n}', language: 'javascript'}).findings.find(item => item.rule === 'assignment-in-condition');
  assert.equal(finding?.line, 1);
  assert.match(finding.fix, /===/);
});

test('JavaScript catches for...in over an array-looking loop and length indexing', () => {
  const code = [
    'const items = ["a", "b"];',
    'for (const item in items) { console.log(item); }',
    'for (let index = 0; index <= items.length; index += 1) {',
    '  console.log(items[index]);',
    '}'
  ].join('\n');
  const found = rules(code, 'javascript');
  assert.ok(found.includes('for-in'));
  assert.ok(found.includes('length-index'));
});

test('JavaScript reports an unused local but not a name used later', () => {
  assert.ok(rules('const unused = 1;\nconsole.log("done");', 'javascript').includes('unused-local'));
  assert.ok(!rules('const used = 1;\nconsole.log(used);', 'javascript').includes('unused-local'));
  assert.ok(!rules('call(\n  value = 1\n);', 'javascript').includes('unused-local'));
});

test('a name used through string interpolation is not called unused', () => {
  assert.ok(!rules('const name = "Ada";\nconsole.log(`Hello ${name}`);', 'javascript').includes('unused-local'));
  assert.ok(!rules('name = "Ada"\nputs "Hello #{name}"', 'ruby').includes('unused-local'));
  assert.ok(!rules('name = "Ada"\nprint(f"Hello {name}")', 'python').includes('unused-local'));
  const usage = maskSmartSource('const name = "Ada"; // name in a comment', 'javascript', {maskStrings: false}).masked;
  assert.match(usage, /Ada/);
  assert.doesNotMatch(usage, /name in a comment/);
});

test('Python catches a shared mutable default, bare except and mutation while looping', () => {
  const code = [
    'def add(item, bucket=[]):',
    '    bucket.append(item)',
    '    return bucket',
    '',
    'def scan(items):',
    '    for item in items:',
    '        items.append(item)',
    '',
    'try:',
    '    pass',
    'except:',
    '    pass'
  ].join('\n');
  const found = rules(code, 'python');
  assert.ok(found.includes('mutable-default'));
  assert.ok(found.includes('mutate-while-looping'));
  assert.ok(found.includes('bare-except'));
});

test('Python does not confuse a keyword argument with an unused local', () => {
  const code = 'def call():\n    return build(\n        value=1\n    )';
  assert.ok(!rules(code, 'python').includes('unused-local'));
});

test('Ruby catches single-quote interpolation and assignment in a condition', () => {
  const code = [
    'name = "Ada"',
    'if greeting = "Hello #{name}"',
    '  puts greeting',
    'end'
  ].join('\n');
  const found = rules(code, 'ruby');
  assert.ok(found.includes('single-quote-interpolation') === false);
  assert.ok(found.includes('assignment-in-condition'));

  const single = "puts 'Hello #{name}'";
  assert.ok(rules(single, 'ruby').includes('single-quote-interpolation'));
});

test('Ruby/Crystal flag a bare rescue and overly broad rescue', () => {
  const code = [
    'begin',
    '  work',
    'rescue Exception',
    'end'
  ].join('\n');
  const ruby = rules(code, 'ruby');
  assert.ok(ruby.includes('rescue-exception'));
  assert.ok(ruby.includes('empty-handler'));
});

test('Rust keeps lifetimes intact while masking strings', () => {
  const masked = maskSmartSource("fn first<'a>(value: &'a str) -> &'a str { value }", 'rust').masked;
  assert.match(masked, /fn first<'a>/);
  assert.match(masked, /&'a str/);
  const found = rules("fn first<'a>(value: &'a str) -> &'a str { value.unwrap() }", 'rust');
  assert.ok(found.includes('rust-unwrap'));
});

test('Rust flags unwrap, unsafe and unfinished macros', () => {
  const code = [
    'fn main() {',
    '  let value = maybe.unwrap();',
    '  unsafe { *pointer }',
    '  todo!()',
    '}'
  ].join('\n');
  const found = rules(code, 'rust');
  assert.ok(found.includes('rust-unwrap'));
  assert.ok(found.includes('rust-unsafe'));
  assert.ok(found.includes('rust-placeholder'));
});

test('Go flags ignored results, panic and unchecked assertions', () => {
  const code = [
    'func main() {',
    '  _ = save()',
    '  value := anything.(string)',
    '  panic("stop")',
    '}'
  ].join('\n');
  const found = rules(code, 'go');
  assert.ok(found.includes('go-ignored-result'));
  assert.ok(found.includes('go-type-assertion'));
  assert.ok(found.includes('go-panic'));
});

test('C flags unbounded APIs and C++ flags mismatched delete', () => {
  const c = 'char buffer[8];\nstrcpy(buffer, input);\nscanf("%s", buffer);';
  const cf = rules(c, 'c');
  assert.ok(cf.includes('unsafe-c-api'));
  assert.ok(cf.includes('scanf-unbounded'));

  const cpp = 'int *items = new int[4];\ndelete items;';
  assert.ok(rules(cpp, 'cpp').includes('delete-mismatch'));
});

test('Java flags string identity, C# flags async void and stack-resetting rethrow', () => {
  assert.ok(rules('if (name == "Ada") { work(); }', 'java').includes('java-string-equality'));
  const csharp = 'async void Load() { throw error; }';
  const found = rules(csharp, 'csharp');
  assert.ok(found.includes('csharp-async-void'));
  assert.ok(found.includes('csharp-throw-ex'));
});

test('Crystal and Elixir rules are language-specific', () => {
  assert.ok(rules('value = maybe.not_nil!', 'crystal').includes('crystal-not-nil'));
  assert.ok(rules('name = String.to_atom(input)', 'elixir').includes('elixir-to-atom'));
  assert.ok(rules('result = Enum.each(items, &IO.inspect/1)', 'elixir').includes('elixir-enum-each'));
});

test('unreachable code and self-comparison are reported with source evidence', () => {
  const code = 'function f() {\n  return 1;\n  console.log("never");\n}\nconst same = x == x;';
  const result = analyzeCode({code, language: 'javascript'});
  const unreachable = result.findings.find(item => item.rule === 'unreachable');
  assert.equal(unreachable.line, 3);
  assert.match(unreachable.sourceLine, /never/);
  assert.ok(result.findings.some(item => item.rule === 'self-comparison'));
});

test('empty error handlers are recognized in Python, Ruby and JavaScript', () => {
  assert.ok(rules('try:\n    work()\nexcept ValueError:\n    pass', 'python').includes('empty-handler'));
  assert.ok(rules('begin\n  work\nrescue ArgumentError\nend', 'ruby').includes('empty-handler'));
  assert.ok(rules('try { work(); } catch (error) {}', 'javascript').includes('empty-handler'));
});

test('an explanatory comment makes an empty handler deliberate', () => {
  assert.ok(!rules('try { work(); } catch (error) { /* intentionally ignored */ }', 'javascript').includes('empty-handler'));
  assert.ok(!rules('begin\n  work\nrescue ArgumentError\n  # the caller has a fallback\nend', 'ruby').includes('empty-handler'));
  assert.ok(!rules('try:\n    work()\nexcept ValueError:\n    pass  # intentionally ignored', 'python').includes('empty-handler'));
  assert.ok(!rules('try { work(); } catch (error) { /* keep looking */ log(error); }', 'javascript').includes('empty-handler'));
});

test('a short file with many notes is capped, not described as large', () => {
  const result = analyzeCode({code: 'if (x == x) { work(); }\n'.repeat(30), language: 'javascript'});
  assert.equal(result.limited, false);
  assert.equal(result.capped, true);
  assert.ok(result.total > 24);
  assert.equal(result.findings.length, 24);
});

test('the old local friction observations are absorbed into strict review', () => {
  assert.ok(rules('while (true) {\n  console.log("waiting");\n}', 'javascript').includes('runaway-loop'));
  assert.ok(rules('if (a) { if (b) { if (c) { if (d) { if (e) { work(); } } } } }', 'javascript').includes('deep-nesting'));
  assert.ok(rules('const value = 1;\n' + 'x'.repeat(150), 'javascript').includes('long-line'));
});

test('TODO comments are found only in comments', () => {
  assert.ok(rules('// TODO: finish this\nconst value = "TODO in a string";', 'javascript').includes('todo'));
  assert.ok(!rules('const value = "TODO in a string";', 'javascript').includes('todo'));
});

test('analysis is bounded, deduplicated and summarized', () => {
  const code = 'if (x == x) { work(); }\n'.repeat(30);
  const result = analyzeCode({code, language: 'javascript'});
  assert.ok(result.findings.length <= 24);
  assert.equal(summarizeSmartErrors(result.findings).total, result.findings.length);
  assert.ok(result.findings.every(item => item.code.startsWith('CF-S')));
});

test('strict findings choose the notes beside the standard error line', () => {
  const findings = [
    {line: 1, code: 'CF-S01'},
    {line: 4, code: 'CF-S02'},
    {line: 6, code: 'CF-S03'},
    {line: 9, code: 'CF-S04'}
  ];
  assert.deepEqual(strictFindingsNear(findings, 5).map(item => item.code), ['CF-S02', 'CF-S03']);
  assert.deepEqual(strictFindingsNear(findings, 20).map(item => item.code), ['CF-S01', 'CF-S02']);
  assert.deepEqual(strictFindingsNear(findings, 5, {within: 0}).map(item => item.code), ['CF-S01', 'CF-S02']);
});

test('unknown languages and empty code return an honest empty result', () => {
  assert.deepEqual(analyzeCode({code: '', language: 'javascript'}).findings, []);
  assert.deepEqual(analyzeCode({code: 'x = 1', language: 'brainfuck'}).findings, []);
  assert.equal(normalizeSmartLanguage('C++'), 'cpp');
  assert.equal(normalizeSmartLanguage('C#'), 'csharp');
});
