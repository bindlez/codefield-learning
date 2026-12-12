// One command for the first-demo gate.
//
//   npm run release:check
//   node tools/release-readiness.js --quick
//   node tools/release-readiness.js --skip-tests --skip-sites
//
// It runs the real build, the full test suite, the responsive layout audit, the
// repeatable browser performance benchmark, the demo-path probe and the static
// site check. It writes a machine report, a Markdown summary and a scorecard.
// A missing phase never earns points.

import {spawn} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {scoreEvidence, renderMarkdown, renderScorecard} from './release-score.js';
import {uiCaptures} from './route-catalog.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => {
  if (value.startsWith('--')) pairs.push([value.slice(2), all[index + 1]?.startsWith('--') ? 'true' : all[index + 1]]);
  return pairs;
}, []));
const skip = new Set(process.argv.slice(2).filter(value => value.startsWith('--skip-')).map(value => value.slice(7)));
const quick = process.argv.includes('--quick');
const previewRun = quick || skip.size > 0;
const base = (args.base || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const runId = new Date().toISOString().replace(/[:.]/g, '-');
const cache = join(root, '.cache', 'release', runId);
const docs = join(root, 'docs');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const round = value => Math.round(Number(value) * 10) / 10;
const widths = quick
  ? '390x844,768x1024,1024x768,1440x900'
  : '320x568,360x800,375x667,390x844,393x852,412x915,430x932,600x960,768x1024,780x800,820x1180,844x390,932x430,1024x768,1200x800,1440x900,1512x950';
const routes = 'playground,practice,learn,leetcode';

await mkdir(cache, {recursive: true});
let server = null;

async function reachable() {
  try {
    const response = await fetch(`${base}/app/index.html`, {signal: AbortSignal.timeout(3000)});
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await reachable()) return;
  console.log(`Starting the local server at ${base} ...`);
  server = spawn(process.execPath, ['server.js'], {cwd: root, stdio: 'ignore', windowsHide: true});
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await reachable()) return;
    await sleep(200);
  }
  throw Error(`Codefield is not answering at ${base}. Start it with: node server.js`);
}

function run(command, commandArgs, logName, timeout = 15 * 60 * 1000) {
  return new Promise(resolve => {
    const child = spawn(command, commandArgs, {
      cwd: root,
      shell: command === npm && process.platform === 'win32',
      windowsHide: true
    });
    let output = '';
    const collect = chunk => { output = (output + chunk.toString()).slice(-12 * 1024 * 1024); };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      output += '\n[release-check] command timed out\n';
    }, timeout);
    child.on('error', error => {
      clearTimeout(timer);
      resolve({status: -1, output: output + '\n' + (error?.message || error)});
    });
    child.on('close', code => {
      clearTimeout(timer);
      resolve({status: code, output});
    });
  });
}

async function writeLog(name, output) {
  await writeFile(join(cache, name), output || '');
}

function parseTestSummary(output) {
  const read = label => [...output.matchAll(new RegExp(`(?:ℹ|#)\\s*${label}\\s+(\\d+)`, 'g'))].map(match => Number(match[1]));
  const totals = read('tests');
  const passes = read('pass');
  const fails = read('fail');
  const skipped = read('skipped');
  const sum = values => values.reduce((total, value) => total + value, 0);
  if (!totals.length) return {total: 0, pass: 0, fail: 0, skipped: 0};
  return {
    total: sum(totals),
    pass: sum(passes.slice(-totals.length)),
    fail: sum(fails.slice(-totals.length)),
    skipped: sum(skipped.slice(-totals.length))
  };
}

async function main() {
  const started = Date.now();
  await ensureServer();
  console.log('Build ...');
  const buildRun = await run(npm, ['run', 'build'], 'build.log');
  await writeLog('build.log', buildRun.output);
  const build = {ok: buildRun.status === 0, ms: Date.now() - started, status: buildRun.status};
  if (!build.ok) console.error('Build failed; later phases still run so the report can show the failure.');

  let tests = {ok: false, unknown: true, total: 0, pass: 0, fail: 0, skipped: 0};
  if (!skip.has('tests')) {
    console.log('Tests ...');
    const testStarted = Date.now();
    const testRun = await run(npm, ['test'], 'tests.log', 12 * 60 * 1000);
    await writeLog('tests.log', testRun.output);
    const summary = parseTestSummary(testRun.output);
    tests = {...summary, ok: testRun.status === 0 && summary.fail === 0 && summary.total > 0, ms: Date.now() - testStarted, status: testRun.status};
  }

  let layout = {failed: 0, passed: 0, total: 0, failures: []};
  if (!skip.has('layout')) {
    console.log(`Layout audit (${quick ? 'quick' : 'full'} matrix) ...`);
    const layoutRun = await run(process.execPath, ['tools/layout-audit.js', base, `--widths=${widths}`, `--routes=${routes}`], 'layout.log', 12 * 60 * 1000);
    await writeLog('layout.log', layoutRun.output);
    try {
      const start = layoutRun.output.indexOf('{');
      const end = layoutRun.output.lastIndexOf('}');
      const parsed = JSON.parse(layoutRun.output.slice(start, end + 1));
      layout = {
        failed: parsed.summary?.failed ?? parsed.failed?.length ?? 0,
        passed: parsed.summary?.passed ?? 0,
        total: parsed.summary?.total ?? 0,
        failures: (parsed.failed || []).slice(0, 20).map(item => item.name)
      };
    } catch {
      layout = {failed: 1, passed: 0, total: 0, failures: ['layout audit did not return JSON']};
    }
  }

  let methodExplorer = {unknown: true, ok: false, total: 0, passed: 0, failed: 0, checks: []};
  if (!skip.has('methods')) {
    console.log('Method explorer cards ...');
    const cards = [
      ['editor02', 'method-explorer.json', 'editor02.log'],
      ['phone02', 'phone02.json', 'phone02.log'],
      ['phone02c', 'phone02c.json', 'phone02c.log']
    ];
    const checks = [];
    let passed = 0;
    let total = 0;
    let ok = true;
    let unknown = false;
    for (const [card, file, log] of cards) {
      const methodRun = await run(process.execPath, ['tools/phone-layout-check.mjs', '--card', card, '--base', base, '--out', join(cache, file)], log, 6 * 60 * 1000);
      await writeLog(log, methodRun.output);
      try {
        const parsed = JSON.parse(await readFile(join(cache, file), 'utf8'));
        checks.push(...(parsed.checks || []));
        passed += parsed.passed || 0;
        total += parsed.total || 0;
        if (methodRun.status !== 0 || parsed.failed !== 0 || !(parsed.total > 0)) ok = false;
      } catch {
        unknown = true;
        ok = false;
        checks.push({name: `${card} check`, ok: false, detail: 'did not return JSON'});
      }
    }
    methodExplorer = {ok: ok && !unknown, unknown, total, passed, failed: total - passed, checks};
  }

  let perf = {results: [], unknown: true};
  if (!skip.has('perf')) {
    console.log('Performance ...');
    const perfRun = await run(process.execPath, ['tools/perf-benchmark.js', '--mode', 'browser', '--base', base, '--reps', '1', '--out', join(cache, 'perf-raw.json')], 'perf.log', 5 * 60 * 1000);
    await writeLog('perf.log', perfRun.output);
    try {
      const raw = JSON.parse(await readFile(join(cache, 'perf-raw.json'), 'utf8'));
      const results = raw.browser?.results || [];
      perf = {
        unknown: !results.length,
        viewport: raw.browser?.viewport || '',
        results: results.map(result => ({
          pathname: result.pathname,
          loadMs: round(result.cold?.loadMs ?? result.loadMs ?? 0),
          lcpMs: round(result.cold?.lcpMs || result.lcpMs || 0),
          longTaskMs: round(result.cold?.longTaskMs ?? result.longTaskMs ?? 0),
          heapUsedBytes: result.heapUsedBytes || 0
        }))
      };
    } catch {
      perf = {results: [], unknown: true};
    }
  }

  let probe = {unknown: true, pages: [], core: {steps: []}, a11y: {}, memory: {}, interaction: {}, run: {}};
  if (!skip.has('probe')) {
    console.log('Demo path, interaction and memory probe ...');
    const probeRun = await run(process.execPath, ['tools/release-probe.js', '--base', base, '--out', join(cache, 'probe.json')], 'probe.log', 5 * 60 * 1000);
    await writeLog('probe.log', probeRun.output);
    try {
      probe = JSON.parse(await readFile(join(cache, 'probe.json'), 'utf8'));
    } catch {
      probe = {unknown: true, pages: [], core: {steps: []}, a11y: {}, memory: {}, interaction: {}, run: {}};
    }
  }

  let sites = {ok: false, detail: 'Static site check skipped.'};
  if (!skip.has('sites')) {
    console.log('Static site stage and check ...');
    const stageRun = await run(npm, ['run', 'sites:stage'], 'sites-stage.log', 4 * 60 * 1000);
    const checkRun = await run(npm, ['run', 'sites:check'], 'sites-check.log', 4 * 60 * 1000);
    await writeLog('sites.log', stageRun.output + '\n' + checkRun.output);
    sites = {
      ok: stageRun.status === 0 && checkRun.status === 0,
      detail: stageRun.status === 0 && checkRun.status === 0 ? 'Stage and Worker check passed.' : 'The deployable static tree did not match.'
    };
  }

  const ledger = JSON.parse(await readFile(join(docs, 'ui-history.json'), 'utf8'));
  const latest = ledger.snapshots?.at(-1);
  const ui = {
    ok: Boolean(latest?.fingerprint && latest.visualFingerprint === latest.fingerprint && (latest.images?.length || 0) >= uiCaptures.length),
    fingerprint: latest?.fingerprint || '',
    images: latest?.images?.length || 0,
    detail: latest
      ? `${latest.images?.length || 0}/${uiCaptures.length} current visual frames`
      : 'No visual history snapshot.'
  };

  const evidence = {
    generatedAt: new Date().toISOString(),
    fingerprint: ui.fingerprint,
    meta: {runId, base, quick, durationMs: Date.now() - started, logs: cache},
    build,
    tests,
    layout,
    methodExplorer,
    perf,
    probe,
    sites,
    ui
  };
  const report = scoreEvidence(evidence);
  report.durationMs = Date.now() - started;
  report.evidence = evidence.meta;

  let history = [];
  const historyPath = join(docs, 'release-history.json');
  try {
    const parsed = JSON.parse(await readFile(historyPath, 'utf8'));
    history = Array.isArray(parsed) ? parsed : [];
  } catch {}
  history.push({at: report.generatedAt, total: report.total, status: report.status, fingerprint: report.fingerprint, blockers: report.blockers.length});
  history = history.slice(-30);

  if (previewRun) {
    report.status = 'preview';
    report.total = Math.min(99, report.total);
    report.blockers.unshift({
      id: 'gate:full',
      label: 'Full release evidence required',
      pointsLost: 0,
      detail: 'A quick run or a skipped phase cannot certify a release.'
    });
    await writeFile(join(cache, 'preview-report.json'), JSON.stringify(report, null, 2) + '\n');
    await writeFile(join(cache, 'preview-scorecard.html'), renderScorecard(report, history));
    console.log('');
    console.log(`PREVIEW ONLY ${report.total}/100 · not a release verdict`);
    console.log(`Preview report: ${join(cache, 'preview-report.json')}`);
    console.log('Run npm run release:check with no --quick or --skip flags for the release verdict.');
    process.exitCode = 1;
    return;
  }

  await writeFile(join(docs, 'release-readiness.json'), JSON.stringify(report, null, 2) + '\n');
  await writeFile(join(docs, 'release-readiness.md'), renderMarkdown(report));
  await writeFile(join(docs, 'release-scorecard.html'), renderScorecard(report, history));
  await writeFile(historyPath, JSON.stringify(history, null, 2) + '\n');

  console.log('');
  console.log(`DEMO READINESS ${report.total}/100 · ${report.status.toUpperCase()}`);
  for (const dimension of report.dimensions) console.log(`  ${dimension.label.padEnd(18)} ${String(dimension.score).padStart(5)}%  ${dimension.earned}/${dimension.points}`);
  if (report.blockers.length) {
    console.log('\nBlockers:');
    for (const blocker of report.blockers) console.log(`  - ${blocker.label}: ${blocker.detail}`);
  }
  console.log(`\nReport: docs/release-readiness.json`);
  console.log(`Scorecard: docs/release-scorecard.html`);
  console.log(`Logs: ${cache}`);
  if (report.status !== 'ready') process.exitCode = 1;
}

main().catch(error => {
  console.error(error.stack || error.message || error);
  process.exitCode = 2;
}).finally(async () => {
  if (server) {
    server.kill();
    await sleep(250);
  }
});
