#!/usr/bin/env node
// Reusable Delivery Pulse report and history.
//
// The board data and the pure score model stay the source of truth. This tool
// only adapts them to a terminal report, JSON, and a deduped history file.

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cards, categories } from '../app/delivery-board-data.js';
import { formatScore, scoreBoard, statusLabel } from '../app/delivery-board-model.js';

export const SCHEMA = 'codefield.delivery-pulse.v1';
export const DEFAULT_HISTORY_PATH = fileURLToPath(new URL('../docs/delivery-pulse-history.json', import.meta.url));
const VALID_STATUS = new Set(['done', 'verify', 'queued', 'blocked']);

export function validateBoard(categoryList = categories, cardList = cards) {
  const errors = [];
  if (!Array.isArray(categoryList) || !categoryList.length) errors.push('The board has no categories.');
  if (!Array.isArray(cardList) || !cardList.length) errors.push('The board has no cards.');
  if (errors.length) return errors;

  const categoryIds = new Set();
  for (const category of categoryList) {
    if (!category?.id || categoryIds.has(category.id)) errors.push(`Category id is missing or duplicated: ${category?.id || '(none)'}.`);
    categoryIds.add(category?.id);
    if (!Number.isFinite(category?.weight) || category.weight <= 0) errors.push(`Category ${category?.id || '(none)'} has an invalid weight.`);
  }
  const weightSum = categoryList.reduce((sum, category) => sum + (Number(category?.weight) || 0), 0);
  if (weightSum !== 100) errors.push(`Category weights must sum to 100; found ${weightSum}.`);

  const cardIds = new Set();
  for (const card of cardList) {
    if (!card?.id || cardIds.has(card.id)) errors.push(`Card id is missing or duplicated: ${card?.id || '(none)'}.`);
    cardIds.add(card?.id);
    if (!categoryIds.has(card?.category)) errors.push(`Card ${card?.id || '(none)'} has an unknown category.`);
    if (!Number.isInteger(card?.weight) || card.weight < 1 || card.weight > 5) errors.push(`Card ${card?.id || '(none)'} has an invalid weight.`);
    if (!VALID_STATUS.has(card?.status)) errors.push(`Card ${card?.id || '(none)'} has an invalid status.`);
  }
  return errors;
}

export function buildReport(categoryList = categories, cardList = cards) {
  const errors = validateBoard(categoryList, cardList);
  if (errors.length) throw new Error(`Invalid delivery board:\n${errors.join('\n')}`);
  const board = scoreBoard(categoryList, cardList);
  return {
    schema: SCHEMA,
    pulse: Number(formatScore(board.score)),
    scoreLeft: Number(formatScore(board.pointsLeft)),
    proofDebt: board.proofDebt,
    counts: {
      total: board.total,
      done: board.done,
      verify: board.verify,
      open: board.open,
      proofDebtCards: board.proofDebtCards
    },
    categories: board.categories.map(category => ({
      id: category.id,
      label: category.label,
      weight: category.weight,
      score: Number(formatScore(category.score)),
      done: category.done,
      verify: category.verify,
      open: category.open
    })),
    criticalPath: board.criticalPath.map(card => ({
      id: card.id,
      title: card.title,
      status: card.status,
      weight: card.weight,
      category: card.category,
      release: card.release === true,
      ready: card.ready,
      blockedBy: card.blockedBy,
      impact: Number(formatScore(card.impact))
    }))
  };
}

export function fingerprintReport(report) {
  return createHash('sha256').update(JSON.stringify(report)).digest('hex');
}

export function renderText(report, history = null) {
  const lines = [
    'Codefield Delivery Pulse',
    `Weighted pulse: ${formatScore(report.pulse)} / 100`,
    `Score left: ${formatScore(report.scoreLeft)} / 100`,
    `Proof debt: ${report.proofDebt} impact points (${report.counts.proofDebtCards} cards in verify)`,
    `Cards: ${report.counts.total} total, ${report.counts.done} done, ${report.counts.verify} verify, ${report.counts.open} open`,
    '',
    'Categories'
  ];
  for (const category of report.categories) {
    lines.push(`  ${category.label.padEnd(22)} ${formatScore(category.score).padStart(5)}%  ${category.done} done, ${category.verify} verify, ${category.open} open  weight ${category.weight}`);
  }
  lines.push('', 'Critical path');
  report.criticalPath.forEach((card, index) => {
    const flags = [`${formatScore(card.impact)} impact`];
    if (card.release) flags.push('release blocker');
    if (card.blockedBy.length) flags.push(`blocked by ${card.blockedBy.join(', ')}`);
    else flags.push('ready');
    lines.push(`  ${String(index + 1).padStart(2, '0')}. ${card.id} · ${card.title} · ${statusLabel(card.status)} · ${flags.join(' · ')}`);
  });
  if (history) {
    lines.push('', `History: ${history.written ? `appended to ${history.filePath}` : `unchanged in ${history.filePath}`}`);
  }
  return lines.join('\n');
}

export async function appendHistory(report, filePath = DEFAULT_HISTORY_PATH, now = new Date()) {
  const fingerprint = fingerprintReport(report);
  let ledger = { version: 1, entries: [] };
  if (existsSync(filePath)) {
    try {
      const parsed = JSON.parse(await readFile(filePath, 'utf8'));
      if (parsed && Array.isArray(parsed.entries)) ledger = parsed;
    } catch {
      // A corrupt history must not hide the current report. Start clean.
    }
  }
  const latest = ledger.entries.at(-1);
  if (latest?.fingerprint === fingerprint) {
    return { written: false, fingerprint, filePath, entries: ledger.entries.length };
  }
  ledger.entries.push({ fingerprint, at: now.toISOString(), report });
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(ledger, null, 2)}\n`);
  return { written: true, fingerprint, filePath, entries: ledger.entries.length };
}

export async function runCli(argv = process.argv.slice(2), options = {}) {
  const args = new Set(argv);
  const categoryList = options.categories || categories;
  const cardList = options.cards || cards;
  const historyPath = options.historyPath || DEFAULT_HISTORY_PATH;
  const errors = validateBoard(categoryList, cardList);
  if (errors.length) {
    return { code: 1, output: `Invalid delivery board:\n${errors.join('\n')}` };
  }
  if (args.has('--help') || args.has('-h')) {
    return {
      code: 0,
      output: 'Usage: node tools/delivery-pulse.js [--json] [--history]\n\n--json     Print one machine-readable report.\n--history  Append the report to docs/delivery-pulse-history.json when it changes.'
    };
  }
  const report = buildReport(categoryList, cardList);
  let history = null;
  if (args.has('--history')) {
    try {
      history = await appendHistory(report, historyPath, options.now || new Date());
    } catch (error) {
      history = { written: false, error: String(error?.message || error), filePath: historyPath };
    }
  }
  if (args.has('--json')) {
    return { code: 0, output: JSON.stringify({ ...report, ...(history ? { history } : {}) }, null, 2), report, history };
  }
  return { code: 0, output: renderText(report, history), report, history };
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) {
  const result = await runCli();
  console.log(result.output);
  process.exitCode = result.code;
}
