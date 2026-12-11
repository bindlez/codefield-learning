import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundledContent } from '../app/content/index.js';
import { practiceData } from '../app/practice-data.js';
import { compiledScript } from '../app/compiled-practice.js';
import { rustProgram } from '../app/rust-snippet.js';
import { compareValues } from '../app/judge.js';

const path = bundledContent.paths.find(item => item.id === 'rust-deep');
const tutorials = path.tutorialIds.map(id => bundledContent.tutorials.find(item => item.id === id));
const problems = path.problemIds.map(id => bundledContent.problems.find(item => item.id === id));
const hasRust = spawnSync('rustc', ['--version'], { encoding: 'utf8', windowsHide: true }).status === 0;
const hasCargo = spawnSync('cargo', ['--version'], { encoding: 'utf8', windowsHide: true }).status === 0;
const executable = process.platform === 'win32' ? 'program.exe' : 'program';

function runRust(source, { execute = true } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'cf-rust-deep-'));
  try {
    writeFileSync(join(directory, 'main.rs'), source);
    const build = spawnSync('rustc', ['--edition=2021', 'main.rs', '-o', executable], {
      cwd: directory, encoding: 'utf8', timeout: 90000, windowsHide: true
    });
    if (build.status !== 0) return { ok: false, output: build.stdout || '', error: build.stderr || 'rustc failed' };
    if (!execute) return { ok: true, output: '', error: '' };
    const result = spawnSync(join(directory, executable), [], {
      cwd: directory, encoding: 'utf8', timeout: 90000, windowsHide: true
    });
    return { ok: result.status === 0, output: result.stdout || '', error: result.stderr || '' };
  } finally {
    // Windows can keep the compiler output open for a moment after rustc
    // exits. Retry the temp cleanup instead of failing a passing compile.
    rmSync(directory, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
}

function markers(output) {
  return output.split(/\r?\n/)
    .filter(line => line.startsWith('__CODEFIELD_CASE__'))
    .map(line => JSON.parse(line.slice('__CODEFIELD_CASE__'.length)));
}

test('Rust: The Deep Path is a 30-seminar, 48-problem, six-stage course', () => {
  assert.ok(path, 'rust-deep path is registered');
  assert.equal(path.language, 'rust');
  assert.equal(path.tutorialIds.length, 30);
  assert.equal(path.problemIds.length, 48);
  assert.equal(new Set(path.tutorialIds).size, 30);
  assert.equal(new Set(path.problemIds).size, 48);
  assert.equal(path.stages.length, 6);
  assert.deepEqual(path.stages.map(stage => stage.tutorials.length), [5, 5, 5, 5, 5, 5]);
  assert.deepEqual(path.stages.map(stage => stage.problems.length), [8, 8, 8, 8, 8, 8]);
  assert.equal(path.stages[0].title, 'Stage 1 · The machine and the model');
  assert.equal(path.stages[5].title, 'Stage 6 · Capstones');
  assert.equal(tutorials.reduce((total, tutorial) => total + tutorial.minutes, 0), 3425);

  for (const [index, tutorial] of tutorials.entries()) {
    const label = `seminar ${index + 1} (${tutorial.id})`;
    assert.equal(tutorial.language, 'rust', label + ' language');
    assert.ok(tutorial.minutes >= 100, label + ' is a deep seminar');
    assert.ok(tutorial.objectives.length >= 3, label + ' has at least three objectives');
    assert.ok(tutorial.sections.length >= 14, label + ' has substantial teaching material');
    assert.equal(tutorial.sections.filter(section => section.type === 'retrieval').length, 1, label + ' has one retrieval card');
    assert.ok(tutorial.sections.filter(section => section.type === 'quiz').length >= 3, label + ' has at least three quizzes');
    assert.equal(tutorial.sections.filter(section => section.type === 'lab').length, 1, label + ' has one Deep Lab');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title === '90-minute seminar'), label + ' has a seminar agenda');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title.startsWith('Under the hood')), label + ' has an under-the-hood note');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && (section.title.startsWith('From another language') || section.title.startsWith('Design review'))), label + ' compares the idea across languages or reviews its design');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title === 'Book map'), label + ' maps to the Book');
    if (index >= 25) {
      assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title.startsWith('Capstone thread')), label + ' connects to the capstone');
    }
    assert.ok(tutorial.sections.some(section => section.type === 'code' && section.runnable === false && /compile|error/i.test(section.label || '')), label + ' shows a compiler error');
    assert.ok(tutorial.checkpoint?.starter, label + ' has a checkpoint starter');
    assert.ok(tutorial.checkpoint?.solution, label + ' has a checkpoint solution');
    assert.ok(tutorial.problem, label + ' links a graded problem');
    assert.ok(problems.some(problem => problem.id === tutorial.problem), label + ' problem resolves');
  }

  for (const problem of problems) {
    assert.equal(problem.language, 'rust', problem.id + ' language');
    assert.ok(problem.tests.length >= 3, problem.id + ' has at least three examples');
    assert.ok(problem.snippets?.rust, problem.id + ' has a starter');
    assert.ok(problem.solutions?.rust, problem.id + ' has a reference solution');
    assert.doesNotMatch(problem.statement, /<(?:value|column|text|expression)>/i, problem.id + ' must escape literal angle-bracket placeholders');
    const firstExample = problem.examples?.[0]?.input?.trim() || '';
    const exampleName = firstExample.match(/^([A-Za-z_]\w*)\s*=/)?.[1];
    if (exampleName) assert.equal(exampleName, problem.params?.[0]?.name, problem.id + ' first example names its first parameter');
  }
});

test('the shared Stage 6 capstone crate builds and passes its tests', { skip: !hasCargo }, () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const manifest = join(root, 'examples', 'rust-deep-capstone', 'Cargo.toml');
  const result = spawnSync('cargo', ['test', '--quiet', '--manifest-path', manifest], {
    encoding: 'utf8', timeout: 120000, windowsHide: true
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('every Rust: The Deep Path problem opens through the Practice resolver', async () => {
  for (const problem of problems) {
    const detail = await practiceData('problem', { slug: problem.id });
    assert.equal(detail.id, problem.id, problem.id + ' resolves by id');
    assert.equal(detail.slug, problem.id, problem.id + ' resolves by slug');
    assert.equal(detail.snippets.rust, problem.snippets.rust, problem.id + ' shows its Rust starter');
    assert.equal(detail.solutions.rust, problem.solutions.rust, problem.id + ' keeps its reference solution');
    assert.equal(detail.language, 'rust', problem.id + ' opens in Rust');
  }
});

test('every "Does not compile" Deep Path example fails with the advertised diagnostic', { skip: !hasRust }, () => {
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.label !== 'Does not compile') continue;
      const result = runRust(section.code);
      assert.equal(result.ok, false, tutorial.id + ' was expected to fail compilation');
      const code = (section.caption.match(/error\[(E\d{4})\]/) || [])[1];
      if (code) assert.match(result.error, new RegExp(code), tutorial.id + ' advertises ' + code + '\n' + result.error);
    }
  }
});

test('every runnable Deep Path example, lab, and checkpoint compiles and produces the promised output', { skip: !hasRust }, () => {
  const checked = new Set();
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.language !== 'rust' || section.runnable === false) continue;
      const source = rustProgram(section.code).code;
      if (checked.has(source)) continue;
      checked.add(source);
      const result = runRust(source);
      assert.ok(result.ok, tutorial.id + ' example\n' + result.error);
    }

    const checkpoint = tutorial.checkpoint;
    const checkpointSource = rustProgram(checkpoint.solution).code;
    const checkpointResult = runRust(checkpointSource);
    assert.ok(checkpointResult.ok, tutorial.id + ' checkpoint\n' + checkpointResult.error);
    if (checkpoint.expect.kind === 'output') {
      assert.equal(checkpointResult.output.trim(), checkpoint.expect.value.trim(), tutorial.id + ' checkpoint output');
    }

    const lab = tutorial.sections.find(section => section.type === 'lab');
    const labResult = runRust(rustProgram(lab.solution).code);
    assert.ok(labResult.ok, tutorial.id + ' lab\n' + labResult.error);
    assert.equal(labResult.output.trim(), lab.expected.trim(), tutorial.id + ' lab output');
  }
});

test('every Deep Path problem starter compiles before the learner touches it', { skip: !hasRust }, () => {
  for (const problem of problems) {
    const result = runRust(`struct Solution;\n${problem.snippets.rust}\nfn main() {}`, { execute: false });
    assert.ok(result.ok, problem.id + ' starter\n' + result.error);
  }
});

test('every Deep Path problem passes every example through the compiled harness', { skip: !hasRust }, () => {
  for (const problem of problems) {
    const plan = {
      functionName: problem.functionName,
      params: problem.params,
      returns: problem.returns,
      tests: problem.tests.map(test => ({ args: test.args, expected: test.expected, known: true }))
    };
    const source = compiledScript('rust', problem.solutions.rust, plan);
    assert.ok(source, problem.id + ' has a compiled Rust harness');
    const result = runRust(source);
    assert.ok(result.ok, problem.id + ' compile/run\n' + result.error);
    const actual = markers(result.output);
    assert.equal(actual.length, plan.tests.length, problem.id + ' returned every example');
    for (const [index, expected] of plan.tests.entries()) {
      assert.ok(compareValues(actual[index], expected.expected, plan.returns.type), problem.id + ' example ' + (index + 1));
    }
  }
});
