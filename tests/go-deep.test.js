import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundledContent } from '../app/content/index.js';
import { seedDetail } from '../app/catalog.js';
import { goScript } from '../app/go-practice.js';
import { compareValues } from '../app/judge.js';

const path = bundledContent.paths.find(item => item.id === 'go-deep');
const tutorials = path.tutorialIds.map(id => bundledContent.tutorials.find(item => item.id === id));
const problems = path.problemIds.map(id => bundledContent.problems.find(item => item.id === id));
const hasGo = spawnSync('go', ['version'], { encoding: 'utf8', windowsHide: true }).status === 0;

function runGo(source, { compileOnly = false } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'cf-go-deep-'));
  try {
    writeFileSync(join(directory, 'main.go'), source);
    const args = compileOnly ? ['build', '-o', process.platform === 'win32' ? 'program.exe' : 'program', 'main.go'] : ['run', 'main.go'];
    const result = spawnSync('go', args, {
      cwd: directory, encoding: 'utf8', timeout: 90000, windowsHide: true
    });
    return { ok: result.status === 0, output: result.stdout || '', error: result.stderr || '' };
  } finally {
    try {
      rmSync(directory, { recursive: true, force: true });
    } catch {
      // Windows can briefly retain a handle on the compiled executable.
    }
  }
}

function markers(output) {
  return output.split(/\r?\n/)
    .filter(line => line.startsWith('__CODEFIELD_CASE__'))
    .map(line => JSON.parse(line.slice('__CODEFIELD_CASE__'.length)));
}

test('Go: The Deep Path is a 36-seminar, 72-problem, six-stage course', () => {
  assert.ok(path, 'go-deep path is registered');
  assert.equal(path.language, 'go');
  assert.equal(path.tutorialIds.length, 36);
  assert.equal(path.problemIds.length, 72);
  assert.equal(new Set(path.tutorialIds).size, 36);
  assert.equal(new Set(path.problemIds).size, 72);
  assert.equal(path.stages.length, 6);
  assert.deepEqual(path.stages.map(stage => stage.tutorials.length), [6, 6, 6, 6, 6, 6]);
  assert.deepEqual(path.stages.map(stage => stage.problems.length), [12, 12, 12, 12, 12, 12]);
  assert.equal(path.stages[0].title, 'Stage 1 · The machine and the model');
  assert.equal(path.stages[5].title, 'Stage 6 · Expert Go and capstone');
  assert.equal(tutorials.reduce((total, tutorial) => total + tutorial.minutes, 0), 4320);

  for (const [index, tutorial] of tutorials.entries()) {
    const label = `seminar ${index + 1} (${tutorial.id})`;
    assert.equal(tutorial.language, 'go', label + ' language');
    assert.equal(tutorial.minutes, 120, label + ' is a 120-minute seminar');
    assert.ok(tutorial.objectives.length >= 3, label + ' has at least three objectives');
    assert.ok(tutorial.sections.length >= 12, label + ' has substantial teaching material');
    assert.equal(tutorial.sections.filter(section => section.type === 'retrieval').length, 1, label + ' has one retrieval card');
    assert.ok(tutorial.sections.filter(section => section.type === 'quiz').length >= 3, label + ' has at least three quizzes');
    assert.equal(tutorial.sections.filter(section => section.type === 'lab').length, 1, label + ' has one Deep Lab');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title === '120-minute seminar'), label + ' has a 120-minute agenda');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title.startsWith('Under the hood')), label + ' has an under-the-hood note');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title.startsWith('From another language')), label + ' compares the idea across languages');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title === 'Book map'), label + ' maps to the Book');
    assert.ok(tutorial.sections.filter(section => section.type === 'code' && section.language === 'go' && section.runnable !== false).length >= 2, label + ' has at least two runnable Go examples');
    assert.ok(tutorial.sections.some(section => section.type === 'code' && (section.label === 'Does not compile' || section.label === 'Fails at run time')), label + ' shows a deliberate failure');
    assert.ok(tutorial.checkpoint?.starter, label + ' has a checkpoint starter');
    assert.ok(tutorial.checkpoint?.solution, label + ' has a checkpoint solution');
    assert.notEqual(tutorial.checkpoint.starter, tutorial.checkpoint.solution, label + ' checkpoint starter is genuinely unfinished');
    const practiceLab = tutorial.sections.find(section => section.type === 'lab');
    assert.notEqual(practiceLab.starter, practiceLab.solution, label + ' lab starter is genuinely unfinished');
    assert.ok(tutorial.problem, label + ' links a graded problem');
    assert.ok(problems.some(problem => problem.id === tutorial.problem), label + ' problem resolves');
  }

  for (const problem of problems) {
    assert.equal(problem.language, 'go', problem.id + ' language');
    assert.ok(problem.tests.length >= 3, problem.id + ' has at least three examples');
    assert.ok(problem.snippets?.go, problem.id + ' has a starter');
    assert.ok(problem.solutions?.go, problem.id + ' has a reference solution');
    assert.doesNotMatch(problem.statement, /<(?:value|column|text|expression)>/i, problem.id + ' must escape literal angle-bracket placeholders');
    const firstExample = problem.examples?.[0]?.input?.trim() || '';
    const exampleName = firstExample.match(/^([A-Za-z_]\w*)\s*=/)?.[1];
    if (exampleName) assert.equal(exampleName, problem.params?.[0]?.name, problem.id + ' first example names its first parameter');
  }
});

test('quiz answer positions are balanced across the course', () => {
  const counts = new Map();
  let total = 0;
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'quiz') continue;
      counts.set(section.answer, (counts.get(section.answer) || 0) + 1);
      total += 1;
    }
  }
  assert.ok(total >= 100, 'the course has a substantial quiz bank');
  const largest = Math.max(...counts.values());
  assert.ok(largest / total <= 0.6, `one answer position holds ${largest}/${total} quizzes`);
});

test('every Go: The Deep Path problem opens through the Practice seed detail', () => {
  for (const problem of problems) {
    const detail = seedDetail(problem);
    assert.equal(detail.slug, problem.id, problem.id + ' resolves by slug');
    assert.equal(detail.snippets.go, problem.snippets.go, problem.id + ' shows its Go starter');
    assert.equal(detail.solutions.go, problem.solutions.go, problem.id + ' keeps its reference solution');
    assert.equal(detail.language, 'go', problem.id + ' opens in Go');
  }
});

test('every "Does not compile" Go Deep example fails to compile', { skip: !hasGo }, () => {
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.label !== 'Does not compile') continue;
      const result = runGo(section.code);
      assert.equal(result.ok, false, tutorial.id + ' was expected to fail compilation');
      assert.match(section.caption, /compile error|runtime panic|prints false|This compiles/i, tutorial.id + ' explains the failure');
    }
  }
});

test('every "Fails at run time" Go Deep example panics for the stated reason', { skip: !hasGo }, () => {
  let checked = 0;
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.label !== 'Fails at run time') continue;
      checked += 1;
      const result = runGo(section.code);
      assert.equal(result.ok, false, tutorial.id + ' was expected to fail at run time');
      assert.match(section.caption, /runtime panic/i, tutorial.id + ' explains the runtime failure');
    }
  }
  assert.ok(checked >= 3, 'the course includes genuine runtime traps');
});

test('every runnable Go Deep example, lab, and checkpoint compiles and produces the promised output', { skip: !hasGo }, () => {
  const checked = new Set();
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.language !== 'go' || section.runnable === false) continue;
      if (checked.has(section.code)) continue;
      checked.add(section.code);
      const result = runGo(section.code);
      assert.ok(result.ok, tutorial.id + ' example\n' + result.error);
    }

    const checkpoint = tutorial.checkpoint;
    const checkpointResult = runGo(checkpoint.solution);
    assert.ok(checkpointResult.ok, tutorial.id + ' checkpoint\n' + checkpointResult.error);
    if (checkpoint.expect.kind === 'output') {
      assert.equal(checkpointResult.output.trim(), checkpoint.expect.value.trim(), tutorial.id + ' checkpoint output');
    }

    const lab = tutorial.sections.find(section => section.type === 'lab');
    const labResult = runGo(lab.solution);
    assert.ok(labResult.ok, tutorial.id + ' lab\n' + labResult.error);
    assert.equal(labResult.output.trim(), lab.expected.trim(), tutorial.id + ' lab output');
  }
});

test('Deep Path starters carry topic-specific scaffolding, not just a blank main', () => {
  let scaffolded = 0;
  for (const tutorial of tutorials) {
    for (const starter of [tutorial.checkpoint.starter, tutorial.sections.find(section => section.type === 'lab').starter]) {
      const [declarations, main] = starter.split('func main()');
      const setup = (main || '').split('// TODO')[0];
      if (/\b(type|func)\s+\w+/.test(declarations) || /:=|\bvar\s|\bconst\s/.test(setup)) scaffolded += 1;
    }
  }
  assert.ok(scaffolded >= 45, `only ${scaffolded}/72 starters provide a topic-specific declaration or setup`);
});

test('every Deep Path checkpoint and lab starter compiles before the learner touches it', { skip: !hasGo }, () => {
  for (const tutorial of tutorials) {
    const checkpointResult = runGo(tutorial.checkpoint.starter, { compileOnly: true });
    assert.ok(checkpointResult.ok, tutorial.id + ' checkpoint starter\n' + checkpointResult.error);
    const lab = tutorial.sections.find(section => section.type === 'lab');
    const labResult = runGo(lab.starter, { compileOnly: true });
    assert.ok(labResult.ok, tutorial.id + ' lab starter\n' + labResult.error);
  }
});

test('the Deep Path capstone project passes its own Go tests', { skip: !hasGo }, () => {
  const project = join(process.cwd(), 'examples', 'go-deep-capstone');
  const result = spawnSync('go', ['test', './...'], {
    cwd: project, encoding: 'utf8', timeout: 120000, windowsHide: true
  });
  assert.equal(result.status, 0, (result.stdout || '') + (result.stderr || ''));
  assert.match(result.stdout, /ok\s+example\.com\/go-deep-capstone\/internal\/user/);
});

test('every Deep Path problem starter compiles before the learner touches it', { skip: !hasGo }, () => {
  for (const problem of problems) {
    const source = 'package main\n\n' + problem.snippets.go + '\n\nfunc main() {}\n';
    const result = runGo(source, { compileOnly: true });
    assert.ok(result.ok, problem.id + ' starter\n' + result.error);
  }
});

test('every Deep Path problem passes every example through the Go harness', { skip: !hasGo }, () => {
  for (const problem of problems) {
    const plan = {
      functionName: problem.functionName,
      params: problem.params,
      returns: problem.returns,
      tests: problem.tests.map(test => ({ args: test.args, expected: test.expected, known: true }))
    };
    const source = goScript(problem.solutions.go, plan);
    assert.ok(source, problem.id + ' has a compiled Go harness');
    const result = runGo(source);
    assert.ok(result.ok, problem.id + ' compile/run\n' + result.error);
    const actual = markers(result.output);
    assert.equal(actual.length, plan.tests.length, problem.id + ' returned every example');
    for (const [index, expected] of plan.tests.entries()) {
      assert.ok(compareValues(actual[index], expected.expected, plan.returns.type), problem.id + ' example ' + (index + 1));
    }
  }
});
