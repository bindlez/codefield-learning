import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { bundledContent } from '../app/content/index.js';
import { compiledScript } from '../app/compiled-practice.js';
import { goScript } from '../app/go-practice.js';
import { rustProgram } from '../app/rust-snippet.js';
import { problemStarter } from '../app/problem-starter.js';
import { seedDetail } from '../app/catalog.js';
import { compareValues } from '../app/judge.js';

const hasRust = spawnSync('rustc', ['--version'], { encoding: 'utf8', windowsHide: true }).status === 0;
const hasGo = spawnSync('go', ['version'], { encoding: 'utf8', windowsHide: true }).status === 0;

function execute(source, language) {
  const directory = mkdtempSync(join(tmpdir(), 'codefield-path-'));
  const run = (command, args) => spawnSync(command, args, {
    cwd: directory,
    encoding: 'utf8',
    timeout: 60000,
    windowsHide: true
  });
  try {
    if (language === 'rust') {
      writeFileSync(join(directory, 'main.rs'), source);
      const build = run('rustc', ['main.rs', '-o', process.platform === 'win32' ? 'main.exe' : 'main']);
      if (build.status !== 0) return { ok: false, output: build.stdout || '', error: build.stderr || 'rustc failed' };
      const result = run(join(directory, process.platform === 'win32' ? 'main.exe' : 'main'), []);
      return { ok: result.status === 0, output: result.stdout || '', error: result.stderr || '' };
    }
    writeFileSync(join(directory, 'main.go'), source);
    const result = run('go', ['run', 'main.go']);
    return { ok: result.status === 0, output: result.stdout || '', error: result.stderr || '' };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function planFor(problem) {
  return {
    functionName: problem.functionName,
    params: problem.params,
    returns: problem.returns,
    tests: problem.tests.map(test => ({ args: test.args, expected: test.expected, known: true }))
  };
}

function markerResults(output) {
  return output.split(/\r?\n/)
    .filter(line => line.startsWith('__CODEFIELD_CASE__'))
    .map(line => JSON.parse(line.slice('__CODEFIELD_CASE__'.length)));
}

test('Rust and Go paths expose matching starters and reference solutions', () => {
  for (const language of ['rust', 'go']) {
    const path = bundledContent.paths.find(item => item.id === language);
    assert.ok(path, language + ' path exists');
    assert.equal(path.language, language);
    for (const problemId of path.problemIds) {
      const problem = bundledContent.problems.find(item => item.id === problemId);
      assert.ok(problem, problemId + ' exists');
      assert.equal(problem.language, language);
      assert.ok(problem.snippets?.[language], problemId + ' has a starter snippet');
      assert.ok(problem.solutions?.[language], problemId + ' has a reference solution');
      const detail = seedDetail(problem);
      assert.equal(detail.snippets[language], problem.snippets[language]);
      assert.equal(detail.solutions[language], problem.solutions[language]);
      assert.equal(problemStarter(detail, planFor(problem), language), problem.snippets[language]);
      const alternative = problemStarter(detail, planFor(problem), 'python');
      assert.notEqual(alternative, problem.snippets[language], problemId + ' does not reuse the wrong-language starter');
    }
  }
});

test('Rust path snippets and checkpoints compile and run', { skip: !hasRust }, () => {
  const path = bundledContent.paths.find(item => item.id === 'rust');
  const tutorials = bundledContent.tutorials.filter(tutorial => path.tutorialIds.includes(tutorial.id));
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.language !== 'rust' || section.runnable === false) continue;
      const result = execute(rustProgram(section.code).code, 'rust');
      assert.ok(result.ok, tutorial.id + ' example\n' + result.error);
    }
    if (tutorial.checkpoint) {
      const result = execute(rustProgram(tutorial.checkpoint.solution).code, 'rust');
      assert.ok(result.ok, tutorial.id + ' checkpoint\n' + result.error);
      assert.equal(result.output.trim(), tutorial.checkpoint.expect.value.trim(), tutorial.id + ' checkpoint output');
    }
  }
});

test('Rust problem solutions pass every test', { skip: !hasRust }, () => {
  const path = bundledContent.paths.find(item => item.id === 'rust');
  for (const problemId of path.problemIds) {
    const problem = bundledContent.problems.find(item => item.id === problemId);
    const plan = planFor(problem);
    const source = compiledScript('rust', problem.solutions.rust, plan);
    assert.ok(source, problemId + ' has a compiled Rust harness');
    const result = execute(source, 'rust');
    assert.ok(result.ok, problemId + ' compile/run\n' + result.error);
    const actual = markerResults(result.output);
    assert.equal(actual.length, plan.tests.length, problemId + ' returned every case');
    for (const [index, expected] of plan.tests.entries()) {
      assert.ok(compareValues(actual[index], expected.expected, plan.returns.type), problemId + ' case ' + (index + 1));
    }
  }
});

test('Go path snippets and checkpoints compile and run', { skip: !hasGo }, () => {
  const path = bundledContent.paths.find(item => item.id === 'go');
  const tutorials = bundledContent.tutorials.filter(tutorial => path.tutorialIds.includes(tutorial.id));
  for (const tutorial of tutorials) {
    for (const section of tutorial.sections) {
      if (section.type !== 'code' || section.language !== 'go' || section.runnable === false) continue;
      const result = execute(section.code, 'go');
      assert.ok(result.ok, tutorial.id + ' example\n' + result.error);
    }
    if (tutorial.checkpoint) {
      const result = execute(tutorial.checkpoint.solution, 'go');
      assert.ok(result.ok, tutorial.id + ' checkpoint\n' + result.error);
      assert.equal(result.output.trim(), tutorial.checkpoint.expect.value.trim(), tutorial.id + ' checkpoint output');
    }
  }
});

test('Go problem solutions pass every test', { skip: !hasGo }, () => {
  const path = bundledContent.paths.find(item => item.id === 'go');
  for (const problemId of path.problemIds) {
    const problem = bundledContent.problems.find(item => item.id === problemId);
    const plan = planFor(problem);
    const source = goScript(problem.solutions.go, plan);
    assert.ok(source, problemId + ' has a compiled Go harness');
    const result = execute(source, 'go');
    assert.ok(result.ok, problemId + ' compile/run\n' + result.error);
    const actual = markerResults(result.output);
    assert.equal(actual.length, plan.tests.length, problemId + ' returned every case');
    for (const [index, expected] of plan.tests.entries()) {
      assert.ok(compareValues(actual[index], expected.expected, plan.returns.type), problemId + ' case ' + (index + 1));
    }
  }
});