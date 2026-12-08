import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  LearningPackError,
  createLearningPackDraft,
  defineLearningPack,
  exportLearningPack,
  learningPackOutline,
  learningPackStats,
  mergeLearningPacks,
  readLearningPack,
  toSlug,
  validateLearningPack
} from '../sdk/learning-pack/index.js';
import {
  fromContentPack,
  fromProblemPack,
  readAnyLearningPack,
  toContentPack,
  toProblemPack
} from '../app/learning-pack.js';
import { contentCurriculum, defineContentPack } from '../app/content-sdk.js';
import { contentPacks } from '../app/content/index.js';
import { makeProblemPack } from '../app/problem-sdk.js';
import { parseContentPackDraft, STARTER_CONTENT_PACK } from '../app/content-pack-editor.js';

const examplePath = new URL('../examples/learning-packs/python-arrays.learning-pack.json', import.meta.url);
const example = JSON.parse(readFileSync(examplePath, 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));

function minimalProblem(overrides = {}) {
  return {
    id: 'double-number',
    title: 'Double a number',
    statement: 'Return twice the input.',
    difficulty: 'Easy',
    functionName: 'double',
    params: [{ name: 'number', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Numbers'],
    tests: [{ args: [2], expected: 4 }],
    ...overrides
  };
}

function minimalTutorial(overrides = {}) {
  return {
    id: 'first-lesson',
    title: 'First lesson',
    summary: 'One small idea.',
    objectives: ['Run one value.'],
    sections: ['Use `print` to show a value.'],
    checkpoint: false,
    ...overrides
  };
}

function minimalPack(overrides = {}) {
  return {
    id: 'mini-pack',
    title: 'Mini pack',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem()],
    paths: [],
    ...overrides
  };
}

test('the example pack validates, normalizes, and round-trips through JSON', () => {
  const pack = readLearningPack(example);
  assert.equal(pack.format, 'open-learning-pack');
  assert.equal(pack.version, 1);
  assert.equal(pack.id, 'python-arrays');
  assert.equal(pack.tutorials.length, 2);
  assert.equal(pack.problems.length, 3);
  assert.equal(pack.problemSets.length, 2);
  assert.equal(pack.glossary.length, 3);
  assert.equal(pack.paths[0].stages.length, 2);
  assert.deepEqual(pack.paths[0].problemIds, ['py-index-of', 'py-running-sum', 'py-max-subarray']);
  assert.equal(pack.tutorials[0].sections[1].type, 'code');
  assert.equal(pack.tutorials[0].sections[4].answer.startsWith('A list of length'), true);
  assert.equal(pack.tutorials[0].sections[5].type, 'lab');
  assert.equal(pack.tutorials[0].sections[5].task, 'Print the first element when the list is not empty, otherwise print `empty`.');

  const stats = learningPackStats(pack);
  assert.deepEqual(stats.languages, ['python']);
  assert.equal(stats.minutes, 55);
  assert.equal(stats.tests, 18);
  assert.equal(stats.problemSets, 2);

  const roundTrip = readLearningPack(exportLearningPack(pack));
  assert.deepEqual(roundTrip, pack);
});

test('tutorial sections normalize text, letter answers, retrieval, and labs', () => {
  const pack = defineLearningPack({
    id: 'sections-pack',
    title: 'Sections',
    tutorials: [minimalTutorial({
      sections: [
        { type: 'prose', text: 'First `value`.' },
        { type: 'code', code: 'print(2)', caption: 'Prints 2.' },
        { type: 'quiz', question: 'Pick two.', options: ['one', 'two'], answer: 'B', explain: 'Two is correct.' },
        { type: 'retrieval', prompt: 'Why?', hint: 'Think.', answer: 'Because `2` is printed.' },
        { type: 'lab', title: 'Lab', task: 'Print 5.', starter: 'print(0)', expected: '5', hints: ['Use 5.'], solution: 'print(5)' }
      ]
    })],
    problems: [minimalProblem()]
  });
  const sections = pack.tutorials[0].sections;
  assert.equal(sections[0].text, 'First `value`.');
  assert.equal(sections[1].language, 'ruby');
  assert.equal(sections[1].runnable, true);
  assert.equal(sections[2].answer, 1);
  assert.equal(sections[3].answer, 'Because `2` is printed.');
  assert.equal(sections[4].task, 'Print 5.');
  assert.equal(sections[4].loot, 'You cleared it. Explain the key line before moving on.');
  assert.equal(sections[4].expected, '5');
});

test('quiz options keep case-distinct choices and reject exact duplicates', () => {
  const pack = defineLearningPack({
    id: 'quiz-pack',
    title: 'Quiz pack',
    tutorials: [minimalTutorial({
      sections: [{ type: 'quiz', question: 'Which is the literal?', options: ['True', 'true'], answer: 0 }]
    })],
    problems: [minimalProblem()]
  });
  assert.deepEqual(pack.tutorials[0].sections[0].options, ['True', 'true']);
  assert.equal(pack.tutorials[0].sections[0].answer, 0);

  const duplicate = validateLearningPack({
    id: 'quiz-pack',
    title: 'Quiz pack',
    tutorials: [minimalTutorial({
      sections: [{ type: 'quiz', question: 'Pick one.', options: ['A', 'A'], answer: 0 }]
    })],
    problems: [minimalProblem()]
  });
  assert.equal(duplicate.ok, false);
  assert.ok(duplicate.issues.some(issue => /duplicates option/.test(issue.message)));
});

test('an empty problem language stays empty and export is idempotent', () => {
  const pack = defineLearningPack({
    id: 'language-pack',
    title: 'Language pack',
    language: 'python',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem({ language: undefined })]
  });
  assert.equal(pack.problems[0].language, '');
  const roundTrip = readLearningPack(exportLearningPack(pack));
  assert.equal(roundTrip.problems[0].language, '');
  assert.deepEqual(roundTrip, pack);
});

test('path problem ids include problems linked from their tutorials', () => {
  const pack = defineLearningPack({
    id: 'tutorial-problem-path',
    title: 'Tutorial problem path',
    tutorials: [minimalTutorial({ problems: ['double-number'] })],
    problems: [minimalProblem()],
    paths: [{
      id: 'path',
      title: 'Path',
      stages: [{ title: 'Stage', tutorials: ['first-lesson'], problems: [], problemSets: [] }]
    }]
  });
  assert.deepEqual(pack.paths[0].problemIds, ['double-number']);
});

test('problems keep examples, constraints, follow-ups, hidden tests, and language solutions', () => {
  const pack = defineLearningPack({
    id: 'problem-pack',
    title: 'Problem pack',
    tutorials: [],
    problems: [minimalProblem({
      language: 'python',
      examples: [{ input: 'number = 2', output: '4', explanation: 'Twice two.' }],
      constraints: ['-1000 <= number <= 1000'],
      hints: ['Multiply by two.'],
      followUps: ['What if the number is a float?'],
      explanation: 'Multiplication distributes over addition.',
      solutions: { python: 'def double(number):\n    return number * 2\n' },
      tests: [
        { args: [2], expected: 4 },
        { args: [-3], expected: -6, hidden: true, name: 'negative' }
      ]
    })],
    problemSets: [{
      id: 'warmup',
      title: 'Warm-up',
      problemIds: ['double-number'],
      timeLimitMinutes: 15,
      passingScore: 70
    }]
  });
  const problem = pack.problems[0];
  assert.equal(problem.difficulty, 'Easy');
  assert.equal(problem.language, 'python');
  assert.equal(problem.examples[0].explanation, 'Twice two.');
  assert.deepEqual(problem.constraints, ['-1000 <= number <= 1000']);
  assert.equal(problem.tests[1].hidden, true);
  assert.equal(problem.tests[1].name, 'negative');
  assert.equal(problem.solutions.python, 'def double(number):\n    return number * 2\n');
  assert.equal(pack.problemSets[0].passingScore, 70);
});

test('bad references, duplicate ids, quizzes, and test arity report useful paths', () => {
  const bad = {
    id: 'broken-pack',
    title: 'Broken pack',
    tutorials: [minimalTutorial({
      id: 'lesson',
      problems: ['missing-problem'],
      prerequisites: ['missing-tutorial'],
      sections: [
        'A paragraph.',
        { type: 'quiz', question: 'Pick', options: ['one', 'two'], answer: 9 }
      ]
    })],
    problems: [minimalProblem({
      id: 'lesson',
      tests: [{ args: [1, 2], expected: 2 }]
    })],
    problemSets: [{ id: 'set', title: 'Set', problemIds: ['missing-set-problem'] }],
    paths: [{
      id: 'path',
      title: 'Path',
      stages: [{ title: 'Stage', tutorials: ['missing-path-tutorial'], problems: [], problemSets: ['missing-set'] }]
    }]
  };
  const result = validateLearningPack(bad);
  assert.equal(result.ok, false);
  assert.ok(result.issues.length >= 6);
  const paths = result.issues.map(issue => issue.path);
  assert.ok(paths.includes('tutorials[0].problems[0]'));
  assert.ok(paths.includes('tutorials[0].prerequisites[0]'));
  assert.ok(paths.includes('tutorials[0].sections[1].answer'));
  assert.ok(paths.includes('problems[0].tests[0].args'));
  assert.ok(paths.includes('problemSets[0].problemIds[0]'));
  assert.ok(paths.some(path => path.startsWith('paths[0].stages')));
  assert.ok(result.issues.some(issue => /duplicates problem id/.test(issue.message)));
});

test('non-JSON test values, duplicate parameters, and text/html ambiguity fail closed', () => {
  const result = validateLearningPack({
    id: 'json-pack',
    title: 'JSON pack',
    tutorials: [minimalTutorial({
      sections: [{ type: 'prose', text: 'One', html: '<p>Two</p>' }]
    })],
    problems: [minimalProblem({
      params: [{ name: 'value', type: 'integer' }, { name: 'value', type: 'integer' }],
      tests: [{ args: [1], expected: () => 1 }]
    })]
  });
  assert.equal(result.ok, false);
  const messages = result.issues.map(issue => `${issue.path}: ${issue.message}`);
  assert.ok(messages.some(message => /either text or html/.test(message)));
  assert.ok(messages.some(message => /duplicates parameter/.test(message)));
  assert.ok(messages.some(message => /JSON-serializable/.test(message)));
});

test('a pack with paths cannot leave a tutorial outside every path', () => {
  const result = validateLearningPack({
    id: 'orphan-pack',
    title: 'Orphan pack',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem()],
    paths: [{
      id: 'practice-only',
      title: 'Practice only',
      stages: [{ title: 'Practice', tutorials: [], problems: ['double-number'], problemSets: [] }]
    }]
  });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some(issue => /is not in any path/.test(issue.message)));
});

test('glossary see-also errors use an indexed path', () => {
  const result = validateLearningPack({
    id: 'glossary-path',
    title: 'Glossary path',
    tutorials: [],
    problems: [],
    glossary: [{ term: 'index', definition: 'A position in a sequence.', seeAlso: ['missing'] }]
  });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some(issue => issue.path === 'glossary[0].seeAlso[0]'));
});

test('prerequisite cycles are rejected instead of becoming an infinite path', () => {
  const result = validateLearningPack({
    id: 'cycle-pack',
    title: 'Cycle pack',
    tutorials: [
      minimalTutorial({ id: 'a', prerequisites: ['b'] }),
      minimalTutorial({ id: 'b', prerequisites: ['a'] })
    ],
    problems: [minimalProblem()]
  });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some(issue => /creates a cycle/.test(issue.message)));
});

test('the Codefield adapter converts a universal pack into a usable Learn curriculum and back', () => {
  const universal = readLearningPack(example);
  const content = toContentPack(universal);
  assert.equal(content.format, 'codefield-content-pack');
  assert.equal(content.version, 1);
  assert.equal(content.problems.length, 3);
  assert.equal(content.tutorials.length, 2);
  assert.equal(
    content.tutorials[0].sections[0].html,
    '<p>A list is ordered. The index is the distance from the front, so <code>values[0]</code> is the first element. When an index is not a valid position, Python raises <code>IndexError</code> instead of returning a default.</p>'
  );
  assert.equal(content.paths[0].stages[0].problems.length, 2);
  assert.equal(content.paths[0].stages[1].problems.length, 3);

  const curriculum = contentCurriculum(content);
  assert.equal(curriculum.tracks[0].id, 'py-arrays');
  assert.deepEqual(curriculum.tracks[0].stages.map(stage => stage.problemSlugs.length), [2, 3]);
  assert.deepEqual(curriculum.lessons.map(lesson => lesson.id), ['py-array-basics', 'py-array-invariants']);

  const back = fromContentPack(content);
  assert.equal(back.tutorials.length, 2);
  assert.equal(back.problems.length, 3);
  assert.equal(back.problemSets.length, 2);
  assert.deepEqual(back.paths[0].problemIds, ['py-index-of', 'py-running-sum', 'py-max-subarray']);
});

test('the Content Pack Maker accepts a universal pack and the legacy starter still works', () => {
  const content = toContentPack(readLearningPack(example));
  const parsedLegacy = parseContentPackDraft(JSON.stringify(content));
  assert.equal(parsedLegacy.tutorials.length, 2);

  const parsedUniversal = parseContentPackDraft(JSON.stringify(example));
  assert.equal(parsedUniversal.format, 'codefield-content-pack');
  assert.equal(parsedUniversal.paths[0].id, 'py-arrays');
  assert.equal(parsedUniversal.tutorials[0].problem, 'py-index-of');

  const rawUniversal = clone(example);
  delete rawUniversal.format;
  delete rawUniversal.version;
  const parsedRaw = parseContentPackDraft(JSON.stringify(rawUniversal));
  assert.equal(parsedRaw.tutorials.length, 2);

  const starter = parseContentPackDraft(JSON.stringify(STARTER_CONTENT_PACK));
  assert.equal(starter.paths[0].id, 'mini');
});

test('a native content stage with duplicate problems still imports as one set', () => {
  const content = defineContentPack({
    id: 'duplicate-stage-pack',
    title: 'Duplicate stage pack',
    problems: [minimalProblem()],
    tutorials: [minimalTutorial({ problem: 'double-number' })],
    paths: [{
      id: 'duplicate-stage',
      title: 'Duplicate stage',
      summary: 'A path with a repeated problem id.',
      stages: [{ title: 'Stage', tutorials: ['first-lesson'], problems: ['double-number', 'double-number'] }]
    }]
  });
  const universal = fromContentPack(content);
  assert.deepEqual(universal.problemSets[0].problemIds, ['double-number']);
  const back = toContentPack(universal);
  assert.deepEqual(back.paths[0].stages[0].problems, ['double-number']);
});

test('practice-only paths stay out of the native content pack instead of crashing it', () => {
  const pack = defineLearningPack({
    id: 'practice-only',
    title: 'Practice only',
    tutorials: [],
    problems: [minimalProblem()],
    problemSets: [{ id: 'set', title: 'Set', problemIds: ['double-number'] }],
    paths: [{
      id: 'practice-path',
      title: 'Practice path',
      stages: [{ title: 'Practice', tutorials: [], problems: ['double-number'], problemSets: ['set'] }]
    }]
  });
  assert.throws(() => toContentPack(pack), /needs at least one tutorial/);
  assert.equal(toProblemPack(pack).problems.length, 1);

  const withTutorial = defineLearningPack({
    id: 'mixed-paths',
    title: 'Mixed paths',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem()],
    paths: [
      {
        id: 'lesson-path',
        title: 'Lesson path',
        stages: [{ title: 'Lesson', tutorials: ['first-lesson'], problems: [], problemSets: [] }]
      },
      {
        id: 'practice-path',
        title: 'Practice path',
        stages: [{ title: 'Practice', tutorials: [], problems: ['double-number'], problemSets: [] }]
      }
    ]
  });
  const content = toContentPack(withTutorial);
  assert.deepEqual(content.paths.map(path => path.id), ['lesson-path']);
  assert.equal(content.problems.length, 1);
});

test('every shipped content pack preserves its stage problem lists through the adapter', () => {
  for (const source of contentPacks) {
    const universal = fromContentPack(source);
    const back = toContentPack(universal);
    const expected = source.paths.map(path => path.stages.map(stage => stage.problems));
    const actual = back.paths.map(path => path.stages.map(stage => stage.problems));
    assert.deepEqual(actual, expected, source.id);
  }
});

test('adapter-generated ids and titles stay inside the format limits', () => {
  const longPath = 'a'.repeat(80);
  const longProblem = 'b'.repeat(80);
  const content = defineContentPack({
    id: longPath,
    title: 'Long ids',
    problems: [minimalProblem({ id: longProblem })],
    tutorials: [minimalTutorial({ id: 'long-tutorial', problem: longProblem })],
    paths: [{
      id: longPath,
      title: 'Long path',
      summary: 'A path with maximum-length ids.',
      stages: [{ title: 'Stage', tutorials: ['long-tutorial'], problems: [longProblem] }]
    }]
  });
  const universal = fromContentPack(content);
  assert.ok(universal.problemSets[0].id.length <= 80);
  const back = toContentPack(universal);
  assert.ok(back.paths[0].id.length <= 80);

  const longTitle = 'T'.repeat(200);
  const problemPack = makeProblemPack([minimalProblem()], { title: longTitle });
  const fromProblems = fromProblemPack(problemPack);
  assert.ok(fromProblems.problemSets[0].title.length <= 200);
  assert.ok(fromProblems.problemSets[0].id.length <= 80);

  const longPack = defineLearningPack({
    id: 'c'.repeat(80),
    title: 'Long pack',
    tutorials: [minimalTutorial()],
    problems: [minimalProblem()]
  });
  const synthesized = toContentPack(longPack);
  assert.ok(synthesized.paths[0].id.length <= 80);
  assert.equal(fromContentPack(synthesized).paths.length, 1);
});

test('native packs outside universal limits get a contextual adapter error', () => {
  const content = defineContentPack({
    id: 'a'.repeat(100),
    title: 'Long native id',
    problems: [minimalProblem()],
    tutorials: [minimalTutorial()],
    paths: [{
      id: 'long-native-path',
      title: 'Long native path',
      summary: 'A native pack with an id outside the universal limit.',
      stages: [{ title: 'Stage', tutorials: ['first-lesson'], problems: ['double-number'] }]
    }]
  });
  assert.throws(
    () => fromContentPack(content),
    /cannot be represented as an Open Learning Pack.*Shorten ids to 80 characters/s
  );

  const problemPack = makeProblemPack([minimalProblem({ id: 'b'.repeat(100) })], { title: 'Long native problem' });
  assert.throws(
    () => fromProblemPack(problemPack),
    /cannot be represented as an Open Learning Pack.*Shorten ids to 80 characters/s
  );
});

test('legacy problem packs become a one-set practice pack and convert back', () => {
  const pack = makeProblemPack([minimalProblem()], { title: 'Warm-ups', description: 'Small problems.' });
  const universal = readAnyLearningPack(pack);
  assert.equal(universal.tutorials.length, 0);
  assert.equal(universal.paths.length, 0);
  assert.equal(universal.problems.length, 1);
  assert.equal(universal.problemSets.length, 1);
  assert.deepEqual(universal.problemSets[0].problemIds, ['double-number']);

  const back = toProblemPack(universal);
  assert.equal(back.format, 'codefield-problem-pack');
  assert.equal(back.title, 'Warm-ups');
  assert.equal(back.problems[0].id, 'double-number');

  const direct = fromProblemPack(pack);
  assert.equal(direct.problemSets.length, 1);
});

test('readAnyLearningPack reports a version mismatch as a version issue', () => {
  assert.throws(
    () => readAnyLearningPack({ ...example, version: 2 }),
    error => error instanceof LearningPackError && error.issues.some(issue => issue.path === 'version')
  );
});

test('readAnyLearningPack accepts legacy content packs and rejects unknown formats', () => {
  const content = toContentPack(readLearningPack(example));
  const universal = readAnyLearningPack(JSON.stringify(content));
  assert.equal(universal.id, 'python-arrays');
  assert.equal(universal.tutorials.length, 2);
  assert.throws(
    () => readAnyLearningPack({ format: 'something-else', version: 1 }),
    /unsupported pack format/
  );
});

test('merge rejects duplicate ids and combines disjoint packs', () => {
  const first = defineLearningPack(minimalPack({ id: 'first-pack', title: 'First' }));
  const second = defineLearningPack(minimalPack({
    id: 'second-pack',
    title: 'Second',
    tutorials: [minimalTutorial({ id: 'second-lesson' })],
    problems: [minimalProblem({ id: 'second-problem' })]
  }));
  const merged = mergeLearningPacks([first, second], { id: 'combined', title: 'Combined' });
  assert.equal(merged.tutorials.length, 2);
  assert.equal(merged.problems.length, 2);
  assert.equal(merged.id, 'combined');

  assert.throws(() => mergeLearningPacks([first, first]), /duplicates tutorial id/);
});

test('drafts, slugs, outline, and readable errors are available to authoring tools', () => {
  const draft = createLearningPackDraft({ title: 'A New Pack', language: 'python' });
  assert.equal(draft.id, 'a-new-pack');
  assert.equal(draft.format, 'open-learning-pack');
  assert.throws(() => defineLearningPack(draft), /needs at least one tutorial/);

  assert.equal(toSlug('Hello, World!'), 'hello-world');
  assert.equal(toSlug('3D arrays'), 'item-3d-arrays');
  assert.match(toSlug(''), /^item-/);
  assert.match(toSlug('', 'Bad Fallback'), /^item-bad-fallback$/);
  assert.throws(() => createLearningPackDraft({ title: 'Bad language', language: 'C++' }), /language must be a lowercase/);

  const outline = learningPackOutline(readLearningPack(example));
  assert.equal(outline.paths[0].stages[0].tutorials[0].id, 'py-array-basics');
  assert.equal(outline.paths[0].stages[0].problemSets[0].problems, 2);

  try {
    defineLearningPack({ id: 'bad pack', title: '' });
    assert.fail('expected a LearningPackError');
  } catch (error) {
    assert.ok(error instanceof LearningPackError);
    assert.ok(error.issues.length >= 2);
    assert.match(error.message, /id: must be a lowercase slug/);
  }
});

test('the CLI help flag exits successfully and prints usage', () => {
  const cli = fileURLToPath(new URL('../tools/learning-pack.js', import.meta.url));
  const output = execFileSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
  assert.match(output, /Usage:/);
  assert.match(output, /open-learning-pack/);
});

test('the CLI validates a real pack file', () => {
  const cli = fileURLToPath(new URL('../tools/learning-pack.js', import.meta.url));
  const output = execFileSync(process.execPath, [cli, 'validate', fileURLToPath(examplePath)], { encoding: 'utf8' });
  assert.match(output, /Python Arrays/);
  assert.match(output, /18 tests/);
});

test('the JSON Schema is valid JSON and describes the six section types', () => {
  const schema = JSON.parse(readFileSync(new URL('../sdk/learning-pack/learning-pack.schema.json', import.meta.url), 'utf8'));
  assert.equal(schema.properties.format.const, 'open-learning-pack');
  assert.equal(schema.$defs.section.oneOf.length, 6);
  assert.equal(schema.$defs.problem.required.includes('tests'), true);
  assert.equal(schema.$defs.path.required.includes('stages'), true);
  for (const section of ['prose', 'callout']) {
    assert.equal(schema.$defs[section].oneOf.length, 2);
    assert.equal(schema.$defs[section].oneOf.every(branch => branch.not?.required?.length === 1), true);
  }
});
