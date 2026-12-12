// Pure scoring for the first testable demo gate.
//
// This module has no side effects so the rules can be tested without a browser.
// A point is earned only when its evidence exists and passes. A missing result
// never counts as a pass. The total is 100 points, but 100 means "this demo
// contract is green", not "the whole product is finished".

export const SCOPE = 'First testable demo: the desktop and tablet core loop';
export const OUT_OF_SCOPE = [
  'PWA install, offline shell and native phone chrome',
  'Real iPhone and Android device checks',
  'Screen-reader sign-off',
  'Long soak tests and worker memory',
  'Throttled 3G/CPU and real-phone performance checks',
  'Security isolation for untrusted code',
  'Hosted-network and production deploy checks'
];

export const DIMENSIONS = [
  {
    id: 'correctness',
    label: 'Correctness',
    points: 25,
    description: 'The shipped code passes its tests, builds, opens its core routes, and runs code.'
  },
  {
    id: 'core',
    label: 'Core experience',
    points: 20,
    description: 'The method card opens, explains, previews, closes and pins correctly.'
  },
  {
    id: 'layout',
    label: 'Layout and UI',
    points: 20,
    description: 'Every checked viewport is reachable, legible and free of clipped content.'
  },
  {
    id: 'performance',
    label: 'Performance',
    points: 15,
    description: 'Loads and the method-card interaction stay inside the demo budgets.'
  },
  {
    id: 'memory',
    label: 'Memory',
    points: 10,
    description: 'The page heap and listener count stay bounded after repeated use.'
  },
  {
    id: 'release',
    label: 'Release integrity',
    points: 10,
    description: 'No errors, no failed requests, and the deployable tree matches the source.'
  }
];

const finite = value => Number.isFinite(Number(value));
const num = value => (finite(value) ? Number(value) : null);
const list = value => (Array.isArray(value) ? value : []);
const mb = bytes => (finite(bytes) ? Math.round(Number(bytes) / 1048576 * 10) / 10 : null);

function check(id, label, points, pass, detail, hard = true, options = {}) {
  const unknown = Boolean(options.unknown);
  return {
    id,
    label,
    points,
    hard,
    // Missing evidence is never a pass, even when the empty list "looks clean".
    pass: !unknown && Boolean(pass),
    unknown,
    earned: !unknown && pass ? points : 0,
    detail: detail || ''
  };
}

function coreStep(probe, id) {
  return list(probe?.core?.steps).find(step => step.id === id) || null;
}

export function scoreEvidence(evidence = {}) {
  const build = evidence.build || {};
  const tests = evidence.tests || {};
  const layout = evidence.layout || {};
  const methodExplorer = evidence.methodExplorer || {};
  const probe = evidence.probe || {};
  const perf = evidence.perf || {};
  const sites = evidence.sites || {};
  const ui = evidence.ui || {};
  const pages = list(probe.pages);
  const perfPages = list(perf.results);
  const a11y = probe.a11y || {};
  const memory = probe.memory || {};
  const interaction = probe.interaction || {};
  const run = probe.run || {};
  const coreErrors = list(probe.core?.consoleErrors);
  const coreFailed = list(probe.core?.failedRequests);
  const checks = [];

  // Correctness
  const testsUnknown = !evidence.tests || !Number(tests.total);
  const testsOk = tests.ok === true && Number(tests.fail) === 0 && Number(tests.total) > 0;
  checks.push(check(
    'tests',
    'Full test suite has zero failures',
    12,
    testsOk,
    testsUnknown
      ? 'No test evidence.'
      : `${tests.pass ?? '?'} pass · ${tests.fail ?? '?'} fail · ${tests.skipped ?? 0} skipped`,
    true,
    { unknown: testsUnknown }
  ));
  checks.push(check('build', 'Production build passes', 5, build.ok === true,
    build.ok ? `${build.ms ? Math.round(build.ms) + ' ms' : 'completed'}` : 'No successful build evidence.',
    true, { unknown: !evidence.build }));
  const routesOk = pages.length >= 3 && pages.every(page => page.ok);
  checks.push(check(
    'routes',
    'Playground, Learn and Practice load without errors',
    4,
    routesOk,
    pages.length
      ? pages.map(page => `${page.route}:${page.ok ? 'ok' : 'fail'}`).join(' · ')
      : 'No route evidence.',
    true,
    { unknown: !pages.length }
  ));
  checks.push(check('run', 'A code run returns real output', 4, run.ok === true,
    run.ok ? `${run.language || 'code'} · ${run.ms ? Math.round(run.ms) + ' ms' : 'output found'}` : (run.detail || 'No successful run evidence.'),
    true, { unknown: !probe.run }));

  // Core experience
  const coreChecks = [
    ['completionHover', 'Completion hover opens the method card', 2],
    ['keyboardPreview', 'Typing, arrows, Enter and Escape control the method preview', 2],
    ['transform', 'Transform preview shows before → after', 4],
    ['order', 'Transform sits below the signature', 3],
    ['leaveCloses', 'Leaving the card closes a hover preview', 3],
    ['clickPins', 'A click keeps the card open', 3],
    ['noPreviewNote', 'A method without a value shows a clear note', 3]
  ];
  for (const [id, label, points] of coreChecks) {
    const step = coreStep(probe, id);
    checks.push(check('core:' + id, label, points, step?.ok === true,
      step?.detail || 'No browser evidence for this step.',
      true, { unknown: !step }));
  }

  // Layout and UI
  const layoutTotal = num(layout.total) || 0;
  const layoutPassed = num(layout.passed) || 0;
  const layoutOk = layout.failed === 0 && layoutTotal > 0;
  // A partial matrix must lose at least a tenth of a point. Rounding 1186/1187
  // up to a full 16 would print 100 while a hard check is still red.
  const layoutEarned = layoutOk ? 16 : layoutTotal ? Math.min(15.9, Math.floor(16 * layoutPassed / layoutTotal * 10) / 10) : 0;
  checks.push({
    id: 'layout:matrix',
    label: 'Responsive layout matrix passes',
    points: 16,
    hard: true,
    pass: layoutOk,
    unknown: !layoutTotal,
    earned: layoutEarned,
    detail: layoutTotal
      ? `${layoutPassed}/${layoutTotal} checks · ${layout.failed || 0} failed${layout.failures?.[0] ? ` · ${layout.failures[0]}` : ''}`
      : 'No layout evidence.'
  });
  const a11yKnown = Array.isArray(a11y.unlabeled) && Array.isArray(a11y.imagesNoAlt);
  const unlabeled = list(a11y.unlabeled);
  const imagesNoAlt = list(a11y.imagesNoAlt);
  checks.push(check('layout:labels', 'Visible controls and images have names', 2, unlabeled.length === 0 && imagesNoAlt.length === 0,
    !a11yKnown
      ? 'No accessibility evidence.'
      : [unlabeled.length ? `${unlabeled.length} unlabeled control${unlabeled.length === 1 ? '' : 's'}` : '', imagesNoAlt.length ? `${imagesNoAlt.length} image${imagesNoAlt.length === 1 ? '' : 's'} without alt` : ''].filter(Boolean).join(' · ') || 'All visible controls and images named.',
    true, { unknown: !a11yKnown }));
  const duplicateKnown = Array.isArray(a11y.duplicateVisibleIds);
  const duplicateIds = list(a11y.duplicateVisibleIds);
  checks.push(check('layout:ids', 'No duplicate visible element IDs', 2, duplicateIds.length === 0,
    !duplicateKnown ? 'No duplicate-ID evidence.' : duplicateIds.length ? duplicateIds.slice(0, 4).join(', ') : 'No duplicate visible IDs.',
    false, { unknown: !duplicateKnown }));
  const methodChecks = list(methodExplorer.checks);
  const methodCheck780 = methodChecks.find(item => String(item.name).startsWith('780x800'));
  const methodKnown = methodChecks.length > 0;
  const methodOk = methodExplorer.ok === true && Boolean(methodCheck780?.ok);
  // EDITOR-02: zero points, but a hard gate. A broken 780 px method split
  // cannot be hidden by a green point total.
  checks.push(check('layout:method780', '780 px Method explorer split passes', 0, methodOk,
    methodKnown
      ? `${methodExplorer.passed}/${methodExplorer.total} checks · ${methodCheck780 ? '780 split pass' : '780 split missing'}`
      : 'No method-explorer evidence.',
    true, { unknown: !methodKnown }));

  // Performance
  const perfLoads = perfPages.map(page => num(page.loadMs)).filter(value => value !== null);
  const slowestPhoneLoad = perfLoads.length ? Math.max(...perfLoads) : null;
  const phoneLoadOk = perfLoads.length >= 3 && slowestPhoneLoad <= 3000;
  checks.push(check(
    'perf:phone',
    'Core routes load in 3.0 s or less at 390 px (local)',
    4,
    phoneLoadOk,
    slowestPhoneLoad === null ? 'No phone-load evidence.' : `slowest ${Math.round(slowestPhoneLoad)} ms across ${perfLoads.length} routes`,
    true,
    { unknown: !perfPages.length }
  ));
  const desktopReady = num(probe.load?.readyMs);
  checks.push(check('perf:desktop', 'Desktop workspace is ready in 2.5 s or less', 4,
    desktopReady !== null && desktopReady <= 2500,
    desktopReady === null ? 'No desktop-load evidence.' : `${Math.round(desktopReady)} ms`,
    true, { unknown: desktopReady === null }));
  const longTaskMax = perfPages.length ? Math.max(...perfPages.map(page => num(page.longTaskMs) || 0)) : null;
  // First-demo budget is 750 ms; the polished target is 200 ms and is recorded
  // as a stretch goal in docs/demo-readiness.md.
  checks.push(check('perf:longTasks', 'Cold load has no long task over 750 ms', 2,
    longTaskMax !== null && longTaskMax <= 750,
    longTaskMax === null ? 'No long-task evidence.' : `max ${Math.round(longTaskMax)} ms · polish target 200 ms`,
    true, { unknown: longTaskMax === null }));
  const clsWorst = pages.length ? Math.max(...pages.map(page => num(page.cls) || 0)) : null;
  // CLS is a real gap, not a release blocker for the first testable demo. Its
  // two points keep the verdict below 100 until visual stability reaches 0.1.
  checks.push(check('perf:cls', 'Visual stability: CLS under 0.1', 2,
    clsWorst !== null && clsWorst < 0.1,
    clsWorst === null ? 'No layout-shift evidence.' : `CLS ${clsWorst} · soft demo gap`,
    false, { unknown: clsWorst === null }));
  const p95 = num(interaction.p95);
  checks.push(check('perf:interaction', 'Method card hover p95 is 150 ms or less', 3,
    p95 !== null && p95 <= 150,
    p95 === null ? 'No interaction evidence.' : `p95 ${Math.round(p95)} ms · ${interaction.samples?.length || 0} samples`,
    true, { unknown: p95 === null }));

  // Memory
  const heapBytes = num(memory.afterBytes);
  checks.push(check('memory:heap', 'Page heap stays under 96 MB', 4,
    heapBytes !== null && heapBytes <= 96 * 1048576,
    heapBytes === null ? 'No heap evidence.' : `${mb(heapBytes)} MB after use`,
    true, { unknown: heapBytes === null }));
  const growth = num(memory.growthPct);
  checks.push(check('memory:growth', 'Heap growth stays under 10% after repeated use', 4,
    growth !== null && growth <= 10,
    growth === null ? 'No heap-growth evidence.' : `${growth > 0 ? '+' : ''}${growth.toFixed(1)}% after ${memory.cycles || 0} cycles`,
    true, { unknown: growth === null }));
  const nodeGrowth = num(memory.nodeGrowth);
  const listenerGrowth = num(memory.listenerGrowth);
  const nodesOk = nodeGrowth !== null && nodeGrowth <= 200 && listenerGrowth !== null && listenerGrowth <= 100;
  checks.push(check('memory:counts', 'DOM nodes and listeners stay bounded', 2, nodesOk,
    nodeGrowth === null || listenerGrowth === null
      ? 'No node/listener evidence.'
      : `${nodeGrowth >= 0 ? '+' : ''}${nodeGrowth} nodes · ${listenerGrowth >= 0 ? '+' : ''}${listenerGrowth} listeners`,
    true, { unknown: nodeGrowth === null || listenerGrowth === null }));

  // Release integrity
  const errorListsKnown = Array.isArray(probe.core?.consoleErrors) && pages.every(page => Array.isArray(page.consoleErrors));
  const errors = [...coreErrors, ...list(pages.flatMap(page => page.consoleErrors || []))];
  checks.push(check('release:console', 'No console errors on the demo path', 3, errors.length === 0,
    !errorListsKnown ? 'No console-error evidence.' : errors.length ? `${errors.length} error${errors.length === 1 ? '' : 's'}` : 'No console errors.',
    true, { unknown: !errorListsKnown }));
  const requestListsKnown = Array.isArray(probe.core?.failedRequests) && pages.every(page => Array.isArray(page.failedRequests));
  const failedRequests = [...coreFailed, ...list(pages.flatMap(page => page.failedRequests || []))];
  checks.push(check('release:requests', 'No failed same-origin requests', 2, failedRequests.length === 0,
    !requestListsKnown ? 'No failed-request evidence.' : failedRequests.length ? failedRequests.slice(0, 3).join(' · ') : 'No failed requests.',
    true, { unknown: !requestListsKnown }));
  checks.push(check('release:sites', 'Deployable static tree matches the checkout', 3, sites.ok === true,
    sites.detail || (sites.ok ? 'Stage and Worker check passed.' : 'No static-site evidence.'),
    true, { unknown: !evidence.sites }));
  checks.push(check('release:ui', 'Visual history belongs to this source', 2, ui.ok === true,
    ui.detail || (ui.ok ? `${ui.images || 0} current frames` : 'The visual history is missing or stale.'),
    true, { unknown: !evidence.ui }));

  const earned = Math.round(checks.reduce((sum, item) => sum + item.earned, 0) * 10) / 10;
  const blockers = checks.filter(item => item.hard && !item.pass);
  // 100 is reserved for a genuinely unblocked demo. A failed hard check caps
  // the score at 99 even when its point loss would round away.
  const total = blockers.length ? Math.min(99, Math.round(earned * 10) / 10) : Math.round(earned * 10) / 10;
  const gaps = checks.filter(item => !item.pass);
  const dimensionFor = item => {
    if (['tests', 'build', 'routes', 'run'].includes(item.id)) return 'correctness';
    if (String(item.id).startsWith('perf:')) return 'performance';
    return String(item.id).split(':')[0];
  };
  for (const item of checks) item.dimension = dimensionFor(item);
  const dimensions = DIMENSIONS.map(dimension => {
    const own = checks.filter(item => item.dimension === dimension.id);
    const points = own.reduce((sum, item) => sum + item.points, 0);
    const got = own.reduce((sum, item) => sum + item.earned, 0);
    return {
      ...dimension,
      points,
      earned: Math.round(got * 10) / 10,
      score: points ? Math.round(got / points * 1000) / 10 : 0,
      checks: own
    };
  });
  const status = blockers.length ? 'blocked' : gaps.length ? 'partial' : 'ready';
  return {
    schema: 1,
    product: 'Codefield',
    scope: SCOPE,
    outOfScope: OUT_OF_SCOPE,
    generatedAt: evidence.generatedAt || new Date().toISOString(),
    fingerprint: evidence.fingerprint || '',
    status,
    total,
    earned,
    possible: 100,
    blockers: blockers.map(item => ({ id: item.id, label: item.label, pointsLost: Math.round((item.points - item.earned) * 10) / 10, detail: item.detail })),
    gaps: gaps.map(item => ({ id: item.id, label: item.label, pointsLost: Math.round((item.points - item.earned) * 10) / 10, detail: item.detail })),
    dimensions,
    metrics: {
      tests: tests.total ? { total: tests.total, pass: tests.pass, fail: tests.fail, skipped: tests.skipped } : null,
      layout: layoutTotal ? { passed: layoutPassed, total: layoutTotal, failed: layout.failed, failures: list(layout.failures).slice(0, 5) } : null,
      phoneSlowestLoadMs: slowestPhoneLoad === null ? null : Math.round(slowestPhoneLoad),
      desktopReadyMs: desktopReady === null ? null : Math.round(desktopReady),
      longTaskMaxMs: longTaskMax === null ? null : Math.round(longTaskMax),
      lcpWorstMs: perfPages.length ? Math.max(...perfPages.map(page => num(page.lcpMs) || 0)) : null,
      clsWorst: pages.length ? Math.max(...pages.map(page => num(page.cls) || 0)) : null,
      hoverP95Ms: p95 === null ? null : Math.round(p95),
      heapMb: mb(heapBytes),
      heapGrowthPct: growth === null ? null : Math.round(growth * 10) / 10,
      nodeGrowth,
      listenerGrowth,
      consoleErrors: errors.length,
      failedRequests: failedRequests.length
    },
    evidence: evidence.meta || {}
  };
}

export function renderMarkdown(report) {
  const status = report.status === 'ready' ? 'READY FOR A TESTABLE DEMO' : report.status === 'partial' ? 'PARTIAL — NO HARD BLOCKERS' : 'BLOCKED';
  const lines = [
    '# Demo readiness',
    '',
    `**${report.total}/100 · ${status}**`,
    '',
    `Scope: ${report.scope}. A 100 score means this demo contract is green. It does not mean the full product is finished.`,
    '',
    '## Dimensions',
    '',
    '| Area | Score | Points |',
    '| --- | ---: | ---: |',
    ...report.dimensions.map(d => `| ${d.label} | ${d.score}% | ${d.earned}/${d.points} |`),
    '',
    '## Hard blockers',
    ''
  ];
  if (!report.blockers.length) lines.push('None.');
  else for (const blocker of report.blockers) lines.push(`- **${blocker.label}**: ${blocker.detail} (−${blocker.pointsLost} points)`);
  lines.push('', '## Remaining gates', '');
  if (!report.gaps.length) lines.push('Every measured gate passes.');
  else for (const gap of report.gaps) lines.push(`- ${gap.label}: ${gap.detail} (−${gap.pointsLost} points)`);
  lines.push('', '## Not in this gate', '');
  for (const item of report.outOfScope) lines.push(`- ${item}`);
  lines.push('', '## Evidence', '', `Generated: ${report.generatedAt}`, `Source fingerprint: ${report.fingerprint || 'not recorded'}`, '');
  lines.push('Run `npm run release:check` after the code is built. Missing evidence never earns points.');
  return lines.join('\n') + '\n';
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

export function renderScorecard(report, history = []) {
  const ready = report.status === 'ready';
  const preview = report.status === 'preview';
  const accent = ready ? '#7cf5c7' : report.status === 'partial' ? '#ffd479' : '#ff7b8a';
  const statusText = ready ? 'DEMO READY' : report.status === 'partial' ? 'ALMOST READY' : preview ? 'PREVIEW ONLY' : 'DEMO BLOCKED';
  const ring = Math.max(0, Math.min(100, report.total));
  const checks = report.dimensions.flatMap(d => d.checks);
  const failed = checks.filter(item => !item.pass);
  const recentHistory = history.slice(-18);
  const historyBars = recentHistory.map((entry, index) => {
    const height = Math.max(4, Math.round(Number(entry.total) || 0));
    const state = ['ready', 'partial', 'blocked'].includes(entry.status) ? entry.status : 'blocked';
    return `<div class="bar ${state}" title="${escapeHtml(entry.at || '')} · ${escapeHtml(entry.total)}/100 · ${escapeHtml(entry.status || '')}"><i style="height:${height}%"></i><span>${Math.round(Number(entry.total) || 0)}${index === recentHistory.length - 1 ? ' now' : ''}</span></div>`;
  }).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Codefield demo readiness</title>
<style>
:root{color-scheme:dark;--bg:#0d0915;--panel:#171021;--panel2:#1e152b;--line:#37294c;--text:#f5efff;--muted:#b6a6cd;--accent:${accent}}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 16% -10%,#3b1c62 0%,transparent 42%),var(--bg);color:var(--text);font:14px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.wrap{max-width:1160px;margin:0 auto;padding:38px 24px 64px}
.kicker{font:600 10px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.19em;color:var(--accent);text-transform:uppercase}
h1{font-size:clamp(30px,5vw,58px);line-height:.98;letter-spacing:-.045em;margin:12px 0 10px;max-width:800px}
.sub{color:var(--muted);max-width:760px;font-size:15px}
.hero{display:grid;grid-template-columns:minmax(240px,320px) 1fr;gap:32px;align-items:center;margin:28px 0 22px;padding:26px;border:1px solid var(--line);border-radius:24px;background:linear-gradient(135deg,#21152f 0%,#140d1e 70%)}
.ring{--p:${ring};width:250px;height:250px;border-radius:50%;margin:auto;display:grid;place-items:center;background:conic-gradient(var(--accent) calc(var(--p)*1%),#2b203b 0);position:relative;box-shadow:0 0 50px color-mix(in srgb,var(--accent) 16%,transparent)}
.ring::before{content:"";position:absolute;inset:14px;border-radius:50%;background:#120b1a;border:1px solid #392a4d}
.ring>div{position:relative;text-align:center}.ring b{display:block;font-size:68px;line-height:.9;letter-spacing:-.07em}.ring small{font:600 10px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.15em;color:var(--muted)}
.status{display:inline-flex;align-items:center;gap:8px;padding:7px 11px;border:1px solid color-mix(in srgb,var(--accent) 40%,transparent);border-radius:999px;color:var(--accent);font:700 10px/1 ui-monospace,Consolas,monospace;letter-spacing:.12em}
.status i{width:7px;height:7px;border-radius:50%;background:var(--accent);box-shadow:0 0 12px var(--accent)}
.scope{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 0}.chip{border:1px solid var(--line);border-radius:999px;padding:6px 9px;color:var(--muted);font:11px/1.2 ui-monospace,Consolas,monospace}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.card{background:linear-gradient(160deg,var(--panel),#120c1a);border:1px solid var(--line);border-radius:16px;padding:15px}
.card h3{margin:0 0 2px;font-size:13px}.card p{margin:0;color:var(--muted);font-size:11px;line-height:1.45;min-height:32px}
.card .score{display:flex;justify-content:space-between;align-items:baseline;margin:12px 0 5px}.card .score b{font-size:20px;letter-spacing:-.03em}.card .score span{font:10px/1 ui-monospace,Consolas,monospace;color:var(--muted)}
.meter{height:5px;border-radius:9px;background:#2a1f39;overflow:hidden}.meter i{display:block;height:100%;border-radius:9px;background:var(--accent)}
.check{display:flex;gap:9px;align-items:flex-start;padding:8px 0;border-top:1px solid #2a2037;font-size:11px;line-height:1.35}.check:first-child{border-top:0}.check b{flex:1;font-weight:500}.state{font:700 9px/1.3 ui-monospace,Consolas,monospace;color:${accent};white-space:nowrap}.state.no{color:#ff8b98}.state.unknown{color:#ffd479}
.section{display:grid;grid-template-columns:1.05fr .95fr;gap:16px;margin-top:28px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:19px}
.panel h2{font-size:11px;letter-spacing:.13em;text-transform:uppercase;color:var(--muted);margin:0 0 10px}
.panel h3{margin:0 0 7px;font-size:15px}.panel p{color:var(--muted);font-size:12px;margin:0 0 10px}
.blocker{padding:10px 0;border-top:1px solid #2d223c}.blocker:first-of-type{border-top:0}.blocker strong{display:block;font-size:12px}.blocker span{color:var(--muted);font-size:11px}.lost{float:right;color:#ff9eaa;font:10px/1.2 ui-monospace,Consolas,monospace}
.history{display:flex;align-items:end;gap:6px;height:106px;padding-top:8px}.bar{flex:1;height:100%;display:flex;align-items:end;background:#21182c;border-radius:5px 5px 2px 2px;position:relative;min-width:8px}.bar i{display:block;width:100%;border-radius:5px 5px 2px 2px;background:linear-gradient(var(--accent),#3e7f70);opacity:.9}.bar.blocked i{background:linear-gradient(#ff8b98,#713a46)}.bar.partial i{background:linear-gradient(#ffd479,#816b3d)}.bar span{position:absolute;left:0;right:0;bottom:-15px;text-align:center;font:8px/1 ui-monospace,Consolas,monospace;color:var(--muted)}.history-wrap{height:132px;overflow:hidden}
.out{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}.out span{border:1px solid #3b2c4f;border-radius:999px;padding:5px 7px;color:#c8b9dc;font-size:10px}
footer{margin-top:24px;color:#8e7da7;font:10px/1.6 ui-monospace,Consolas,monospace;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
@media(max-width:800px){.hero{grid-template-columns:1fr}.ring{width:210px;height:210px}.grid{grid-template-columns:1fr 1fr}.section{grid-template-columns:1fr}}@media(max-width:520px){.wrap{padding:24px 14px}.grid{grid-template-columns:1fr}.ring{width:180px;height:180px}.ring b{font-size:52px}}
</style>
</head>
<body><main class="wrap">
<div class="kicker">Codefield · proof of done</div>
<h1>Can we ship the first demo?</h1>
<p class="sub">This score is a gate, not a vibe. Every point needs a real test, audit or browser measurement. Missing evidence scores zero. 100 means the first-demo contract is green; the full product can still have work left.</p>
<section class="hero">
  <div class="ring"><div><b>${report.total}</b><small>/ 100 · PROOF</small></div></div>
  <div>
    <div class="status"><i></i>${statusText}</div>
    <h2 style="margin:18px 0 6px;font-size:24px;letter-spacing:-.03em">${report.blockers.length ? report.blockers.length + ' hard gate' + (report.blockers.length === 1 ? '' : 's') + ' still block release.' : 'Every hard gate passed.'}</h2>
    <p class="sub">${escapeHtml(report.scope)}.</p>
    <div class="scope"><span class="chip">${report.metrics.tests ? report.metrics.tests.pass + '/' + report.metrics.tests.total + ' tests' : 'tests not measured'}</span><span class="chip">${report.metrics.layout ? report.metrics.layout.passed + '/' + report.metrics.layout.total + ' layout checks' : 'layout not measured'}</span><span class="chip">${report.metrics.lcpWorstMs ? 'LCP ' + (report.metrics.lcpWorstMs / 1000).toFixed(1) + 's' : 'LCP not measured'}</span><span class="chip">${Number.isFinite(report.metrics.clsWorst) ? 'CLS ' + report.metrics.clsWorst + (report.metrics.clsWorst < 0.1 ? '' : ' · soft gap') : 'CLS not measured'}</span><span class="chip">${report.fingerprint ? 'build ' + escapeHtml(report.fingerprint.slice(0, 10)) : 'no fingerprint'}</span></div>
  </div>
</section>
<section class="grid">
${report.dimensions.map(d => `<article class="card"><h3>${escapeHtml(d.label)}</h3><p>${escapeHtml(d.description)}</p><div class="score"><b>${d.score}%</b><span>${d.earned}/${d.points} pts</span></div><div class="meter"><i style="width:${d.score}%"></i></div></article>`).join('')}
</section>
<section class="section">
  <div class="panel"><h2>Gate detail</h2>
    ${checks.map(item => `<div class="check"><b>${escapeHtml(item.label)}</b><span class="state ${item.unknown ? 'unknown' : item.pass ? '' : 'no'}">${item.unknown ? 'NO DATA' : item.pass ? 'PASS' : 'FAIL'} · ${item.points}pt</span></div><div style="color:#9d8bb4;font-size:10px;padding:0 0 5px">${escapeHtml(item.detail)}</div>`).join('')}
  </div>
  <div>
    <div class="panel"><h2>${failed.length ? 'Remaining gaps' : 'No remaining measured gaps'}</h2>
      ${failed.length ? failed.map(item => `<div class="blocker"><span class="lost">−${Math.round((item.points - item.earned) * 10) / 10} pt</span><strong>${escapeHtml(item.label)}</strong><span>${escapeHtml(item.detail)}</span></div>`).join('') : '<p>All measured gates passed. Do the manual demo script before you share the build.</p>'}
    </div>
    <div class="panel" style="margin-top:16px"><h2>Score history</h2><div class="history-wrap"><div class="history">${historyBars || '<p>This is the first recorded run.</p>'}</div></div></div>
    <div class="panel" style="margin-top:16px"><h2>Outside this gate</h2><div class="out">${report.outOfScope.map(item => `<span>${escapeHtml(item)}</span>`).join('')}</div></div>
  </div>
</section>
<footer><span>Generated ${escapeHtml(report.generatedAt)} · source ${escapeHtml(report.fingerprint || 'unknown')}</span><span>Run: npm run release:check · report: docs/release-readiness.json</span></footer>
</main></body></html>`;
}
