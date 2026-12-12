import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cards, categories } from '../app/delivery-board-data.js';
import { formatScore, scoreBoard } from '../app/delivery-board-model.js';
import {
  appendHistory,
  buildReport,
  fingerprintReport,
  renderText,
  runCli,
  validateBoard
} from '../tools/delivery-pulse.js';

test('the report matches the weighted board and keeps complete rows', () => {
  const report = buildReport();
  const board = scoreBoard(categories, cards);
  assert.equal(report.schema, 'codefield.delivery-pulse.v1');
  assert.equal(report.pulse, Number(formatScore(board.score)));
  assert.equal(report.scoreLeft, Number(formatScore(board.pointsLeft)));
  assert.equal(report.proofDebt, board.proofDebt);
  assert.deepEqual(report.counts, {
    total: board.total,
    done: board.done,
    verify: board.verify,
    open: board.open,
    proofDebtCards: board.proofDebtCards
  });
  assert.equal(report.categories.length, 9);
  assert.deepEqual(report.categories.map(category => category.weight), [16, 10, 10, 14, 16, 10, 8, 10, 6]);
  assert.deepEqual(report.criticalPath.map(card => card.id), board.criticalPath.map(card => card.id));
  assert.ok(report.criticalPath.some(card => card.release));
});

test('text and JSON output are stable and machine-readable', async () => {
  const text = await runCli([]);
  assert.equal(text.code, 0);
  assert.match(text.output, /Weighted pulse: \d+\.\d \/ 100/);
  assert.match(text.output, /Proof debt: \d+ impact points/);
  assert.match(text.output, /Code Tutoring/);
  assert.match(text.output, /CLS-01 · Stable Playground and Learn first paint · (Open|Verify) · \d+\.\d impact · release blocker/);
  const json = await runCli(['--json']);
  assert.equal(json.code, 0);
  const parsed = JSON.parse(json.output);
  assert.equal(parsed.pulse, Number(formatScore(scoreBoard(categories, cards).score)));
  assert.equal(parsed.categories.length, 9);
  assert.equal(parsed.criticalPath.length, 8);
  assert.equal(parsed.history, undefined);
  assert.equal(parsed.counts.total, cards.length);
});

test('history appends only when the report changes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'delivery-pulse-'));
  const filePath = join(directory, 'history.json');
  const report = buildReport();
  try {
    const first = await appendHistory(report, filePath, new Date('2026-12-11T00:00:00Z'));
    assert.equal(first.written, true);
    const second = await appendHistory(report, filePath, new Date('2026-12-12T00:00:00Z'));
    assert.equal(second.written, false);
    const ledger = JSON.parse(await readFile(filePath, 'utf8'));
    assert.equal(ledger.entries.length, 1);
    assert.equal(ledger.entries[0].fingerprint, fingerprintReport(report));

    const changed = structuredClone(report);
    changed.pulse = 24;
    const third = await appendHistory(changed, filePath, new Date('2026-12-13T00:00:00Z'));
    assert.equal(third.written, true);
    const next = JSON.parse(await readFile(filePath, 'utf8'));
    assert.equal(next.entries.length, 2);
    assert.equal(next.entries[1].report.pulse, 24);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('the CLI returns code 1 only for an invalid board', async () => {
  assert.deepEqual(validateBoard(), []);
  const validText = await runCli([]);
  const validJson = await runCli(['--json']);
  assert.equal(validText.code, 0);
  assert.equal(validJson.code, 0);

  const badCategories = categories.map(category => ({ ...category }));
  badCategories[0].weight = 15;
  const badCards = cards.map(card => ({ ...card }));
  badCards[0].status = 'finished';
  badCards[1].category = 'missing';
  const errors = validateBoard(badCategories, badCards);
  assert.ok(errors.length >= 3);
  const failed = await runCli(['--json'], { categories: badCategories, cards: badCards });
  assert.equal(failed.code, 1);
  assert.match(failed.output, /Invalid delivery board/);
  assert.match(failed.output, /sum to 100/);
  assert.match(failed.output, /invalid status/);
});

test('text rendering includes history state when asked', () => {
  const text = renderText(buildReport(), { written: false, filePath: 'docs/delivery-pulse-history.json' });
  assert.match(text, /History: unchanged/);
  assert.match(text, /Critical path\n  01\. CLS-01 · Stable Playground and Learn first paint/);
  assert.match(text, /PHONE-01/);
  assert.match(text, /PHONE-03/);
  assert.match(text, /PHONE-04/);
});
