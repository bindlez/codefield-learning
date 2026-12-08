import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { rustlingsPack } from '../app/content/rustlings-path.js';
import { RUSTLINGS_MARKER, RUSTLINGS_TOPICS } from '../app/content/rustlings/original-data.js';
import { comparisonRows, comparisonStages, comparisonSummary, comparisonMissionTitles } from '../app/content/rustlings/comparison.js';

const rebuiltPath = rustlingsPack.paths.find(path => path.id === 'rustlings-rebuilt');
const originalPath = rustlingsPack.paths.find(path => path.id === 'rustlings-original');
const tutorialById = new Map(rustlingsPack.tutorials.map(tutorial => [tutorial.id, tutorial]));

test('the official Rustlings port accounts for every upstream topic and exercise', async () => {
  assert.equal(RUSTLINGS_TOPICS.length, 25);
  assert.equal(RUSTLINGS_TOPICS.reduce((total, topic) => total + topic.exercises.length, 0), 94);
  assert.equal(RUSTLINGS_TOPICS.filter(topic => topic.exercises.some(exercise => exercise.kind === 'source')).length, 1);
  assert.equal(RUSTLINGS_TOPICS.flatMap(topic => topic.exercises).filter(exercise => exercise.kind === 'source').length, 3);
  assert.equal(originalPath.tutorialIds.length, 25);
  assert.equal(tutorialById.size, rustlingsPack.tutorials.length);
  assert.equal(originalPath.catalog, false);

  const labs = originalPath.tutorialIds.flatMap(id => tutorialById.get(id).sections.filter(section => section.type === 'lab'));
  assert.equal(labs.length, 91, 'every runnable upstream exercise is an editor lab');
  for (const lab of labs) {
    assert.equal(lab.match, 'contains', lab.title + ' checks the harness marker');
    assert.equal(lab.expected, RUSTLINGS_MARKER, lab.title + ' keeps the upstream marker');
    assert.ok(lab.starter.length > 0, lab.title + ' has a starter');
    assert.ok(lab.solution.length > 0, lab.title + ' has a solution');
    assert.ok(lab.hints.length > 0, lab.title + ' keeps the upstream hint');
  }
  const upstreamHints = RUSTLINGS_TOPICS.flatMap(topic => topic.exercises);
  assert.equal(upstreamHints.filter(exercise => exercise.hint.startsWith('Read the TODO')).length, 0, 'every upstream hint was imported');
  assert.match(upstreamHints.find(exercise => exercise.file.endsWith('/variables1.rs')).hint, /declaration/i);
  assert.equal(upstreamHints.find(exercise => exercise.file.endsWith('/box1.rs')).hint.includes('Box'), true, 'smart-pointer hints follow the renamed files');
  await access(fileURLToPath(new URL('../app/content/rustlings/RUSTLINGS-LICENSE.txt', import.meta.url)));
  const checkpoints = originalPath.tutorialIds.map(id => tutorialById.get(id).checkpoint);
  assert.equal(checkpoints.length, 25);
  for (const checkpoint of checkpoints) {
    assert.ok(checkpoint?.starter, 'every ported topic has a replay checkpoint');
    assert.ok(checkpoint.expect.kind === 'contains' || checkpoint.expect.kind === 'output', 'checkpoint has a checkable expectation');
  }

  const clippy = tutorialById.get('rlo-22-clippy');
  const sourceBlocks = clippy.sections.filter(section => section.type === 'code' && section.runnable === false);
  assert.equal(sourceBlocks.length, 6, 'all three Clippy starters and solutions are shown');
  assert.ok(clippy.sections.some(section => /does not invoke Clippy/i.test(section.html || section.text || '')), 'the Clippy limit is stated in the lesson');
});

test('Rustlings Rebuilt is a sixteen-mission course with two labs and a transfer problem in every mission', () => {
  assert.equal(rebuiltPath.tutorialIds.length, 16);
  assert.equal(rebuiltPath.catalog, true);
  assert.equal(rebuiltPath.stages.length, 4);
  assert.equal(rebuiltPath.problemIds.length, 16);
  assert.equal(rustlingsPack.problems.length, 16);
  assert.equal(new Set(rebuiltPath.problemIds).size, 16, 'every mission has its own graded problem');
  assert.equal(rebuiltPath.stages.flatMap(stage => stage.problems).length, 16);
  assert.equal(new Set(rebuiltPath.stages.flatMap(stage => stage.problems)).size, 16);
  const shapeProblem = rustlingsPack.problems.find(problem => problem.id === 'rlb-shape-area');
  assert.ok(shapeProblem.tests.some(testCase => testCase.args[0].some(entry => entry.endsWith('junk'))), 'malformed trailing tokens are rejected');

  const labs = [];
  for (const id of rebuiltPath.tutorialIds) {
    const tutorial = tutorialById.get(id);
    const missionLabs = tutorial.sections.filter(section => section.type === 'lab');
    const quizzes = tutorial.sections.filter(section => section.type === 'quiz');
    const retrievals = tutorial.sections.filter(section => section.type === 'retrieval');
    assert.equal(missionLabs.length, 2, id + ' has two labs');
    assert.ok(quizzes.length >= 2, id + ' has at least two quizzes');
    assert.equal(retrievals.length, 1, id + ' has one retrieval card');
    assert.ok(tutorial.sections.some(section => section.type === 'code' && section.runnable === false), id + ' studies a compiler error');
    assert.ok(tutorial.checkpoint?.starter, id + ' has a checkpoint');
    assert.equal(tutorial.checkpoint.expect.kind, 'output', id + ' checkpoint checks exact output');
    assert.ok(tutorial.problem && rustlingsPack.problems.some(problem => problem.id === tutorial.problem), id + ' links a shipped problem');
    assert.ok(rebuiltPath.stages.some(stage => stage.problems.includes(tutorial.problem)), id + ' problem appears in a stage');
    labs.push(...missionLabs);
  }
  assert.equal(labs.length, 32, '32 modern editor labs');
  for (const lab of labs) {
    assert.equal(lab.match, 'exact', lab.title + ' checks exact output');
    assert.ok(lab.expected.length > 0, lab.title + ' has an expected result');
    assert.ok(lab.solution.length > 0, lab.title + ' has a reference solution');
  }
});

test('the comparison page data covers every official topic and resolves both lesson ids', () => {
  assert.equal(comparisonRows.length, 25);
  assert.equal(new Set(comparisonRows.map(row => row.id)).size, 25);
  assert.equal(comparisonRows.reduce((total, row) => total + row.originalCount, 0), 94);
  const stages = new Set(comparisonStages.map(stage => stage.id));
  for (const row of comparisonRows) {
    assert.ok(stages.has(row.stage), row.id + ' has a known stage');
    assert.ok(tutorialById.has(row.originalLesson), row.id + ' original lesson resolves');
    assert.ok(tutorialById.has(row.modernLesson), row.id + ' modern lesson resolves');
    assert.ok(originalPath.tutorialIds.includes(row.originalLesson), row.id + ' original lesson belongs to the port');
    assert.ok(rebuiltPath.tutorialIds.includes(row.modernLesson), row.id + ' modern lesson belongs to the rebuilt path');
    assert.equal(row.adds.length, 3, row.id + ' names three depth additions');
    assert.ok(comparisonMissionTitles[row.modernLesson], row.id + ' has a mission title');
  }
  assert.equal(comparisonSummary.upstream.exercises, 94);
  assert.equal(comparisonSummary.upstream.runnable, 91);
  assert.equal(comparisonSummary.modern.labs, 32);
  assert.equal(comparisonSummary.modern.problems, 16);
  assert.equal(comparisonSummary.originalPort.labs, 91);
});

test('the comparison summary agrees with the shipped courses', () => {
  const modern = rebuiltPath.tutorialIds.map(id => tutorialById.get(id));
  const original = originalPath.tutorialIds.map(id => tutorialById.get(id));
  assert.equal(comparisonSummary.modern.missions, modern.length);
  assert.equal(comparisonSummary.modern.labs, modern.flatMap(tutorial => tutorial.sections.filter(section => section.type === 'lab')).length);
  assert.equal(comparisonSummary.modern.checkpoints, modern.filter(tutorial => tutorial.checkpoint).length);
  assert.equal(comparisonSummary.modern.retrievalCards, modern.flatMap(tutorial => tutorial.sections.filter(section => section.type === 'retrieval')).length);
  assert.equal(comparisonSummary.modern.sections, modern.reduce((total, tutorial) => total + tutorial.sections.length, 0));
  assert.equal(comparisonSummary.modern.minutes, modern.reduce((total, tutorial) => total + tutorial.minutes, 0));
  assert.equal(comparisonSummary.modern.problems, rustlingsPack.problems.length);
  assert.equal(comparisonSummary.originalPort.lessons, original.length);
  assert.equal(comparisonSummary.originalPort.labs, original.flatMap(tutorial => tutorial.sections.filter(section => section.type === 'lab')).length);
  assert.equal(comparisonSummary.originalPort.checkpoints, original.filter(tutorial => tutorial.checkpoint).length);
  assert.equal(comparisonSummary.originalPort.minutes, original.reduce((total, tutorial) => total + tutorial.minutes, 0));
  assert.equal(comparisonSummary.upstream.exercises, RUSTLINGS_TOPICS.flatMap(topic => topic.exercises).length);
  assert.equal(comparisonSummary.upstream.topics, RUSTLINGS_TOPICS.length);
  assert.equal(comparisonSummary.upstream.runnable, comparisonSummary.originalPort.labs);
  assert.equal(comparisonSummary.upstream.sourceOnly, comparisonSummary.upstream.exercises - comparisonSummary.upstream.runnable);
  assert.equal(Object.keys(comparisonMissionTitles).length, modern.length);
});

