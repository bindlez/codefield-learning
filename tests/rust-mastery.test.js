import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundledContent } from '../app/content/index.js';
import { practiceData } from '../app/practice-data.js';
import { compiledScript } from '../app/compiled-practice.js';
import { rustProgram } from '../app/rust-snippet.js';
import { compareValues } from '../app/judge.js';
import { labsByLesson } from '../app/content/rust-mastery/labs.js';

const path = bundledContent.paths.find(item => item.id === 'rust-mastery');
const tutorials = path.tutorialIds.map(id => bundledContent.tutorials.find(item => item.id === id));
const problems = path.problemIds.map(id => bundledContent.problems.find(item => item.id === id));
const hasRust = spawnSync('rustc', ['--version'], { encoding: 'utf8', windowsHide: true }).status === 0;
const executable = process.platform === 'win32' ? 'program.exe' : 'program';

function runRust(source, { execute = true } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'cf-rust-mastery-'));
  try {
    writeFileSync(join(directory, 'main.rs'), source);
    const build = spawnSync('rustc', ['main.rs', '-o', executable], {
      cwd: directory, encoding: 'utf8', timeout: 90000, windowsHide: true
    });
    if (build.status !== 0) return { ok: false, output: build.stdout || '', error: build.stderr || 'rustc failed' };
    if (!execute) return { ok: true, output: '', error: '' };
    const result = spawnSync(join(directory, executable), [], {
      cwd: directory, encoding: 'utf8', timeout: 90000, windowsHide: true
    });
    return { ok: result.status === 0, output: result.stdout || '', error: result.stderr || '' };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function markers(output) {
  return output.split(/\r?\n/)
    .filter(line => line.startsWith('__CODEFIELD_CASE__'))
    .map(line => JSON.parse(line.slice('__CODEFIELD_CASE__'.length)));
}

test('Rust Mastery is a 30-mission, 40-hour course with a lab, a retrieval card, quizzes, and a problem in every mission', () => {
  assert.ok(path, 'rust-mastery path is registered');
  assert.equal(path.language, 'rust');
  assert.equal(path.tutorialIds.length, 30);
  assert.equal(path.problemIds.length, 30);
  assert.equal(new Set(path.tutorialIds).size, 30);
  assert.equal(new Set(path.problemIds).size, 30);
  assert.equal(path.stages.length, 4);
  assert.deepEqual(path.stages.map(stage => stage.tutorials.length), [9, 9, 6, 6]);
  assert.deepEqual(path.stages.map(stage => stage.problems.length), [9, 9, 6, 6]);
  assert.equal(path.stages[0].title, 'Stage 1 · The compiler as a collaborator');
  assert.equal(tutorials.reduce((total, tutorial) => total + tutorial.minutes, 0), 2400);

  for (const [index, tutorial] of tutorials.entries()) {
    const label = 'mission ' + (index + 1) + ' (' + tutorial.id + ')';
    assert.equal(tutorial.language, 'rust', label + ' language');
    assert.equal(tutorial.minutes, 80, label + ' is an 80-minute mission');
    assert.ok(tutorial.objectives.length >= 3, label + ' has at least three objectives');
    assert.ok(tutorial.sections.length >= 10, label + ' has substantial teaching material');
    assert.equal(tutorial.sections.filter(section => section.type === 'retrieval').length, 1, label + ' has one retrieval card');
    assert.ok(tutorial.sections.filter(section => section.type === 'quiz').length >= 2, label + ' has at least two quizzes');
    assert.equal(tutorial.sections.filter(section => section.type === 'lab').length, 1, label + ' has one Book Lab');
    const labIndex = tutorial.sections.findIndex(section => section.type === 'lab');
    const agendaIndex = tutorial.sections.findIndex(section => section.type === 'callout' && section.title === '80-minute mission');
    assert.ok(labIndex < agendaIndex, label + ' places its Book Lab before the mission agenda');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title === '80-minute mission'), label + ' has a mission agenda');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title.startsWith('Under the hood')), label + ' has an under-the-hood note');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title.startsWith('From another language')), label + ' speaks to other languages');
    assert.ok(tutorial.sections.some(section => section.type === 'callout' && section.title === 'Book map'), label + ' maps to the Book');
    assert.ok(tutorial.sections.some(section => section.type === 'code' && section.runnable === false && /compile|error/i.test(section.label || '')), label + ' shows a compiler error');
    assert.ok(tutorial.checkpoint?.starter, label + ' has a checkpoint starter');
    assert.ok(tutorial.checkpoint?.solution, label + ' has a checkpoint solution');
    assert.ok(labsByLesson[tutorial.id], label + ' has lab content');
    assert.ok(tutorial.problem, label + ' links a graded problem');
    assert.ok(problems.some(problem => problem.id === tutorial.problem), label + ' problem resolves');
  }

  assert.deepEqual(Object.keys(labsByLesson).sort(), tutorials.map(tutorial => tutorial.id).sort());

  for (const problem of problems) {
    assert.equal(problem.language, 'rust', problem.id + ' language');
    assert.ok(problem.tests.length >= 3, problem.id + ' has at least three examples');
    assert.ok(problem.snippets?.rust, problem.id + ' has a starter');
    assert.ok(problem.solutions?.rust, problem.id + ' has a reference solution');
  }
});

test('the FFI example links the C abs function and prints 7', () => {
  const lesson = tutorials.find(tutorial => tutorial.id === 'rsm-26-unsafe');
  const ffi = lesson.sections.find(section => section.label === 'FFI');
  assert.ok(ffi, 'the unsafe mission includes an FFI example');
  const result = runRust(ffi.code);
  assert.ok(result.ok, 'FFI example compiles and links\n' + result.error);
  assert.equal(result.output.trim(), '7');
});

test('every Rust Mastery problem opens through the Practice resolver', async () => {
  for (const problem of problems) {
    const detail = await practiceData('problem', { slug: problem.id });
    assert.equal(detail.id, problem.id, problem.id + ' resolves by id');
    assert.equal(detail.slug, problem.id, problem.id + ' resolves by slug');
    assert.equal(detail.snippets.rust, problem.snippets.rust, problem.id + ' shows its Rust starter');
    assert.equal(detail.solutions.rust, problem.solutions.rust, problem.id + ' keeps its reference solution');
    assert.equal(detail.language, 'rust', problem.id + ' opens in Rust');
  }
});

test('read-only Rust examples that need no external crate still compile', { skip: !hasRust }, () => {
  const labels = new Set(['CLI', 'Complete program', 'File I/O', 'Panics at runtime', 'FFI']);
  const checked = new Set();
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.language !== 'rust' || !labels.has(section.label)) continue;
      if (checked.has(section.code)) continue;
      checked.add(section.code);
      const result = runRust(section.code, { execute: false });
      assert.ok(result.ok, tutorial.id + ' ' + section.label + ' example\n' + result.error);
    }
  }
});

test('every "Does not compile" example fails with the diagnostic it advertises', { skip: !hasRust }, () => {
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

test('every Rust Mastery example, checkpoint, and Book Lab compiles and produces the promised output', { skip: !hasRust }, () => {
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
    const result = runRust(checkpointSource);
    assert.ok(result.ok, tutorial.id + ' checkpoint\n' + result.error);
    if (checkpoint.expect.kind === 'output') {
      assert.equal(result.output.trim(), checkpoint.expect.value.trim(), tutorial.id + ' checkpoint output');
    }

    const lab = labsByLesson[tutorial.id];
    const labResult = runRust(rustProgram(lab.solution).code);
    assert.ok(labResult.ok, tutorial.id + ' lab\n' + labResult.error);
    assert.equal(labResult.output.trim(), lab.expected.trim(), tutorial.id + ' lab output');
  }
});

test('every Rust Mastery problem passes every example through the compiled harness', { skip: !hasRust }, () => {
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
