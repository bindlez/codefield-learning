import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DIMENSIONS, SCOPE, scoreEvidence, renderMarkdown, renderScorecard} from '../tools/release-score.js';

const core = (id, ok = true) => ({id, ok, detail: ok ? 'checked' : 'failed'});

function passingEvidence(overrides = {}) {
  const base = {
    generatedAt: '2026-12-10T12:00:00.000Z',
    fingerprint: 'a'.repeat(64),
    build: {ok: true, ms: 1200},
    tests: {ok: true, total: 950, pass: 947, fail: 0, skipped: 3},
    layout: {failed: 0, total: 64, passed: 64},
    methodExplorer: {
      ok: true,
      passed: 5,
      total: 5,
      checks: [
        {name: '760x800: 780 split pass', ok: true},
        {name: '780x800: 780 split pass', ok: true},
        {name: '899x800: 780 split pass', ok: true},
        {name: '900x800: 780 split pass', ok: true},
        {name: '1440x900: 780 split pass', ok: true}
      ]
    },
    perf: {results: [
      {pathname: '/app/index.html', loadMs: 900, longTaskMs: 0},
      {pathname: '/app/learn.html', loadMs: 1100, longTaskMs: 20},
      {pathname: '/app/practice.html', loadMs: 1000, longTaskMs: 0},
      {pathname: '/app/learning-lab.html', loadMs: 800, longTaskMs: 0}
    ]},
    probe: {
      pages: [
        {route: 'playground', ok: true, cls: 0.02, consoleErrors: [], failedRequests: []},
        {route: 'learn', ok: true, cls: 0.03, consoleErrors: [], failedRequests: []},
        {route: 'practice', ok: true, cls: 0.02, consoleErrors: [], failedRequests: []}
      ],
      core: {
        steps: ['completionHover', 'keyboardPreview', 'transform', 'order', 'leaveCloses', 'clickPins', 'noPreviewNote'].map(id => core(id)),
        consoleErrors: [],
        failedRequests: []
      },
      a11y: {unlabeled: [], duplicateVisibleIds: [], imagesNoAlt: []},
      load: {readyMs: 1200},
      interaction: {p95: 24, samples: [20, 24, 22, 30]},
      memory: {afterBytes: 55 * 1048576, growthPct: 1.5, nodeGrowth: 4, listenerGrowth: 2, cycles: 20},
      run: {ok: true, ms: 120, language: 'javascript'}
    },
    sites: {ok: true},
    ui: {ok: true, images: 6}
  };
  return {...base, ...overrides, probe: {...base.probe, ...(overrides.probe || {})}};
}

test('the demo dimensions add up to exactly 100 points', () => {
  assert.equal(DIMENSIONS.reduce((sum, dimension) => sum + dimension.points, 0), 100);
  assert.match(SCOPE, /desktop and tablet core loop/);
});

test('a fully proven demo scores 100 and is ready', () => {
  const report = scoreEvidence(passingEvidence());
  assert.equal(report.total, 100);
  assert.equal(report.status, 'ready');
  assert.equal(report.blockers.length, 0);
  assert.equal(report.gaps.length, 0);
  assert.equal(report.metrics.tests.fail, 0);
  assert.match(renderMarkdown(report), /READY FOR A TESTABLE DEMO/);
});

test('one failed test blocks release and names the lost points', () => {
  const report = scoreEvidence(passingEvidence({tests: {ok: false, total: 950, pass: 946, fail: 1, skipped: 3}}));
  assert.equal(report.status, 'blocked');
  assert.equal(report.total, 88);
  assert.ok(report.blockers.some(item => item.id === 'tests'));
});

test('slow interaction blocks the demo even when everything else passes', () => {
  const report = scoreEvidence(passingEvidence({probe: {interaction: {p95: 240, samples: [200, 240]}}}));
  assert.equal(report.status, 'blocked');
  assert.equal(report.total, 97);
  assert.ok(report.blockers.some(item => item.id === 'perf:interaction'));
});

test('a layout failure keeps partial layout points but blocks release', () => {
  const report = scoreEvidence(passingEvidence({layout: {failed: 2, total: 64, passed: 62}}));
  assert.equal(report.status, 'blocked');
  assert.ok(report.total > 98 && report.total < 100);
  assert.equal(report.dimensions.find(d => d.id === 'layout').earned, 19.5);
});

test('a single layout failure cannot print 100, even when its point loss is tiny', () => {
  const report = scoreEvidence(passingEvidence({layout: {failed: 1, total: 1000, passed: 999}}));
  assert.equal(report.status, 'blocked');
  assert.equal(report.total, 99);
  assert.equal(report.dimensions.find(d => d.id === 'layout').earned, 19.9);
  assert.equal(report.blockers[0].pointsLost, 0.1);
});

test('missing evidence scores zero instead of quietly passing', () => {
  const report = scoreEvidence({});
  assert.equal(report.total, 0);
  assert.equal(report.status, 'blocked');
  const positivePointGaps = report.gaps.filter(item => item.pointsLost > 0);
  assert.ok(positivePointGaps.length > 0);
  assert.ok(positivePointGaps.every(item => item.pointsLost > 0));
  const method780 = report.gaps.find(item => item.id === 'layout:method780');
  assert.ok(method780, 'the zero-point 780 px hard gate is still reported');
  assert.equal(method780.pointsLost, 0);
  assert.ok(report.blockers.some(item => item.id === 'layout:method780'));
  assert.ok(report.gaps.some(item => /No test evidence/.test(item.detail)));
});

test('a CLS gap lowers the score to partial without blocking the first demo', () => {
  const report = scoreEvidence(passingEvidence({
    probe: {pages: [
      {route: 'playground', ok: true, cls: 1.76, consoleErrors: [], failedRequests: []},
      {route: 'learn', ok: true, cls: 1.2, consoleErrors: [], failedRequests: []},
      {route: 'practice', ok: true, cls: 1.1, consoleErrors: [], failedRequests: []}
    ]}
  }));
  assert.equal(report.status, 'partial');
  assert.equal(report.total, 98);
  assert.equal(report.blockers.length, 0);
  assert.ok(report.gaps.some(item => item.id === 'perf:cls'));
});

test('over-budget memory and failed requests block and are visible', () => {
  const report = scoreEvidence(passingEvidence({
    probe: {
      memory: {afterBytes: 140 * 1048576, growthPct: 22, nodeGrowth: 900, listenerGrowth: 500, cycles: 20},
      pages: [
        {route: 'playground', ok: false, consoleErrors: ['boom'], failedRequests: ['GET /missing.js']},
        {route: 'learn', ok: true, consoleErrors: [], failedRequests: []},
        {route: 'practice', ok: true, consoleErrors: [], failedRequests: []}
      ],
      core: {
        steps: ['completionHover', 'keyboardPreview', 'transform', 'order', 'leaveCloses', 'clickPins', 'noPreviewNote'].map(id => core(id)),
        consoleErrors: ['boom'],
        failedRequests: ['GET /missing.js']
      }
    }
  }));
  assert.equal(report.status, 'blocked');
  assert.ok(report.blockers.some(item => item.id === 'memory:heap'));
  assert.ok(report.blockers.some(item => item.id === 'release:requests'));
  assert.equal(report.metrics.heapMb, 140);
});

test('the scorecard renders the scope, checks and safe text', () => {
  const report = scoreEvidence(passingEvidence());
  report.scope = 'First testable demo <script>alert(1)</script>';
  const html = renderScorecard(report, [{at: '2026-12-09', total: 80}, {at: '2026-12-10', total: 100}]);
  assert.match(html, /DEMO READY/);
  assert.match(html, /First testable demo/);
  assert.match(html, /Outside this gate/);
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});
