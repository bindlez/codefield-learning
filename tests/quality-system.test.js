import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatScore, renderMarkdown, scoreQuality, validateConfig } from '../tools/quality/score-model.js';
import { adaptLayoutProbe, describeVector, loadLayoutConfig } from '../tools/quality/layout-adapter.js';
import { runCli } from '../tools/quality/cli.js';
import { browserCleanupScript, stopBrowserProfile } from '../tools/quality/browser-cleanup.js';
import { isPaneScrollEdge, settleRunCheck } from '../tools/quality/probe-rules.js';

const fixturePath = fileURLToPath(new URL('../tools/quality/fixtures/layout-sample.json', import.meta.url));
const fixture = JSON.parse(await readFile(fixturePath, 'utf8'));
const config = await loadLayoutConfig();

function allPassSurface(id = 'surface') {
  const observations = {};
  for (const dimension of config.dimensions) for (const check of dimension.checks) observations[check.id] = true;
  return { id, route: id, viewport: '1440x900', observations };
}

test('the layout config has four weighted dimensions and eighteen checks', () => {
  assert.deepEqual(validateConfig(config), []);
  assert.deepEqual(config.dimensions.map(dimension => dimension.weight), [30, 20, 30, 20]);
  assert.equal(config.dimensions.flatMap(dimension => dimension.checks).length, 18);
  assert.equal(config.dimensions.flatMap(dimension => dimension.checks).filter(check => check.critical).length, 6);
  assert.equal(config.floor, 80);
  assert.equal(config.target, 90);
});

test('a full pass scores 100 and is ready', () => {
  const report = scoreQuality(config, [allPassSurface()]);
  assert.equal(report.score, 100);
  assert.equal(report.rawScore, 100);
  assert.equal(report.ready, true);
  assert.deepEqual(report.criticalFailures, []);
  assert.deepEqual(report.floorFailures, []);
  assert.deepEqual(report.missing, []);
  assert.equal(report.dimensions.find(dimension => dimension.id === 'complete').score, 100);
});

test('missing evidence is a failure, never a pass', () => {
  const surface = allPassSurface();
  delete surface.observations['primary-actions'];
  const report = scoreQuality(config, [surface]);
  assert.equal(report.dimensions.find(dimension => dimension.id === 'complete').score, 80);
  assert.ok(report.missing.some(item => item.check === 'primary-actions'));
  assert.equal(report.ready, false);
});

test('a failed critical check caps the score at 89.9', () => {
  const surface = allPassSurface();
  surface.observations['no-overlap'] = false;
  const report = scoreQuality(config, [surface]);
  assert.equal(report.rawScore, 94);
  assert.equal(report.criticalCap, 89.9);
  assert.equal(report.score, 89.9);
  assert.equal(report.ready, false);
  assert.deepEqual(report.criticalFailures.map(item => item.check), ['no-overlap']);
});

test('a dimension below the floor blocks readiness even above the target', () => {
  const report = scoreQuality(config, adaptLayoutProbe(fixture, config));
  assert.equal(formatScore(report.score), '91.0');
  assert.deepEqual(report.floorFailures.map(item => item.id), ['efficient']);
  assert.equal(report.dimensions.find(dimension => dimension.id === 'efficient').score, 75);
  assert.equal(report.ready, false);
});

test('the same model scores a non-layout domain without code changes', () => {
  const lessonConfig = {
    domain: 'lesson',
    version: 1,
    target: 80,
    floor: 50,
    dimensions: [
      {
        id: 'clarity',
        label: 'Clarity',
        weight: 60,
        checks: [
          { id: 'one-goal', weight: 1, critical: true },
          { id: 'plain-language', weight: 1 }
        ]
      },
      {
        id: 'pace',
        label: 'Pace',
        weight: 40,
        checks: [{ id: 'short-sections', weight: 1 }]
      }
    ]
  };
  const report = scoreQuality(lessonConfig, [{
    id: 'lesson-1',
    observations: { 'one-goal': true, 'plain-language': false, 'short-sections': true }
  }]);
  assert.equal(report.domain, 'lesson');
  assert.equal(report.dimensions.find(dimension => dimension.id === 'clarity').score, 50);
  assert.equal(report.dimensions.find(dimension => dimension.id === 'pace').score, 100);
  assert.equal(report.score, 70);
  assert.equal(report.ready, false);
  assert.deepEqual(report.criticalFailures, []);
});

test('the layout adapter maps surfaces, rejects unknown checks, and prints its vector', () => {
  const surfaces = adaptLayoutProbe(fixture, config);
  assert.equal(surfaces.length, 2);
  assert.equal(surfaces[0].route, 'playground');
  assert.equal(surfaces[1].viewport, '390x844');
  assert.throws(() => adaptLayoutProbe({
    domain: 'layout',
    surfaces: [{ id: 'x', observations: { 'not-a-check': true } }]
  }, config), /unknown checks/);
  assert.throws(() => adaptLayoutProbe({
    domain: 'document',
    surfaces: [{ id: 'x', observations: {} }]
  }, config), /does not match/);
  const vector = describeVector(config);
  assert.equal(vector.routes.length, 4);
  assert.equal(vector.viewports.length, 5);
  assert.equal(vector.surfaces, 20);
});

test('markdown output keeps the score, dimensions, and checks', () => {
  const report = scoreQuality(config, adaptLayoutProbe(fixture, config));
  const markdown = renderMarkdown(report);
  assert.match(markdown, /Layout quality/);
  assert.match(markdown, /91\.0 \/ 100/);
  assert.match(markdown, /\| Efficient \| 20 \| 75\.0 \|/);
  assert.match(markdown, /\| No panel overlap \| Effective \| pass \|/);
});

test('the CLI writes JSON, Markdown, and one history entry', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'quality-'));
  try {
    const json = await runCli(['--input', fixturePath, '--json', '--out-dir', directory]);
    assert.equal(json.code, 0);
    const parsed = JSON.parse(json.output);
    assert.equal(parsed.schema, 'codefield.quality.v1');
    assert.equal(parsed.domain, 'layout');
    assert.equal(formatScore(parsed.score), '91.0');
    assert.equal(parsed.ready, false);
    assert.equal(parsed.surfaces.length, 2);
    const latest = JSON.parse(await readFile(join(directory, 'latest.json'), 'utf8'));
    assert.equal(latest.fingerprint, parsed.fingerprint);
    assert.ok(latest.at);
    const markdown = await readFile(join(directory, 'latest.md'), 'utf8');
    assert.match(markdown, /# Layout quality/);
    const history = JSON.parse(await readFile(join(directory, 'history.json'), 'utf8'));
    assert.equal(history.entries.length, 1);
    assert.equal(history.entries[0].fingerprint, parsed.fingerprint);

    const second = await runCli(['--input', fixturePath, '--json', '--out-dir', directory]);
    assert.equal(second.code, 0);
    const nextHistory = JSON.parse(await readFile(join(directory, 'history.json'), 'utf8'));
    assert.equal(nextHistory.entries.length, 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('the CLI supports Markdown, dry-run, and one watch iteration', async () => {
  const markdown = await runCli(['--input', fixturePath, '--markdown', '--no-write']);
  assert.equal(markdown.code, 0);
  assert.match(markdown.output, /# Layout quality/);
  const dry = await runCli(['--watch', '--dry-run']);
  assert.equal(dry.code, 0);
  assert.match(dry.output, /Watch plan: playground, practice, learn, leetcode/);
  assert.match(dry.output, /20 surfaces/);
  const watch = await runCli(['--watch', '--input', fixturePath, '--iterations', '1', '--no-write']);
  assert.equal(watch.code, 0);
  assert.match(watch.output, /Run 1: 91\.0/);
});

test('pane scroll exceptions cover only documented split-pane edges', () => {
  assert.equal(isPaneScrollEdge(['statement'], ['problem-grid']), true);
  assert.equal(isPaneScrollEdge(['workbench', 'is-wide'], ['problem-grid', 'has-results']), true);
  assert.equal(isPaneScrollEdge(['problem-list'], ['practice-page']), true);
  assert.equal(isPaneScrollEdge(['insights-panel'], ['lesson-main']), true);
  assert.equal(isPaneScrollEdge(['details'], ['lesson-main']), false);
  assert.equal(isPaneScrollEdge(['insights-panel'], ['workbench-scroll']), false);
  assert.equal(isPaneScrollEdge(['battle-body'], ['practice-page']), true);
  assert.equal(isPaneScrollEdge(['battle-body'], ['lesson-main']), false);
  assert.equal(isPaneScrollEdge(['statement'], ['some-panel']), false);
  assert.equal(isPaneScrollEdge(['problem-list'], ['problem-grid']), false);
});

test('browser cleanup targets only the temporary Chrome or Edge profile', () => {
  const script = browserCleanupScript('C:\\Temp\\codefield-quality-test');
  assert.match(script, /chrome\.exe/);
  assert.match(script, /msedge\.exe/);
  assert.match(script, /codefield-quality-test/);
  const calls = [];
  const run = (command, args) => { calls.push([command, args]); return ''; };
  assert.equal(stopBrowserProfile('C:\\Temp\\codefield-quality-test', { platform: 'win32', run }), true);
  assert.equal(calls[0][0], 'powershell.exe');
  assert.match(calls[0][1].join(' '), /chrome\.exe/);
});

test('browser cleanup falls back to the spawned process tree', () => {
  const calls = [];
  const run = (command) => {
    calls.push(command);
    if (command === 'powershell.exe') throw Error('blocked');
    return '';
  };
  assert.equal(stopBrowserProfile('C:\\Temp\\codefield-quality-test', {
    platform: 'win32', browser: { pid: 42 }, run
  }), true);
  assert.deepEqual(calls, ['powershell.exe', 'taskkill']);
});

test('a retry cannot turn a first-run failure into a pass', () => {
  assert.deepEqual(settleRunCheck(true, false), {
    pass: true, attempts: 1, firstAttemptPass: true, retried: false
  });
  assert.deepEqual(settleRunCheck(false, true), {
    pass: false, attempts: 2, firstAttemptPass: false, retried: true, retryPassed: true
  });
  assert.deepEqual(settleRunCheck(false, false), {
    pass: false, attempts: 2, firstAttemptPass: false, retried: true, retryPassed: false
  });
});

test('an invalid config names the broken rule', () => {
  const broken = structuredClone(config);
  broken.dimensions[0].weight = 20;
  const errors = validateConfig(broken);
  assert.ok(errors.some(error => error.includes('sum to 100')));
  const duplicate = structuredClone(config);
  duplicate.dimensions[1].id = 'complete';
  assert.ok(validateConfig(duplicate).some(error => error.includes('duplicated')));
});
