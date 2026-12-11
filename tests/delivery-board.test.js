import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { categories, cards } from '../app/delivery-board-data.js';
import { formatScore, scoreBoard, statusFactor } from '../app/delivery-board-model.js';

const spec = readFileSync(new URL('../docs/codefield-1.0-delivery-spec.md', import.meta.url), 'utf8');
const board = scoreBoard(categories, cards);

test('delivery board has 44 unique cards and nine weighted categories', () => {
  assert.equal(cards.length, 44);
  assert.equal(new Set(cards.map(card => card.id)).size, 44);
  assert.equal(categories.length, 9);
  assert.equal(categories.reduce((sum, category) => sum + category.weight, 0), 100);
  assert.deepEqual(
    categories.map(category => [category.id, category.weight]),
    [['layout', 16], ['fun', 10], ['dopamine', 10], ['visualization', 14], ['tutoring', 16], ['optimizations', 10], ['speed', 8], ['stability', 10], ['security', 6]]
  );
  for (const category of categories) assert.ok(category.label && category.short && category.description);
});

test('every card has a valid category, weight, status, and distinct spec entry', () => {
  const ids = new Set(categories.map(category => category.id));
  for (const card of cards) {
    assert.ok(ids.has(card.category), `${card.id} has an unknown category`);
    assert.ok(Number.isInteger(card.weight) && card.weight >= 1 && card.weight <= 5, `${card.id} has a bad weight`);
    assert.ok(['done', 'verify', 'queued', 'blocked'].includes(card.status), `${card.id} has a bad status`);
    assert.ok(card.title && card.evidence && card.next, `${card.id} is missing copy`);
    assert.match(spec, new RegExp(`\\b${card.id}\\b`), `${card.id} is missing from the spec`);
    for (const dependency of card.depends || []) assert.ok(cards.some(peer => peer.id === dependency), `${card.id} has an unknown dependency ${dependency}`);
  }
});

test('Method rows in the spec match the board status', () => {
  const rows = new Map([...spec.matchAll(/^\| ([A-Z][A-Z0-9-]+) \| (done|verify|queued|blocked) \|/gm)].map(match => [match[1], match[2]]));
  assert.equal(rows.size, 17);
  for (const card of cards.filter(item => rows.has(item.id))) {
    assert.equal(rows.get(card.id), card.status, `${card.id} drifted from the spec`);
  }
});

test('done cards carry evidence, and verify cards carry a next action', () => {
  for (const card of cards.filter(item => item.status === 'done')) {
    assert.ok(card.evidence && card.evidence !== '—', `${card.id} is done without evidence`);
    assert.equal(card.next, '—', `${card.id} is done but still has a next action`);
  }
  for (const card of cards.filter(item => item.status === 'verify')) {
    assert.ok(card.evidence && card.evidence !== '—', `${card.id} is in verify without evidence`);
    assert.ok(card.next && card.next !== '—', `${card.id} is in verify without a next action`);
  }
});

test('the exact pulse, score left, and proof debt are coherent', () => {
  assert.equal(formatScore(board.score), '53.5');
  assert.equal(formatScore(board.pointsLeft), '46.5');
  assert.equal(Number(formatScore(board.score)) + Number(formatScore(board.pointsLeft)), 100);
  assert.equal(board.proofDebt, 29);
  assert.equal(board.proofDebtCards, 10);
  assert.equal(board.totalCardWeight, 114);
  assert.equal(board.done, 16);
  assert.equal(board.verify, 10);
  assert.equal(board.open, 18);
  assert.equal(board.done + board.verify + board.open, 44);
  assert.deepEqual(
    board.categories.map(category => [category.id, Number(formatScore(category.score))]),
    [['layout', 19.4], ['fun', 80.0], ['dopamine', 100.0], ['visualization', 49.1], ['tutoring', 50.5], ['optimizations', 66.7], ['speed', 36.7], ['stability', 54.7], ['security', 40.0]]
  );
});

test('status factors make a done card worth full weight, verify 60%, open none', () => {
  assert.equal(statusFactor('done'), 1);
  assert.equal(statusFactor('verify'), 0.6);
  assert.equal(statusFactor('queued'), 0);
  assert.equal(statusFactor('blocked'), 0);
  const oneCategory = [{ id: 'x', label: 'X', short: 'X', weight: 100, color: '#fff', description: 'x' }];
  const done = scoreBoard(oneCategory, [{ id: 'A', title: 'A', category: 'x', weight: 5, status: 'done', evidence: 'e', next: '—' }]);
  const verify = scoreBoard(oneCategory, [{ id: 'A', title: 'A', category: 'x', weight: 5, status: 'verify', evidence: 'e', next: 'n' }]);
  const open = scoreBoard(oneCategory, [{ id: 'A', title: 'A', category: 'x', weight: 5, status: 'queued', evidence: 'e', next: 'n' }]);
  assert.equal(done.score, 100);
  assert.equal(verify.score, 60);
  assert.equal(open.score, 0);
});

test('the critical path shows the release chain before ready work', () => {
  assert.deepEqual(board.criticalPath.map(card => card.id), ['PHONE-02', 'PHONE-02C', 'EDITOR-02', 'CLS-01', 'PHONE-01', 'EDITOR-01', 'PHONE-03', 'PHONE-04']);
  const chain = board.criticalPath.slice(0, 4);
  assert.equal(chain.at(-1).release, true);
  assert.deepEqual(chain.map(card => card.blockedBy), [[], ['PHONE-02'], ['PHONE-02C'], ['EDITOR-02']]);
  assert.ok(chain.slice(1).every(card => card.ready === false));
  assert.ok(board.criticalPath.slice(4).every(card => card.ready === true));
});

test('a dependency chain stays in prerequisite order and excludes done cards', () => {
  const oneCategory = [{ id: 'x', label: 'X', short: 'X', weight: 100, color: '#fff', description: 'x' }];
  const result = scoreBoard(oneCategory, [
    { id: 'A', title: 'A', category: 'x', weight: 2, status: 'queued', evidence: 'e', next: 'n' },
    { id: 'B', title: 'B', category: 'x', weight: 5, status: 'queued', evidence: 'e', next: 'n', depends: ['A'] },
    { id: 'C', title: 'C', category: 'x', weight: 4, status: 'queued', evidence: 'e', next: 'n', depends: ['B'], release: true },
    { id: 'D', title: 'D', category: 'x', weight: 5, status: 'done', evidence: 'e', next: '—' }
  ]);
  assert.deepEqual(result.criticalPath.map(card => card.id), ['A', 'B', 'C']);
  assert.equal(result.criticalPath.at(-1).release, true);
});
