import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { defineContentPack } from '../app/content-sdk.js';
import { forgePack, forgeProblems, forgeTrail } from '../app/content/forge-path.js';
import { contentPaths } from '../app/content/path-index.js';
import {
  defineGuidedTrail,
  forgeContentPack,
  forgeOutline,
  forgeProblemSet,
  validateGuidedTrail
} from '../sdk/problem-forge/index.js';

test('the Problem Forge validates a five-stage trail and every runnable solution', () => {
  assert.equal(forgeTrail.stages.length, 5);
  assert.equal(forgeProblems.length, 5);
  assert.equal(new Set(forgeProblems.map(problem => problem.id)).size, 5);
  assert.equal(forgeTrail.minutes, 110);
  assert.deepEqual(forgeOutline(forgeTrail).difficulties, { Easy: 2, Medium: 2, Hard: 1 });

  for (const stage of forgeTrail.stages) {
    const problem = stage.problem;
    const solve = vm.runInNewContext('(' + problem.solution + ')');
    for (const item of problem.tests) {
      const actual = solve(...structuredClone(item.args));
      assert.deepEqual(JSON.parse(JSON.stringify(actual)), item.expected, problem.id);
    }
    assert.equal(stage.lesson.quiz.options.length >= 2, true, problem.id);
    assert.equal(stage.lesson.checkpoint.expected.length > 0, true, problem.id);
  }
});

function consoleOutput(code) {
  const lines = [];
  vm.runInNewContext(code, {
    console: { log: (...values) => lines.push(values.join(' ')) }
  }, { timeout: 1000 });
  return lines.join('\n').trim();
}

test('every guided checkpoint starts unsolved and its reference matches', () => {
  for (const stage of forgeTrail.stages) {
    const checkpoint = stage.lesson.checkpoint;
    assert.notEqual(checkpoint.starter, checkpoint.solution, stage.id);
    assert.notEqual(consoleOutput(checkpoint.starter), checkpoint.expected, stage.id + ' starter must fail');
    assert.equal(consoleOutput(checkpoint.solution), checkpoint.expected, stage.id + ' solution must pass');
  }
});

test('the Content Pack links every stage to its tutorial and problem', () => {
  assert.equal(forgePack.tutorials.length, 5);
  assert.equal(forgePack.paths.length, 1);
  assert.equal(forgePack.paths[0].stages.length, 5);
  assert.equal(forgePack.paths[0].tutorialIds.length, 5);
  assert.equal(forgePack.paths[0].notesFirst, true);
  assert.equal(forgePack.paths[0].catalog, true);
  assert.ok(contentPaths.length >= 1);
  // The catalog now holds several paths, so find the forge line by id
  // instead of assuming it is the first entry.
  const forgePath = contentPaths.find(path => path.id === 'forge-line');
  assert.ok(forgePath, 'the forge line stays in the catalog');
  assert.deepEqual(forgePath.stages.flatMap(stage => stage.slice(2)), forgeProblems.map(problem => problem.id));
  assert.deepEqual(forgePath.lessons, forgePack.paths[0].tutorialIds);
  assert.deepEqual(forgePath.outcomes, forgeTrail.stages.map(stage => stage.goal));
  assert.equal(forgePath.concepts.length, 5);
  assert.match(forgePath.concepts[0], /running value is a promise/);
  assert.equal(forgePath.capstone, forgeTrail.capstone);
  assert.equal(forgePack.paths[0].capstone, forgeTrail.capstone);
  assert.equal(forgePath.stages[0][0], 'Clamp before you count');
  assert.deepEqual(forgePack.paths[0].problemIds, forgeProblems.map(problem => problem.id));

  for (const [index, stage] of forgePack.paths[0].stages.entries()) {
    assert.equal(stage.tutorials.length, 1);
    assert.equal(stage.problems.length, 1);
    const tutorial = forgePack.tutorials.find(item => item.id === stage.tutorials[0]);
    assert.ok(tutorial, stage.tutorials[0]);
    assert.equal(tutorial.problem, stage.problems[0]);
    assert.equal(tutorial.checkpoint.expect.kind, 'output');
    assert.equal(tutorial.objectives[0], forgeTrail.stages[index].goal);
  }

  assert.deepEqual(defineContentPack(forgePack).paths[0].problemIds, forgeProblems.map(problem => problem.id));
});

test('the Forge SDK exports a runnable set and rejects broken trails', () => {
  assert.equal(forgeProblemSet(forgeTrail).length, 5);
  assert.equal(validateGuidedTrail(forgeTrail).ok, true);
  assert.equal(forgeContentPack(forgeTrail).tutorials.length, 5);

  assert.throws(
    () => defineGuidedTrail({ ...forgeTrail, stages: [] }),
    /needs at least one stage/
  );

  assert.throws(
    () => defineGuidedTrail({ ...forgeTrail, stages: [forgeTrail.stages[0], forgeTrail.stages[0]] }),
    /duplicate stage id/
  );

  const brokenQuiz = JSON.parse(JSON.stringify(forgeTrail));
  brokenQuiz.stages[0].lesson.quiz.answer = 99;
  assert.equal(validateGuidedTrail(brokenQuiz).ok, false);
  assert.throws(
    () => defineGuidedTrail(brokenQuiz),
    /quiz\.answer/
  );
});
