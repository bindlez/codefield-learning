#!/usr/bin/env node
// One command for the reusable quality system.
//
//   node tools/quality/cli.js --input=tools/quality/fixtures/layout-sample.json
//   node tools/quality/cli.js --input=... --json
//   node tools/quality/cli.js --watch --dry-run
//   node tools/quality/cli.js --watch --input=... --until=90 --min-runs=3

import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { formatScore, renderMarkdown, scoreQuality } from './score-model.js';
import { adaptLayoutProbe, describeVector, loadLayoutConfig } from './layout-adapter.js';

export const DEFAULT_OUT_DIR = fileURLToPath(new URL('../../.cache/quality', import.meta.url));
export const DEFAULT_PROBE_PATH = fileURLToPath(new URL('../../.cache/quality/probe.json', import.meta.url));
const PROBE_SCRIPT = fileURLToPath(new URL('./browser-probe.mjs', import.meta.url));
const runFile = promisify(execFile);

async function runBrowserProbe(options) {
  const input = options.input || DEFAULT_PROBE_PATH;
  const args = [PROBE_SCRIPT, '--base', options.base || 'http://127.0.0.1:8765', '--out', input];
  if (options.config) args.push('--config', options.config);
  try {
    await runFile(process.execPath, args, { timeout: 5 * 60 * 1000, maxBuffer: 10 * 1024 * 1024 });
  } catch (error) {
    const detail = String(error.stderr || error.stdout || error.message || '').trim().slice(0, 1200);
    throw new Error(`Browser probe failed${detail ? `: ${detail}` : ''}`);
  }
  return input;
}

function parseArgs(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (!value.startsWith('--')) continue;
    const [key, raw] = value.slice(2).split('=');
    if (raw !== undefined) {
      options[key] = raw;
    } else if (argv[index + 1] && !argv[index + 1].startsWith('--')) {
      options[key] = argv[index + 1];
      index += 1;
    } else {
      options[key] = true;
    }
  }
  return options;
}

function renderText(report, files = null) {
  const lines = [
    `${report.domain[0].toUpperCase()}${report.domain.slice(1)} Quality Index`,
    `Score: ${formatScore(report.score)} / 100 (raw ${formatScore(report.rawScore)})`,
    `Target: ${formatScore(report.target)} · floor: ${formatScore(report.floor)} · ready: ${report.ready ? 'yes' : 'no'}`,
    `Surfaces: ${report.surfaces.length} · fingerprint: ${report.fingerprint}`,
    '',
    'Dimensions'
  ];
  for (const dimension of report.dimensions) {
    lines.push(`  ${dimension.label.padEnd(12)} ${formatScore(dimension.score).padStart(5)}  ${dimension.earned}/${dimension.possible}  weight ${dimension.weight}`);
  }
  if (report.criticalFailures.length) lines.push('', `Critical: ${report.criticalFailures.map(item => item.check).join(', ')}`);
  if (report.floorFailures.length) lines.push('', `Below floor: ${report.floorFailures.map(item => `${item.id} ${formatScore(item.score)}`).join(', ')}`);
  if (report.missing.length) lines.push('', `Missing evidence: ${report.missing.map(item => item.check).join(', ')}`);
  if (files) lines.push('', `Wrote ${files.latestJson}, ${files.latestMarkdown}, and ${files.history}`);
  return lines.join('\n');
}

async function readProbe(path) {
  if (!path) throw new Error('No probe input. Pass --input=<probe.json> or use --watch --dry-run.');
  if (!existsSync(path)) throw new Error(`Probe input does not exist: ${path}`);
  let parsed;
  try {
    parsed = JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    throw new Error(`Probe input is not valid JSON: ${error.message}`);
  }
  return parsed;
}

async function readHistory(path) {
  if (!existsSync(path)) return { version: 1, entries: [] };
  try {
    const parsed = JSON.parse(await readFile(path, 'utf8'));
    return parsed && Array.isArray(parsed.entries) ? parsed : { version: 1, entries: [] };
  } catch {
    return { version: 1, entries: [] };
  }
}

async function writeRun(report, markdown, json, options) {
  if (options['no-write']) return null;
  const outDir = options['out-dir'] || DEFAULT_OUT_DIR;
  const latestJson = join(outDir, 'latest.json');
  const latestMarkdown = join(outDir, 'latest.md');
  const historyPath = options.history || join(outDir, 'history.json');
  await mkdir(outDir, { recursive: true });
  await mkdir(dirname(historyPath), { recursive: true });
  const at = new Date().toISOString();
  await writeFile(latestJson, `${JSON.stringify({ ...report, at }, null, 2)}\n`);
  await writeFile(latestMarkdown, markdown);
  const history = await readHistory(historyPath);
  const latest = history.entries.at(-1);
  if (latest?.fingerprint !== report.fingerprint) {
    history.entries.push({
      fingerprint: report.fingerprint,
      at,
      score: report.score,
      ready: report.ready,
      domain: report.domain,
      dimensions: report.dimensions.map(dimension => ({ id: dimension.id, score: dimension.score }))
    });
    await writeFile(historyPath, `${JSON.stringify(history, null, 2)}\n`);
  }
  return { latestJson, latestMarkdown, history: historyPath, historyEntries: history.entries.length };
}

export async function runOnce(options, loaded = null) {
  const config = loaded?.config || await loadLayoutConfig(options.config);
  const input = options.probe ? await runBrowserProbe(options) : options.input;
  const probe = loaded?.probe || await readProbe(input);
  const surfaces = adaptLayoutProbe(probe, config);
  const report = scoreQuality(config, surfaces);
  const markdown = renderMarkdown(report);
  const json = JSON.stringify(report, null, 2);
  const files = await writeRun(report, markdown, json, options);
  return { config, probe, report, markdown, json, files };
}

export async function runCli(argv = process.argv.slice(2), options = {}) {
  const args = { ...parseArgs(argv), ...options };
  if (args.help || args.h) {
    return {
      code: 0,
      output: [
        'Usage: node tools/quality/cli.js --input=<probe.json> [--json|--markdown] [--no-write]',
        '       node tools/quality/cli.js --watch --input=<probe.json> [--until=90 --min-runs=3]',
        '       node tools/quality/cli.js --watch --dry-run',
        '       node tools/quality/cli.js --watch --probe --input=.cache/quality/probe.json --until=90 --min-runs=3',
        '',
        '--input=FILE       Layout probe with surfaces and named observations.',
        '--probe            Run the real browser probe before scoring.',
        '--base=URL         App URL for --probe. Default: http://127.0.0.1:8765',
        '--config=FILE      Quality config. Default: tools/quality/config/layout.json.',
        '--out-dir=DIR      Output directory. Default: .cache/quality.',
        '--history=FILE     Trend file. Default: <out-dir>/history.json.',
        '--json             Print the machine report.',
        '--markdown         Print the Markdown report.',
        '--no-write         Do not write latest files or history.',
        '--watch            Repeat. Add --probe to regenerate browser evidence each run.',
        '--dry-run          Print the watch vector and exit.',
        '--iterations=N     Stop after N watch runs. 0 means forever.',
        '--interval=MS      Delay between watch runs. Default: 5000.',
        '--until=SCORE      Stop at or above this score. Default: config.target.',
        '--min-runs=N       Required consecutive passing runs. Default: 3.'
      ].join('\n')
    };
  }
  const config = await loadLayoutConfig(args.config);
  if (args.watch) return runWatch(args, config);
  try {
    const run = await runOnce(args, { config });
    if (args.json) return { code: 0, output: run.json, report: run.report, files: run.files };
    if (args.markdown) return { code: 0, output: run.markdown, report: run.report, files: run.files };
    return { code: 0, output: renderText(run.report, run.files), report: run.report, files: run.files };
  } catch (error) {
    return { code: 1, output: `Quality run failed: ${error.message}` };
  }
}

async function runWatch(args, config) {
  const vector = describeVector(config);
  if (args['dry-run']) {
    return {
      code: 0,
      output: `Watch plan: ${vector.routes.join(', ')} at ${vector.viewports.join(', ')} (${vector.surfaces} surfaces).\nNo browser was launched.`
    };
  }
  const until = Number(args.until || config.target);
  const minRuns = Math.max(1, Number(args['min-runs'] || 3));
  const iterations = Math.max(0, Number(args.iterations || 0));
  const interval = Math.max(0, Number(args.interval || 5000));
  let consecutive = 0;
  let lastFingerprint = null;
  let runs = 0;
  const lines = [];
  while (true) {
    let run;
    try {
      run = await runOnce(args, { config });
    } catch (error) {
      return { code: 1, output: `Quality watch failed: ${error.message}` };
    }
    runs += 1;
    const same = run.report.fingerprint === lastFingerprint;
    consecutive = same && run.report.score >= until && run.report.ready ? consecutive + 1 : (run.report.score >= until && run.report.ready ? 1 : 0);
    lastFingerprint = run.report.fingerprint;
    lines.push(`Run ${runs}: ${formatScore(run.report.score)} · ready ${run.report.ready ? 'yes' : 'no'} · streak ${consecutive}/${minRuns} · ${run.report.fingerprint}`);
    if (consecutive >= minRuns) {
      lines.push(`Stop rule met: ${minRuns} consecutive runs at or above ${formatScore(until)}.`);
      break;
    }
    if (iterations && runs >= iterations) break;
    await sleep(interval);
  }
  return { code: 0, output: lines.join('\n'), report: null };
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) {
  const result = await runCli();
  console.log(result.output);
  process.exitCode = result.code;
}
