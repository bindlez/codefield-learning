import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RECALL_LEGACY_STORAGE_KEY,
  RECALL_STORAGE_KEY,
  buildLedgerCards,
  buildRecallCards,
  captureBugOutcome,
  captureCheckpointOutcome,
  captureTestOutcome,
  captureQuizAnswer,
  completedLessonIds,
  formatRecallInterval,
  historyDays,
  loadRecallState,
  newRecallCards,
  normalizeRecallState,
  previewReviewInterval,
  recallCardId,
  recallQueue,
  recallSummary,
  recordRecallChoice,
  reviewRecallCard,
  saveRecallState
} from '../app/recall-model.js';

const now = new Date(2026, 11, 2, 12, 0, 0).getTime();
const day = 24 * 60 * 60 * 1000;

const lessons = [
  {
    id: 'arrays',
    track: 'core',
    title: 'Arrays in order',
    minutes: 8,
    sections: [
      {type: 'prose', html: '<p>Intro.</p>'},
      {type: 'quiz', question: 'Which index is last?', options: ['n', 'n - 1', 'n + 1'], answer: 1, explain: 'Indexes stop at n - 1.'}
    ]
  },
  {
    id: 'strings',
    track: 'core',
    title: 'Strings that work',
    minutes: 10,
    sections: [
      {type: 'quiz', question: 'What does single quoting do?', options: ['Interpolates', 'Stays literal'], answer: 1, explain: 'Single quotes are literal.'},
      {type: 'quiz', question: 'What does strip do?', options: ['Trims whitespace', 'Uppercases'], answer: 0, explain: 'strip removes surrounding whitespace.'}
    ]
  },
  {
    id: 'ruby-hello',
    track: 'ruby',
    title: 'Hello, Ruby',
    minutes: 8,
    sections: [
      {type: 'quiz', question: 'Which prints quotes?', options: ['puts', 'p'], answer: 1, explain: 'p keeps the programmer representation.'}
    ]
  }
];

const tracks = [
  {id: 'core', title: 'Programming fundamentals'},
  {id: 'ruby', title: 'The Ruby path', language: 'ruby'}
];

function storageHarness() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    data
  };
}

test('builds stable recall cards from quiz sections only', () => {
  const cards = buildRecallCards(lessons, tracks);
  assert.equal(cards.length, 4);
  assert.equal(cards[0].id, 'arrays::q1');
  assert.equal(cards[0].lessonTitle, 'Arrays in order');
  assert.equal(cards[0].trackTitle, 'Programming fundamentals');
  assert.equal(cards[0].answer, 1);
  assert.equal(cards[0].language, '');
  assert.equal(cards[3].language, 'ruby');
  assert.equal(cards[3].trackId, 'ruby');
  assert.equal(cards.every(card => card.question && card.options.length >= 2), true);
  assert.equal(recallCardId('arrays', 1), 'arrays::q1');
});

test('completed lessons seed a deck across language keys', () => {
  const completed = completedLessonIds({
    completed: {
      'arrays:javascript': now,
      'strings:course': now,
      'ruby-hello:ruby:course': now
    }
  });
  assert.deepEqual([...completed].sort(), ['arrays', 'ruby-hello', 'strings']);
  const cards = buildRecallCards(lessons, tracks);
  const state = loadRecallState(storageHarness());
  assert.equal(newRecallCards(state, cards, {completedIds: completed}).length, 4);
  assert.equal(newRecallCards(state, cards, {completedIds: new Set()}).length, 0);
});

test('captures quiz answers locally and keeps a wrong card available', () => {
  const storage = storageHarness();
  const first = captureQuizAnswer(storage, 'arrays::q1', 0, false, now);
  assert.equal(first.card.attempts, 1);
  assert.equal(first.card.lastResult, 'wrong');
  assert.equal(first.card.dueAt, 0);
  assert.equal(storage.data.has(RECALL_STORAGE_KEY), true);
  const state = loadRecallState(storage);
  assert.equal(state.cards['arrays::q1'].seen, true);
  const second = captureQuizAnswer(storage, 'arrays::q1', 1, true, now + 1000);
  assert.equal(second.card.attempts, 2);
  assert.equal(second.card.correct, 1);
  assert.equal(second.card.lastResult, 'correct');
});

test('queues due reviews before wrong answers and respects the session limit', () => {
  const cards = buildRecallCards(lessons, tracks);
  const state = normalizeRecallState({cards: {}, history: {}});
  recordRecallChoice(state, 'strings::q0', 0, false, now);
  recordRecallChoice(state, 'strings::q1', 0, true, now);
  reviewRecallCard(state, 'arrays::q1', 'good', now - 3 * day);
  const queue = recallQueue(state, cards, {scope: 'all', now, limit: 2});
  assert.deepEqual(queue.map(card => card.id), ['arrays::q1', 'strings::q0']);
  assert.equal(queue.length, 2);
  assert.equal(newRecallCards(state, cards, {scope: 'all'})[0].id, 'strings::q0');
});

test('puts the current lesson ahead of untouched cards in a new queue', () => {
  const cards = buildRecallCards(lessons, tracks);
  const state = normalizeRecallState({cards: {}, history: {}});
  const queue = recallQueue(state, cards, {scope: 'all', priorityLessonId: 'strings', now, limit: 4});
  assert.deepEqual(queue.map(card => card.id), ['strings::q0', 'strings::q1', 'arrays::q1', 'ruby-hello::q0']);
  const one = recallQueue(state, cards, {scope: 'all', priorityLessonId: 'ruby-hello', now, limit: 1});
  assert.deepEqual(one.map(card => card.id), ['ruby-hello::q0']);
});

test('ratings schedule again, hard, good and easy with sensible intervals', () => {
  const cards = buildRecallCards(lessons, tracks);
  const base = recordRecallChoice(normalizeRecallState(), 'arrays::q1', 1, true, now);
  assert.equal(base.attempts, 1);

  const goodState = normalizeRecallState();
  recordRecallChoice(goodState, 'arrays::q1', 1, true, now);
  const good = reviewRecallCard(goodState, 'arrays::q1', 'good', now);
  assert.equal(good.intervalMinutes, 2880);
  assert.equal(good.repetitions, 1);
  assert.equal(good.ease, 2.5);
  assert.equal(good.dueAt, now + 2 * day);
  const secondGood = reviewRecallCard(goodState, 'arrays::q1', 'good', now + 2 * day);
  assert.equal(secondGood.intervalMinutes, 5760);
  assert.equal(secondGood.repetitions, 2);

  const hardState = normalizeRecallState();
  recordRecallChoice(hardState, 'arrays::q1', 1, true, now);
  const hard = reviewRecallCard(hardState, 'arrays::q1', 'hard', now);
  assert.equal(hard.intervalMinutes, 1440);
  assert.ok(hard.ease < 2.5);

  const easyState = normalizeRecallState();
  recordRecallChoice(easyState, 'arrays::q1', 1, true, now);
  const easy = reviewRecallCard(easyState, 'arrays::q1', 'easy', now);
  assert.equal(easy.intervalMinutes, 5760);
  assert.ok(easy.ease > 2.5);

  const againState = normalizeRecallState();
  recordRecallChoice(againState, 'arrays::q1', 1, true, now);
  reviewRecallCard(againState, 'arrays::q1', 'good', now - day);
  const again = reviewRecallCard(againState, 'arrays::q1', 'again', now);
  assert.equal(again.intervalMinutes, 10);
  assert.equal(again.repetitions, 0);
  assert.equal(again.lapses, 1);
  assert.equal(again.dueAt, now + 10 * 60 * 1000);
  assert.equal(previewReviewInterval(againState, 'arrays::q1', 'easy'), 5760);
});

test('summary and seven-day history describe the current memory loop', () => {
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q1', 1, true, now);
  reviewRecallCard(state, 'arrays::q1', 'good', now);
  const cards = buildRecallCards(lessons, tracks);
  const summary = recallSummary(state, cards, {scope: 'all', now});
  assert.equal(summary.available, 4);
  assert.equal(summary.due, 0);
  assert.equal(summary.new, 3);
  assert.equal(summary.reviewedToday, 1);
  assert.equal(summary.history.at(-1).count, 1);
  assert.equal(summary.history.at(-1).isToday, true);
  assert.ok(summary.nextDueAt > now);
  assert.equal(formatRecallInterval((summary.nextDueAt - now) / (60 * 1000)), '2d');
  assert.equal(historyDays(state, 7, now).length, 7);
});

test('checkpoint, bug and failed-test evidence share one ledger', () => {
  const storage = storageHarness();
  const checkpoint = captureCheckpointOutcome(storage, {
    lessonId: 'arrays',
    lessonTitle: 'Arrays in order',
    language: 'javascript',
    prompt: 'Add up the prices.',
    passed: false,
    detail: 'Expected 26; got 0.',
    now
  });
  assert.equal(checkpoint.saved, true);
  assert.equal(checkpoint.card.kind, 'checkpoint');
  assert.match(checkpoint.card.prompt, /has not passed yet/);
  assert.match(checkpoint.card.answerText, /Expected 26/);
  const duplicate = captureCheckpointOutcome(storage, {
    lessonId: 'arrays',
    lessonTitle: 'Arrays in order',
    language: 'javascript',
    prompt: 'Add up the prices.',
    passed: false,
    now: now + 60 * 1000
  });
  assert.equal(duplicate, null);
  const passed = captureCheckpointOutcome(storage, {
    lessonId: 'arrays',
    lessonTitle: 'Arrays in order',
    language: 'javascript',
    prompt: 'Add up the prices.',
    passed: true,
    now: now + 21 * 60 * 1000
  });
  assert.equal(passed.card.lastResult, 'correct');

  const tests = captureTestOutcome(storage, {
    slug: 'two-sum',
    title: 'Two Sum',
    language: 'javascript',
    passed: false,
    failed: ['case 1: input [2,7] expected [0,1] actual [1,0]'],
    now: now + 25 * 60 * 1000
  });
  assert.equal(tests.card.kind, 'problem');
  assert.match(tests.card.answerText, /Failing case/);
  assert.match(tests.card.href, /two-sum/);

  const bug = captureBugOutcome(storage, {
    packId: 'js-off-by-one-sum',
    title: 'The loop that reads past the end',
    language: 'javascript',
    passed: false,
    diagnosisMatched: true,
    reference: 'Use < instead of <=.',
    now: now + 30 * 60 * 1000
  });
  assert.equal(bug.entry.kind, 'bug');
  assert.equal(bug.card.answerText, 'Use < instead of <=.');

  const state = loadRecallState(storage);
  assert.equal(state.version, 2);
  assert.equal(state.evidence.length, 4);
  const ledger = buildLedgerCards(state);
  assert.deepEqual(ledger.map(card => card.kind).sort(), ['bug', 'checkpoint', 'problem']);
  assert.equal(ledger.every(card => card.always === true), true);
  const summary = recallSummary(state, ledger, {scope: 'all', now: now + 31 * 60 * 1000});
  assert.equal(summary.available, 3);
  assert.equal(summary.new, 3);
});

 test('legacy v1 state still loads after the v2 upgrade', () => {
  const storage = storageHarness();
  storage.setItem(RECALL_LEGACY_STORAGE_KEY, JSON.stringify({
    version: 1,
    cards: {'arrays::q1': {attempts: 2, correct: 1, lastResult: 'wrong'}},
    history: {'2026-12-02': 1}
  }));
  const state = loadRecallState(storage);
  assert.equal(state.version, 2);
  assert.equal(state.cards['arrays::q1'].attempts, 2);
  assert.equal(state.history['2026-12-02'], 1);
  assert.deepEqual(state.evidence, []);
});

 test('storage round-trips cards, notes and history defensively', () => {
  const storage = storageHarness();
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q1', 1, true, now);
  reviewRecallCard(state, 'arrays::q1', 'good', now);
  state.cards['arrays::q1'].note = '  The last index is n minus one.  ';
  assert.equal(saveRecallState(storage, state), true);
  const loaded = loadRecallState(storage);
  assert.equal(loaded.cards['arrays::q1'].note, 'The last index is n minus one.');
  assert.equal(loaded.cards['arrays::q1'].repetitions, 1);
  assert.equal(Object.keys(loaded.history).length, 1);

  const broken = normalizeRecallState({
    cards: {
      good: {attempts: 2, correct: 99, ease: 99, lastResult: 'wrong', note: 'x'.repeat(300)},
      bad: null,
      '': {attempts: 1}
    },
    history: {'2026-12-02': 2, nonsense: 4}
  });
  assert.equal(broken.cards.good.correct, 2);
  assert.equal(broken.cards.good.ease, 3);
  assert.equal(broken.cards.good.note.length, 240);
  assert.equal(broken.history.nonsense, undefined);
  assert.equal(broken.history['2026-12-02'], 2);
});
