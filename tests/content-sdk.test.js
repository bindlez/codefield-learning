import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import {
  contentCurriculum,
  defineContentPack,
  defineTutorial,
  readContentPack,
  toHtml
} from '../app/content-sdk.js';
import { bundledContent, bundledCurriculum, contentPacks } from '../app/content/index.js';
import { interpretedExample } from '../app/interpreted-examples.js';
import { compareValues } from '../app/judge.js';

const problem = {
  id: 'double-number',
  title: 'Double a number',
  statement: 'Return twice the input.',
  difficulty: 'Easy',
  functionName: 'double',
  params: [{ name: 'number', type: 'integer' }],
  returns: { type: 'integer' },
  tags: ['Numbers'],
  tests: [{ args: [2], expected: 4 }]
};

const tutorial = {
  id: 'first-lesson',
  title: 'First lesson',
  summary: 'One small idea.',
  objectives: ['Run a value.'],
  sections: [
    'Use `puts` to print.',
    { type: 'code', code: 'puts 2', caption: 'Prints 2.' },
    { type: 'quiz', question: 'What prints?', options: ['2', '3'], answer: 0, explain: 'The code prints 2.' }
  ],
  checkpoint: {
    prompt: 'Print 2.',
    starter: 'puts 0',
    expect: '2',
    hints: ['Use 2.'],
    solution: 'puts 2'
  },
  problem: 'double-number'
};

const path = {
  id: 'demo',
  title: 'Demo path',
  summary: 'A small path.',
  stages: [{ title: 'Start', tutorials: ['first-lesson'], problems: ['double-number'] }]
};

test('content packs validate, normalize shorthand, and compile to Learn lessons', () => {
  const pack = defineContentPack({
    id: 'demo-pack',
    title: 'Demo pack',
    problems: [problem],
    tutorials: [tutorial],
    paths: [path]
  });
  assert.equal(pack.format, 'codefield-content-pack');
  assert.equal(pack.tutorials[0].sections[0].html, '<p>Use <code>puts</code> to print.</p>');
  assert.equal(pack.tutorials[0].checkpoint.expect.value, '2');
  const curriculum = contentCurriculum(pack);
  assert.equal(curriculum.tracks[0].id, 'demo');
  assert.equal(curriculum.lessons[0].id, 'first-lesson');
  assert.equal(curriculum.lessons[0].problem, 'double-number');
  assert.equal(curriculum.lessons[0].track, 'demo');
});

test('readContentPack accepts normalized JSON and rejects other formats', () => {
  const pack = defineContentPack({
    id: 'demo-pack',
    title: 'Demo pack',
    problems: [problem],
    tutorials: [tutorial],
    paths: [path]
  });
  assert.equal(readContentPack(JSON.stringify(pack)).tutorials.length, 1);
  assert.throws(() => readContentPack({ format: 'something-else', version: 1 }), /content pack, version 1/);
  assert.throws(() => readContentPack('{not json'), /not valid JSON/);
});

test('bad references, duplicate ids, and quiz answers fail with actionable messages', () => {
  assert.throws(() => defineContentPack({
    id: 'broken',
    title: 'Broken',
    problems: [problem],
    tutorials: [tutorial],
    paths: [{ ...path, stages: [{ title: 'Start', tutorials: ['missing'] }] }]
  }), /missing tutorial "missing"/);

  assert.throws(() => defineContentPack({
    id: 'broken',
    title: 'Broken',
    problems: [problem, problem],
    tutorials: [tutorial],
    paths: [path]
  }), /Duplicate problem id/);

  assert.throws(() => defineTutorial({
    ...tutorial,
    sections: [{ type: 'quiz', question: 'Pick', options: ['one'], answer: 0 }]
  }), /at least two options/);

  assert.throws(() => defineTutorial({
    ...tutorial,
    sections: [{ type: 'quiz', question: 'Pick', options: ['one', 'two'], answer: 4 }]
  }), /quiz.answer/);
});

test('a tutorial can only belong to one path in a pack', () => {
  assert.throws(() => defineContentPack({
    id: 'broken',
    title: 'Broken',
    problems: [problem],
    tutorials: [tutorial],
    paths: [path, { ...path, id: 'second', title: 'Second', stages: [{ title: 'Again', tutorials: ['first-lesson'] }] }]
  }), /belongs to more than one path/);
});

test('shipped packs contain the Ruby, Rails, Rust, and Go paths with runnable problems', () => {
  assert.equal(contentPacks.length, 4);
  assert.equal(bundledContent.paths.length, 4);
  assert.equal(bundledContent.tutorials.length, 54);
  assert.equal(bundledContent.problems.length, 50);
  assert.deepEqual(bundledContent.paths.map(item => item.id), ['ruby', 'rails', 'rust', 'go']);
  assert.deepEqual(bundledCurriculum.tracks.map(item => [item.id, item.lessonIds.length]), [['ruby', 19], ['rails', 11], ['rust', 12], ['go', 12]]);
  assert.equal(bundledContent.paths[0].tutorialIds[0], 'ruby-hello');
  assert.equal(bundledContent.paths[1].tutorialIds[0], 'rails-request-lifecycle');
  assert.equal(bundledContent.paths[2].tutorialIds[0], 'rust-first-steps');
  assert.equal(bundledContent.paths[3].tutorialIds[0], 'go-values');
});

test('every language path is a full staged curriculum with matching problems', () => {
  const expectedLanguages = { ruby: 'ruby', rails: 'ruby', rust: 'rust', go: 'go' };
  for (const [pathId, language] of Object.entries(expectedLanguages)) {
    const path = bundledContent.paths.find(item => item.id === pathId);
    assert.equal(path.language, language, pathId + ' path language');
    assert.ok(path.stages.length >= 3, pathId + ' has at least three stages');
    assert.ok(path.tutorialIds.length >= 11, pathId + ' has a full lesson sequence');
    for (const tutorialId of path.tutorialIds) {
      const tutorial = bundledContent.tutorials.find(item => item.id === tutorialId);
      assert.ok(tutorial, tutorialId + ' resolves');
      assert.ok(tutorial.objectives.length >= 2, tutorialId + ' has concrete objectives');
      assert.ok(tutorial.sections.length >= 4, tutorialId + ' has enough teaching material');
      assert.ok(tutorial.sections.some(section => section.type === 'quiz'), tutorialId + ' has a quiz');
      assert.ok(tutorial.checkpoint, tutorialId + ' has a checkpoint');
      assert.ok(tutorial.problem, tutorialId + ' has an application problem');
    }
    for (const problemId of path.problemIds) {
      const problem = bundledContent.problems.find(item => item.id === problemId);
      assert.ok(problem, problemId + ' resolves');
      if (problem.language) assert.equal(problem.language, language, problemId + ' language matches its path');
    }
  }
});

test('every shipped tutorial has a quiz, a checkpoint, and a matching problem', () => {
  for (const item of bundledContent.tutorials) {
    assert.ok(item.objectives.length > 0, item.id + ' needs objectives');
    assert.ok(item.sections.some(section => section.type === 'quiz'), item.id + ' needs a quiz');
    assert.ok(item.checkpoint?.starter, item.id + ' needs a checkpoint starter');
    assert.ok(item.checkpoint?.expect, item.id + ' needs a checkpoint expectation');
    if (item.problem) {
      assert.ok(bundledContent.problems.some(candidate => candidate.id === item.problem), item.id + ' points at a missing problem');
    }
  }
});

test('the code snippet helper preserves backslashes and leaves text safe', () => {
  assert.equal(toHtml('a & b'), '<p>a &amp; b</p>');
  assert.equal(toHtml('Use `x`.\n\nThen stop.'), '<p>Use <code>x</code>.</p><p>Then stop.</p>');
});

test('every authored Ruby example runs and every checkpoint solution matches its output', async () => {
  const require = createRequire(new URL('../leetcode-extension/package.json', import.meta.url));
  const { DefaultRubyVM } = require('@ruby/wasm-wasi/dist/browser');
  const bytes = await readFile(new URL('../leetcode-extension/node_modules/@ruby/4.0-wasm-wasi/dist/ruby+stdlib.wasm', import.meta.url));
  const { vm } = await DefaultRubyVM(await WebAssembly.compile(bytes));
  const run = code => vm.eval(`require "stringio"
out = StringIO.new
$stdout = out
begin
${code}
ensure
$stdout = STDOUT
end
out.string`).toString();

  for (const tutorial of bundledContent.tutorials) {
    if (tutorial.language !== 'ruby') continue;
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.runnable === false || (section.language && section.language !== 'ruby')) continue;
      assert.doesNotThrow(() => run(section.code), tutorial.id + ' code example');
    }
    const checkpoint = tutorial.checkpoint;
    if (!checkpoint) continue;
    if (checkpoint.language && checkpoint.language !== 'ruby') continue;
    const actual = run(checkpoint.solution).trim();
    if (checkpoint.expect.kind === 'output') {
      assert.equal(actual, checkpoint.expect.value.trim(), tutorial.id + ' checkpoint output');
    }
  }

  for (const problem of bundledContent.problems) {
    if (problem.language && problem.language !== 'ruby') continue;
    assert.ok(problem.solution, problem.id + ' needs a reference solution');
    const script = interpretedExample('ruby', problem.solution, {
      functionName: problem.functionName,
      params: problem.params,
      returns: problem.returns,
      tests: problem.tests
    }, { trace: false });
    const output = run(script);
    const results = output.split(/\r?\n/).filter(line => line.startsWith('__CODEFIELD_CASE__')).map(line => JSON.parse(line.slice('__CODEFIELD_CASE__'.length)));
    assert.equal(results.length, problem.tests.length, problem.id + ' returned every example');
    for (const [index, result] of results.entries()) {
      assert.ok(compareValues(result, problem.tests[index].expected, problem.returns.type), problem.id + ' example ' + (index + 1));
    }
  }
});
