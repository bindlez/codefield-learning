import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeMasteryMap,
  computeStageReadiness,
  loopCards,
  nextBestAction
} from '../app/learning-loop-model.js';
import {
  normalizeRecallState,
  recordRecallChoice,
  reviewRecallCard
} from '../app/recall-model.js';

const now = new Date(2026, 11, 2, 12, 0, 0).getTime();
const day = 24 * 60 * 60 * 1000;

const lessons = [
  {id: 'arrays', title: 'Arrays', minutes: 8, level: 'beginner', language: 'javascript', summary: 'Index and loop.'},
  {id: 'maps', title: 'Maps', minutes: 10, level: 'beginner', language: 'javascript', summary: 'Look things up.'}
];

test('stage readiness combines quiz, review, checkpoint and problem evidence', () => {
  const state = normalizeRecallState({
    cards: {
      'arrays::q0': {kind: 'quiz', seen: true, attempts: 2, correct: 1, reviewedAt: now - day, lastResult: 'wrong'},
      'checkpoint::arrays::javascript': {kind: 'checkpoint', prompt: 'Explain the loop.', seen: true, attempts: 1, correct: 1}
    },
    evidence: [
      {kind: 'checkpoint', sourceId: 'checkpoint::arrays::javascript', title: 'Arrays', result: 'pass', at: now - day}
    ]
  });
  const row = computeStageReadiness({
    id: 'core',
    title: 'Core',
    lessonIds: ['arrays'],
    problemSlugs: ['two-sum'],
    attempts: {'two-sum': {passed: true}},
    cards: [{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays'}]
  }, state);
  assert.equal(row.score, 92);
  assert.equal(row.band, 'ready');
  assert.equal(row.signals.find(signal => signal.key === 'quiz').detail, '1/2 correct · 1/1 tried');
  assert.equal(row.signals.find(signal => signal.key === 'checkpoint').detail, '1/1 passed');
  assert.equal(row.evidenceCount, 3);
});

test('a stage with no evidence is not started, not zero percent ready', () => {
  const row = computeStageReadiness({
    id: 'empty',
    title: 'Empty',
    lessonIds: ['arrays'],
    problemSlugs: [],
    cards: [{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays'}]
  }, normalizeRecallState());
  assert.equal(row.band, 'empty');
  assert.equal(row.bandLabel, 'Not started');
  assert.equal(row.score, 0);
  assert.equal(row.signals.find(signal => signal.key === 'quiz').available, false);
  assert.equal(row.signals.find(signal => signal.key === 'problems').available, false);
});

test('mastery map averages stages and preserves per-stage signals', () => {
  const state = normalizeRecallState({
    cards: {'arrays::q0': {kind: 'quiz', attempts: 1, correct: 1}}
  });
  const cards = [
    {id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays'},
    {id: 'maps::q0', kind: 'quiz', lessonId: 'maps'}
  ];
  const map = computeMasteryMap({
    stages: [
      {id: 'one', title: 'One', lessonIds: ['arrays'], cards},
      {id: 'two', title: 'Two', lessonIds: ['maps'], cards}
    ],
    state
  });
  assert.equal(map.stages.length, 2);
  assert.equal(map.started, 1);
  assert.equal(map.total, 2);
  assert.ok(map.score > 0 && map.score < 60);
});

test('due reviews are the first recommendation and the reason names the schedule', () => {
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q0', 0, true, now - 3 * day);
  reviewRecallCard(state, 'arrays::q0', 'good', now - 3 * day);
  const cards = [{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays', position: 0, question: 'Which?', lessonTitle: 'Arrays'}];
  const result = nextBestAction({state, cards, lessons, completedIds: new Set(), now});
  assert.equal(result.primary.kind, 'review');
  assert.match(result.primary.why, /oldest review was scheduled/);
  assert.equal(result.primary.href, './learn.html?recall=1');
  assert.equal(result.actions.length >= 1, true);
});

test('a weak quiz is named with its actual accuracy', () => {
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q0', 0, false, now - day);
  recordRecallChoice(state, 'arrays::q0', 1, false, now - day + 1000);
  const cards = [{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays', position: 0, question: 'Which index is last?', lessonTitle: 'Arrays', language: 'javascript'}];
  const result = nextBestAction({state, cards, lessons, completedIds: new Set(), now});
  assert.equal(result.primary.kind, 'quiz');
  assert.match(result.primary.why, /0 of 2 attempts/);
  assert.match(result.primary.href, /lesson=arrays/);
});

test('the next unfinished tutorial is recommended when nothing is due', () => {
  const result = nextBestAction({
    state: normalizeRecallState(),
    cards: [],
    lessons,
    completedIds: new Set(['arrays']),
    currentLessonId: 'arrays',
    now
  });
  assert.equal(result.primary.kind, 'learn');
  assert.match(result.primary.title, /Maps/);
  assert.match(result.primary.href, /lesson=maps/);
});

test('a path problem is included with its stage in the evidence line', () => {
  const result = nextBestAction({
    state: normalizeRecallState(),
    cards: [],
    lessons: [],
    completedIds: new Set(),
    path: {title: 'Hashing', nextProblem: {slug: 'two-sum', title: 'Two Sum', stage: 'Build an index', difficulty: 'Easy'}},
    now
  });
  assert.equal(result.primary.kind, 'problem');
  assert.match(result.primary.href, /p=two-sum/);
  assert.match(result.primary.evidence, /Build an index/);
});

test('loop cards include ledger cards without duplicating quiz content', () => {
  const state = normalizeRecallState({
    cards: {'checkpoint::arrays::javascript': {kind: 'checkpoint', prompt: 'Explain the loop.', answerText: 'It visits each index once.'}}
  });
  const cards = loopCards([{id: 'arrays::q0', kind: 'quiz', lessonId: 'arrays', position: 0}], state);
  assert.equal(cards.length, 2);
  assert.equal(cards[1].kind, 'checkpoint');
  assert.equal(cards[1].always, true);
});
