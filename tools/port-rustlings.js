// Build the Codefield port of the official Rustlings exercises.
//
// Usage:
//   node tools/port-rustlings.js [path-to-extracted-rustlings]
//
// The source archive is MIT licensed. The generated module keeps the original
// exercise starter and solution, adds a small test/main harness so an exercise
// can run in the browser editor, and records the upstream hint.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const sourceRoot = process.argv[2] || '.cache/rustlings/rustlings-6.5.0';
const root = new URL('..', import.meta.url).pathname;
const marker = '__CODEFIELD_RUSTLINGS_PASS__';

const topics = [
  ['00_intro', 'Welcome to Rustlings', 'Introduction', 'Meet the exercise loop and make a program print exactly what you intend.'],
  ['01_variables', 'Variables and mutability', '§3.1', 'Bindings are immutable by default. Learn when to add `mut`, when to shadow, and when a type annotation is the missing information.'],
  ['02_functions', 'Functions and expressions', '§3.3', 'A signature is a contract, a body is an expression, and the final line decides the return value.'],
  ['03_if', 'Conditional flow', '§3.5', 'Use `if` as an expression, return a value from a branch, and avoid mixing types across arms.'],
  ['04_primitive_types', 'Primitive types and tuples', '§3.2, §4.3', 'Numbers, characters, arrays, and tuple indexing make the representation visible.'],
  ['05_vecs', 'Vectors and mutation', '§8.1', 'Grow a collection, iterate it, and decide where mutability is genuinely required.'],
  ['06_move_semantics', 'Move semantics and borrowing', '§4.1–4.2', 'Follow ownership through a call, choose a borrow instead of a move, and make mutation explicit.'],
  ['07_structs', 'Structs and methods', '§5.1, §5.3', 'Name a data shape, attach behaviour with `impl`, and derive the traits the tests require.'],
  ['08_enums', 'Enums and matching', '§6, §19.3', 'Model alternatives with an enum, define variants with data, and make every match exhaustive.'],
  ['09_strings', 'Strings and string slices', '§8.2', 'Distinguish owned text from borrowed views and choose the parameter type that accepts both.'],
  ['10_modules', 'Modules and paths', '§7', 'Organize items, expose the minimum API, and bring a path into scope without guessing.'],
  ['11_hashmaps', 'Hash maps and entries', '§8.3', 'Count, update, and aggregate keyed data. Use the entry API when presence and mutation are one decision.'],
  ['12_options', 'Option and absence', '§10.1', 'Represent missing data explicitly, then handle it with `match`, `if let`, or combinators.'],
  ['13_error_handling', 'Results and custom errors', '§9', 'Make failure a value, propagate it with `?`, and define the error type callers actually need.'],
  ['14_generics', 'Generic functions and types', '§10', 'Write one implementation over a family of types, with enough bounds to make the operation meaningful.'],
  ['15_traits', 'Traits and shared behaviour', '§10.2', 'Describe behaviour in a trait, implement it for a type, and use a bound instead of naming concrete types.'],
  ['16_lifetimes', 'Lifetime relationships', '§10.3', 'Read a lifetime as a relationship between references, not a timer. Annotate only when the relationship needs naming.'],
  ['17_tests', 'Tests as executable evidence', '§11.1', 'Write assertions that fail for the right reason and keep test modules close to the code they describe.'],
  ['18_iterators', 'Iterator chains', '§13.2–4', 'Move from manual indexes to adapters and consumers, and let the type of the collection drive the chain.'],
  ['19_smart_pointers', 'Smart pointers and sharing', '§15, §16.3', 'Choose `Box`, `Rc`, `Arc`, or `Cow` from the ownership problem rather than from the type name.'],
  ['20_threads', 'Threads and channels', '§16.1–3', 'Spawn work, join it, and send values between threads without fighting ownership.'],
  ['21_macros', 'Declarative macros', '§20.5', 'Match syntax, expand to ordinary Rust, and create a macro only when a function cannot express the call site.'],
  ['22_clippy', 'Clippy and idiomatic repairs', 'Appendix D', 'Read a lint as a smaller, clearer version of the same logic. The source is shown here; this reader does not invoke Clippy.'],
  ['23_conversions', 'Conversions: From, Into, TryFrom', 'n/a', 'Make a conversion total with `From`, fallible with `TryFrom`, and explicit with `as` only when the loss is understood.'],
  ['quizzes', 'Rustlings quizzes', 'Chapters 3–10', 'The three upstream quizzes, ported as editor labs. Each one combines ideas from the preceding sections.']
];

const topicByFolder = new Map(topics.map(([folder, title, book, blurb]) => [folder, {folder, title, book, blurb}]));

function testFunctions(source) {
  const pattern = /#\[test\]\s*((?:#\[[^\]]+\]\s*)*)fn\s+([A-Za-z_]\w*)\s*\(/g;
  return [...source.matchAll(pattern)].map(match => ({
    name: match[2],
    shouldPanic: /#\[should_panic[^\]]*\]/.test(match[1])
  }));
}

function transformTests(source) {
  const tests = testFunctions(source);
  const module = source.match(/#\[cfg\(test\)\]\s*mod\s+([A-Za-z_]\w*)\s*\{/);
  if (!tests.length || !module) return null;
  const moduleName = module[1];
  let out = source
    .replace(/#\[cfg\(test\)\]\s*/g, '')
    .replace(/#\[test\]\s*/g, '')
    .replace(/#\[should_panic[^\]]*\]\s*/g, '')
    .replace(/#\[ignore[^\]]*\]\s*/g, '')
    .replace(/\bfn\s+main\s*\(/g, 'fn __cf_original_main(');
  const calls = tests.map(test => test.shouldPanic
    ? `        assert!(std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${test.name}())).is_err(), "${test.name} should panic");`
    : `        let _ = ${test.name}();`
  ).join('\n');
  const runner = `mod ${moduleName} {\n    pub fn __cf_run_all() {\n${calls}\n    }\n`;
  const first = out.search(new RegExp(`mod\\s+${moduleName}\\s*\\{`));
  out = out.slice(0, first) + runner + out.slice(first + `mod ${moduleName} {`.length);
  out += `\nfn main() {\n    ${moduleName}::__cf_run_all();\n    println!("${marker}");\n}\n`;
  return {source: out, tests: tests.length, kind: 'test'};
}

function transformMain(source) {
  const original = source;
  const out = source.replace(/\bfn\s+main\s*\(/g, 'fn __cf_original_main(')
    + `\nfn main() {\n    __cf_original_main();\n    println!("${marker}");\n}\n`;
  return {source: out, tests: 0, kind: 'main', original};
}

function parseHints(text) {
  const hints = new Map();
  for (const block of text.split('[[exercises]]').slice(1)) {
    const name = block.match(/\bname\s*=\s*"([^"]+)"/)?.[1];
    const dir = block.match(/\bdir\s*=\s*"([^"]+)"/)?.[1];
    const hint = block.match(/\bhint\s*=\s*"""([\s\S]*?)"""/)?.[1]?.trim()
      ?? block.match(/\bhint\s*=\s*"([^"]*)"/)?.[1]?.trim();
    if (name && dir) hints.set(dir + '/' + name, hint || '');
  }
  return hints;
}

// The 6.5.0 exercise files use short names for these folders while info.toml
// still uses the numbered names. The mapping is semantic, not positional.
const hintAliases = {
  '19_smart_pointers/box1': '19_smart_pointers/smart_pointers1',
  '19_smart_pointers/rc1': '19_smart_pointers/smart_pointers2',
  '19_smart_pointers/arc1': '19_smart_pointers/smart_pointers3',
  '19_smart_pointers/cow1': '19_smart_pointers/smart_pointers4',
  '23_conversions/using_as': '23_conversions/conversions1',
  '23_conversions/from_str': '23_conversions/conversions3',
  '23_conversions/try_from_into': '23_conversions/conversions4',
  '23_conversions/as_ref_mut': '23_conversions/conversions5'
};

const authoredHints = {
  '23_conversions/from_into': 'Split the input on commas, require exactly a name and an age, reject an empty name or extra fields, and fall back to Person::default() when the age is not a u8.'
};

async function walk(directory) {
  const entries = [];
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) entries.push(...await walk(path));
    else if (entry.name.endsWith('.rs')) entries.push(path);
  }
  return entries;
}

let infoText = '';
for (const candidate of [join(sourceRoot, 'info.toml'), join(sourceRoot, '..', 'info.toml')]) {
  try { infoText = await readFile(candidate, 'utf8'); break; } catch {}
}
if (!infoText) {
  throw new Error(`Could not read the upstream info.toml beside ${sourceRoot}. Pass the extracted Rustlings directory or keep .cache/rustlings/info.toml.`);
}
const hints = parseHints(infoText);
const exerciseFiles = (await walk(join(sourceRoot, 'exercises'))).sort();
const exercises = [];
const topicRows = new Map(topics.map(([folder, title, book, blurb]) => [folder, {id: folder.replace(/^\d+_/, '').replaceAll('_', '-'), folder, title, book, blurb, exercises: []}]));

for (const exercisePath of exerciseFiles) {
  const relativePath = relative(join(sourceRoot, 'exercises'), exercisePath).replaceAll('\\', '/');
  const [folder, file] = relativePath.split('/');
  const name = file.replace(/\.rs$/, '');
  const solutionPath = join(sourceRoot, 'solutions', relativePath);
  const starter = await readFile(exercisePath, 'utf8');
  const solution = await readFile(solutionPath, 'utf8');
  let starterPort;
  let solutionPort;
  if (folder === '22_clippy') {
    starterPort = {kind: 'source', source: starter, tests: 0};
    solutionPort = {kind: 'source', source: solution, tests: 0};
  } else {
    starterPort = transformTests(starter) || transformMain(starter);
    solutionPort = transformTests(solution) || transformMain(solution);
  }
  const hintKey = relativePath.replace(/\.rs$/, '');
  const exercise = {
    name,
    file: relativePath,
    kind: solutionPort.kind,
    tests: solutionPort.tests,
    starter: starterPort.source,
    solution: solutionPort.source,
    hint: hints.get(hintKey) || hints.get(hintAliases[hintKey]) || authoredHints[hintKey] || 'Read the TODO and the compiler message, make the smallest change, then run it again.',
    original: starter
  };
  exercises.push(exercise);
  topicRows.get(folder)?.exercises.push(exercise);
}

const outputTopics = [...topicRows.values()].map(topic => ({
  ...topic,
  exercises: topic.exercises.map(({original, ...exercise}) => exercise)
}));

const output = `// Generated by tools/port-rustlings.js from rust-lang/rustlings 6.5.0 (MIT).
// Source: https://github.com/rust-lang/rustlings
// The original exercise text and solutions are reproduced under the MIT license.
// See docs/rustlings-rebuilt.md for attribution and port limits.

export const RUSTLINGS_VERSION = '6.5.0';
export const RUSTLINGS_MARKER = ${JSON.stringify(marker)};
export const RUSTLINGS_TOPICS = ${JSON.stringify(outputTopics, null, 2)};
`;
await writeFile(new URL('../app/content/rustlings/original-data.js', import.meta.url), output);
const runnable = exercises.filter(exercise => exercise.kind !== 'source').length;
console.log(`Ported ${exercises.length} Rustlings exercises across ${outputTopics.length} topics (${runnable} runnable, ${exercises.length - runnable} source-only).`);
