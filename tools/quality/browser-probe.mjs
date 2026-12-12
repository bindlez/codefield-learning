#!/usr/bin/env node
// Real browser probe for the layout quality config.
//
// The score model is intentionally browser-free. This adapter drives the four
// quality routes at the configured viewports and records named observations.
// Static checks run at every surface. Interaction checks run on representative
// surfaces so a normal audit stays under two minutes.
//
// Usage:
//   node tools/quality/browser-probe.mjs --base http://127.0.0.1:8765 \
//     --out .cache/quality/probe.json
//   node tools/quality/browser-probe.mjs --json

import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {adaptLayoutProbe, loadLayoutConfig} from './layout-adapter.js';
import {stopBrowserProfile} from './browser-cleanup.js';
import {PANE_SCROLL_EDGES, paneEdgeMatches, settleRunCheck} from './probe-rules.js';
import {formatScore, scoreQuality} from './score-model.js';

const options = parseArgs(process.argv.slice(2));
if (options.help || options.h) {
  console.log([
    'Usage: node tools/quality/browser-probe.mjs [options]',
    '',
    '--base=URL          App base. Default: http://127.0.0.1:8765',
    '--out=FILE          Probe output. Default: .cache/quality/probe.json',
    '--config=FILE       Quality config. Default: tools/quality/config/layout.json',
    '--routes=a,b        Limit routes.',
    '--viewports=a,b     Limit viewports.',
    '--json              Print the probe JSON.',
    '--no-write          Do not write the probe file.',
    '--timeout=MS        Per-route ready timeout. Default: 15000.'
  ].join('\n'));
  process.exit(0);
}

const base = (options.base || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const out = options.out || '.cache/quality/probe.json';
const config = await loadLayoutConfig(options.config);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const routeDefinitions = [
  {
    id: 'playground',
    path: '/app/index.html',
    ready: '.workspace',
    key: '#editor',
    action: '#run',
    panels: ['.editor-panel', '.execution-rail'],
    required: ['.editor-panel', '.execution-rail', '#editor'],
    reading: ['.code-input', '.code-highlight'],
    empty: ['.output-placeholder'],
    methodPair: true
  },
  {
    id: 'practice',
    path: '/app/problems-v2.html?p=two-sum',
    ready: '.practice-shell',
    key: '#practice-editor',
    action: '#test-run',
    panels: ['.statement', '.workbench'],
    required: ['.statement', '.workbench', '#practice-editor'],
    reading: ['.statement-body p', '.results-empty', '.practice-result-pane p', '#results', '.code-input'],
    empty: ['.results-empty'],
    methodPair: false
  },
  {
    id: 'learn',
    path: '/app/learn.html?lesson=arrays-loops&language=javascript',
    ready: '.learn-shell',
    key: '.learn-workbench .code-editor',
    action: '.learn-workbench button.run, .learn-workbench .checkpoint button, .learn-workbench button',
    panels: ['.lesson-pane', '.learn-workbench'],
    required: ['.lesson-pane', '.learn-workbench'],
    reading: ['.lesson-main p', '.checkpoint-head p', '.checkpoint-result', '.code-input'],
    empty: ['.workbench-empty'],
    methodPair: false
  },
  {
    id: 'leetcode',
    path: '/app/problems-v2.html',
    ready: '.practice-shell',
    key: '.briefing',
    action: '#problems-toggle, .practice-quick .run, #empty-start-path, .problem-list-panel button, .briefing a[href]',
    panels: ['.briefing', '.problem-list-panel'],
    required: ['.briefing', '.problem-list-panel'],
    reading: ['.briefing-idea', '.briefing-task p', '.problem-head p', '.practice-quick', '.problem-list-panel button'],
    empty: [],
    methodPair: false
  }
];

const selectedRoutes = options.routes
  ? new Set(String(options.routes).split(',').map(value => value.trim()).filter(Boolean))
  : null;
const routes = routeDefinitions.filter(route => !selectedRoutes || selectedRoutes.has(route.id));
const selectedViewports = options.viewports
  ? String(options.viewports).split(',').map(value => value.trim()).filter(Boolean)
  : null;
const viewports = (selectedViewports || config.vector.viewports).map(pair => {
  const [width, height] = pair.split('x').map(Number);
  return {id: pair, width, height};
});
if (!routes.length) fail('No matching routes.');
if (!viewports.length) fail('No matching viewports.');

const browserPath = [
  process.env.CODECHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean).find(path => existsSync(path));
if (!browserPath) fail('No Chrome or Edge found. Set CODECHROME_PATH.');

const profile = await mkdtemp(join(tmpdir(), 'codefield-quality-'));
const port = 9300 + Math.floor(Math.random() * 300);
const browser = spawn(browserPath, [
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--mute-audio',
  `--user-data-dir=${profile}`,
  `--remote-debugging-port=${port}`,
  'about:blank'
], {stdio: 'ignore'});

// Kill every Chrome or Edge process that uses this run's temporary profile.
// Edge relaunches itself, so the spawned pid can exit before its renderers do.
let browserStopped = false;
function stopBrowser() {
  if (browserStopped) return;
  browserStopped = true;
  if (!stopBrowserProfile(profile, {browser})) {
    process.stderr.write('warning: could not stop the browser profile\n');
  }
}
process.once('exit', stopBrowser);
process.once('SIGINT', () => { stopBrowser(); process.exit(130); });
process.once('SIGTERM', () => { stopBrowser(); process.exit(143); });

let version = null;
for (let attempt = 0; attempt < 100 && !version; attempt += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) {
  stopBrowser();
  await rm(profile, {recursive: true, force: true}).catch(() => {});
  fail('Browser did not start.');
}

const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let messageId = 0;
const pending = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (!message.id || !pending.has(message.id)) return;
  const {resolve, reject} = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) reject(Error(message.error.message));
  else resolve(message.result);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++messageId;
  pending.set(id, {resolve, reject});
  socket.send(JSON.stringify({id, method, params, sessionId}));
});

const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
const page = (method, params = {}) => send(method, params, sessionId);
await page('Page.enable');
await page('Runtime.enable');
await page('Network.enable');
await page('Network.setCacheDisabled', {cacheDisabled: true});

async function evaluate(expression) {
  const result = await page('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
  if (result.exceptionDetails) {
    throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'Page evaluation failed');
  }
  return result.result?.value;
}

async function waitFor(expression, timeout = Number(options.timeout || 15000), step = 120) {
  const started = Date.now();
  let lastError = null;
  while (Date.now() - started < timeout) {
    try {
      if (await evaluate(expression)) return Date.now() - started;
    } catch (error) {
      lastError = error;
    }
    await sleep(step);
  }
  throw Error(`Timed out waiting for ${expression}${lastError ? ` (${lastError.message})` : ''}`);
}

async function navigate(route, viewport) {
  await page('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: false
  });
  await page('Page.navigate', {url: `${base}${route.path}`});
  await waitFor('document.readyState === "complete"', 20000);
  await waitFor(`(() => { const el = document.querySelector(${JSON.stringify(route.ready)}); if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 10 && r.height > 10; })()`, 20000);
  await sleep(900);

  if (route.id === 'practice') {
    await waitFor(`(() => {
      const title = document.querySelector('#problem-title')?.textContent?.trim() || '';
      return title && !/^(Choose a problem|Loading|Preparing)/.test(title);
    })()`, 20000).catch(() => {});
    const hasBriefing = await evaluate(`(() => {
      const briefing = document.querySelector('#briefing');
      return Boolean(briefing && !briefing.hidden && document.querySelector('#briefing-start'));
    })()`);
    if (hasBriefing) {
      await evaluate(`document.querySelector('#briefing-start')?.click(); true`);
      await sleep(700);
    }
    await waitFor(`!!document.querySelector('#practice-editor .code-editor')`, 20000).catch(() => {});
    await sleep(500);
  }

  if (route.id === 'learn') {
    await waitFor(`!!document.querySelector('.learn-workbench')`, 20000);
    await sleep(800);
  }

  if (route.id === 'leetcode') {
    await waitFor(`!!document.querySelector('.briefing-card, .problem-list-panel')`, 20000).catch(() => {});
    await sleep(400);
  }

  // Phone and tablet views can open on Study/Lesson. The probe needs the code
  // surface visible so the key and the primary action are measured, not the
  // other tab. The tab remains part of the layout evidence.
  const keyBox = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(route.key)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [Math.round(r.width), Math.round(r.height)];
  })()`);
  if (!keyBox || keyBox[0] < 40 || keyBox[1] < 40) {
    if (route.id === 'practice') {
      await evaluate(`(() => {
        const tab = document.querySelector('.practice-mobile-tabs [data-practice-tab="code"]');
        if (tab && tab.getClientRects().length) tab.click();
        return true;
      })()`);
    }
    if (route.id === 'learn') {
      await evaluate(`(() => {
        const tab = document.querySelector('.mobile-learn-tabs [data-learn-tab="code"]');
        if (tab && tab.getClientRects().length) tab.click();
        return true;
      })()`);
    }
    await sleep(600);
  }
}

function measureExpression(route) {
  return `(() => {
    const route = ${JSON.stringify(route)};
    const paneEdges = ${JSON.stringify(PANE_SCROLL_EDGES)};
    const isPaneEdge = ${paneEdgeMatches.toString()};
    const visible = el => {
      if (!el) return false;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 1 && r.height > 1 && !el.hidden;
    };
    const box = el => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), left: Math.round(r.left), bottom: Math.round(r.bottom), right: Math.round(r.right)};
    };
    const first = selectors => (selectors || []).map(s => [...document.querySelectorAll(s)].find(visible)).find(Boolean) || null;
    const keyEl = document.querySelector(route.key);
    const key = box(keyEl);
    const actionEl = first(String(route.action).split(',').map(s => s.trim()));
    const action = box(actionEl);
    const actionDisabled = Boolean(actionEl?.disabled || actionEl?.getAttribute?.('aria-disabled') === 'true');
    const actionInView = Boolean(action && action.top < innerHeight && action.bottom > 0 && action.left < innerWidth && action.right > 0);
    const actionVisible = visible(actionEl) && actionInView && !actionDisabled && action.w >= 24 && action.h >= 24;
    let actionCovered = false;
    if (actionVisible) {
      const x = Math.min(innerWidth - 2, Math.max(2, action.left + action.w / 2));
      const y = Math.min(innerHeight - 2, Math.max(2, action.top + action.h / 2));
      const hit = document.elementFromPoint(x, y);
      actionCovered = Boolean(hit && hit !== actionEl && !actionEl.contains(hit));
    }
    const pageOverflow = document.documentElement.scrollWidth - innerWidth;
    const textOf = el => (el?.value || el?.textContent || '').trim();
    const readingCandidates = (route.reading || []).flatMap(s => [...document.querySelectorAll(s)])
      .filter(el => visible(el) && textOf(el).length > 10);
    const readingEl = readingCandidates.find(el => parseFloat(getComputedStyle(el).fontSize) >= 11.5) || readingCandidates[0] || null;
    const readingRect = box(readingEl);
    const readingFont = readingEl ? Math.round(parseFloat(getComputedStyle(readingEl).fontSize) * 10) / 10 : 0;
    const emptyEl = (route.empty || []).map(s => document.querySelector(s)).find(visible) || null;
    const checkpointCount = document.querySelectorAll('.checkpoint').length;
    const emptyFont = emptyEl ? Math.round(parseFloat(getComputedStyle(emptyEl).fontSize) * 10) / 10 : 0;
    const small = [...document.querySelectorAll('button,[role="button"],a[href],summary,select,input[type="checkbox"]')]
      .filter(visible)
      .filter(el => !(el.matches('a[href]') && getComputedStyle(el).display === 'inline'))
      .map(el => { const r = el.getBoundingClientRect(); return {c: (el.className || '').toString().split(' ')[0] || el.tagName.toLowerCase(), w: Math.round(r.width), h: Math.round(r.height)}; })
      .filter(item => item.w < 24 || item.h < 24);
    const overlaps = [];
    for (const selector of ['.editor-area', '.execution-rail', '.problem-grid', '.practice-display', '.learn-shell', '.workbench']) {
      const host = document.querySelector(selector);
      if (!host) continue;
      const kids = [...host.children].filter(visible).filter(el => !el.hidden);
      for (let i = 0; i < kids.length; i += 1) for (let j = i + 1; j < kids.length; j += 1) {
        const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 6 && oy > 6) overlaps.push({host: selector, a: (kids[i].className || '').toString().slice(0, 40), b: (kids[j].className || '').toString().slice(0, 40)});
      }
    }
    const nestedScrolls = [];
    const paneScrolls = [];
    const classes = el => [...(el?.classList || [])];
    const nameOf = el => (el.className || '').toString().split(' ')[0] || el.tagName.toLowerCase();
    for (const el of document.querySelectorAll('body *')) {
      if (!visible(el)) continue;
      const c = getComputedStyle(el);
      if (!/auto|scroll/.test(c.overflowY) || el.scrollHeight - el.clientHeight < 8 || el.clientHeight < 20) continue;
      let allowedPane = false;
      for (let parent = el.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
        const pc = getComputedStyle(parent);
        if (/auto|scroll/.test(pc.overflowY) && parent.scrollHeight - parent.clientHeight > 8 && parent.clientHeight > 20) {
          // One named split-pane edge may scroll. Keep walking upward: a
          // second scroll owner, even another allowed edge, is a failure.
          if (!allowedPane && isPaneEdge(paneEdges, classes(el), classes(parent))) {
            allowedPane = true;
            paneScrolls.push({child: nameOf(el), parent: nameOf(parent)});
            continue;
          }
          nestedScrolls.push({child: nameOf(el), parent: nameOf(parent)});
          break;
        }
      }
    }
    let maxGap = 0;
    for (const selector of ['.editor-area', '.execution-rail', '.problem-grid', '.learn-shell', '.workbench']) {
      const host = document.querySelector(selector);
      if (!host) continue;
      const kids = [...host.children].filter(visible).filter(el => {
        const c = getComputedStyle(el);
        return c.position !== 'absolute' && c.position !== 'fixed';
      }).map(el => el.getBoundingClientRect()).sort((a, b) => a.top - b.top);
      for (let i = 1; i < kids.length; i += 1) {
        const gap = kids[i].top - kids[i - 1].bottom;
        if (gap > maxGap) maxGap = Math.round(gap);
      }
    }
    const duplicate = ['.editor-panel', '.output-panel', '.method-rail', '.statement', '.workbench', '.briefing', '.problem-list-panel']
      .map(selector => ({selector, count: document.querySelectorAll(selector).length}))
      .filter(item => item.count > 1);
    const methodRail = document.querySelector('.method-rail');
    const methodDock = document.querySelector('.method-dock');
    const methodReader = document.querySelector('.method-reader');
    const mobileTab = document.querySelector('.practice-mobile-tabs, .mobile-learn-tabs, #problems-toggle');
    const shownRequired = el => {
      if (!el) return false;
      if (getComputedStyle(el).display === 'contents') return [...el.children].some(visible);
      return visible(el);
    };
    const required = route.required.map(selector => {
      const el = document.querySelector(selector);
      return {selector, exists: Boolean(el), shown: shownRequired(el)};
    });
    const hiddenRequired = required.filter(item => !item.exists || (!item.shown && !(mobileTab && mobileTab.getClientRects().length)));
    return {
      viewport: [innerWidth, innerHeight],
      pageOverflow: Math.round(pageOverflow),
      key,
      keyVisible: visible(keyEl),
      keyShare: key ? Math.round(Math.max(key.w / innerWidth, key.h / innerHeight) * 100) / 100 : 0,
      action: action ? {...action, visible: actionVisible, covered: actionCovered, disabled: actionDisabled, text: textOf(actionEl).slice(0, 40)} : null,
      actionVisible,
      checkpointCount,
      reading: readingRect ? {w: readingRect.w, h: readingRect.h, font: readingFont} : null,
      empty: emptyEl ? {font: emptyFont, text: (emptyEl.textContent || '').trim().slice(0, 80)} : null,
      small: small.slice(0, 10),
      smallCount: small.length,
      overlaps,
      nestedScrolls: [...new Map(nestedScrolls.map(item => [item.child + '>' + item.parent, item])).values()].slice(0, 6),
      paneScrolls: [...new Map(paneScrolls.map(item => [item.child + '>' + item.parent, item])).values()].slice(0, 6),
      maxGap,
      duplicate,
      required,
      hiddenRequired,
      methodPair: Boolean(visible(methodRail) && visible(methodDock) && methodReader),
      mobileTab: Boolean(mobileTab && mobileTab.getClientRects().length)
    };
  })()`;
}

const surfaces = [];
for (const viewport of viewports) {
  for (const route of routes) {
    process.stderr.write(`probe ${route.id}@${viewport.id} ... `);
    await navigate(route, viewport);
    const metrics = await evaluate(measureExpression(route));
    const observations = {
      'required-regions': Boolean(metrics.keyVisible && metrics.required.every(item => item.exists)),
      'primary-actions': Boolean(metrics.actionVisible && !metrics.action?.covered),
      'method-pair': route.methodPair ? metrics.methodPair : {notApplicable: true},
      'empty-and-error': metrics.empty ? metrics.empty.font >= 10 && metrics.empty.text.length > 0 : {notApplicable: true},
      'no-hidden-required-panel': metrics.hiddenRequired.length === 0,
      'work-surface-share': metrics.keyShare >= 0.35,
      'no-empty-gap-over-48': metrics.maxGap <= 48,
      'one-scroll-owner': metrics.nestedScrolls.length === 0,
      'no-duplicate-pane': metrics.duplicate.length === 0,
      'method-select-preview': {notApplicable: true},
      'run-and-read': {notApplicable: true},
      'tabs-and-collapse': {notApplicable: true},
      'no-overlap': metrics.overlaps.length === 0,
      'state-restore': {notApplicable: true},
      'primary-action-visible': Boolean(metrics.actionVisible && !metrics.action?.covered),
      'reading-surface': Boolean(metrics.reading && metrics.reading.font >= 11.5 && metrics.reading.w >= 100 && metrics.reading.h >= 8),
      'touch-and-text': metrics.small.length === 0,
      'no-page-horizontal-scroll': metrics.pageOverflow <= 1
    };
    const failed = Object.entries(observations).filter(([, value]) => value === false).map(([key]) => key);
    process.stderr.write(`${failed.length ? failed.join(',') : 'pass'} key=${metrics.key?.w || 0}x${metrics.key?.h || 0} gap=${metrics.maxGap} small=${metrics.small.length}\n`);
    surfaces.push({
      id: `${route.id}-${viewport.id}`,
      route: route.id,
      viewport: viewport.id,
      evidence: `browser probe ${route.id} at ${viewport.id}; key ${metrics.key?.w || 0}x${metrics.key?.h || 0}; action ${metrics.actionVisible ? 'visible' : 'missing'}; gap ${metrics.maxGap}px; controls under 24px ${metrics.small.length}; allowed pane scrolls ${metrics.paneScrolls.length}`,
      observations,
      metrics: {
        keyShare: metrics.keyShare,
        pageOverflow: metrics.pageOverflow,
        maxGap: metrics.maxGap,
        smallControls: metrics.smallCount,
        smallItems: metrics.small,
        overlaps: metrics.overlaps,
        nestedScrolls: metrics.nestedScrolls,
        paneScrolls: metrics.paneScrolls,
        duplicates: metrics.duplicate,
        hiddenRequired: metrics.hiddenRequired,
        action: metrics.action,
        checkpointCount: metrics.checkpointCount
      }
    });
  }
}

// ---------------------------------------------------------------------------
// Interaction checks. Each check is assigned to the surface it actually ran
// on. Other surfaces stay not-applicable, so a check cannot pass by omission.

const byId = id => surfaces.find(surface => surface.id === id);
const setObservation = (id, check, value, note = '') => {
  const surface = byId(id);
  if (!surface) return;
  surface.observations[check] = Boolean(value);
  if (note) surface.evidence += `; ${check}: ${note}`;
};

async function methodPreview() {
  const route = routeDefinitions.find(item => item.id === 'playground');
  await navigate(route, {id: '1440x900', width: 1440, height: 900});
  await waitFor(`!!document.querySelector('#editor textarea')`, 20000);
  const point = await evaluate(`(() => { const el = document.querySelector('#editor textarea'); const r = el.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; })()`);
  await page('Input.dispatchMouseEvent', {type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1});
  await page('Input.dispatchMouseEvent', {type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1});
  await page('Input.dispatchKeyEvent', {type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, nativeVirtualKeyCode: 65, modifiers: 2, commands: ['selectAll']});
  await page('Input.dispatchKeyEvent', {type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, nativeVirtualKeyCode: 65, modifiers: 2});
  await page('Input.insertText', {text: 'word = "hello"\nword.cap'});
  await sleep(1400);
  const row = await evaluate(`(() => {
    const candidates = [...document.querySelectorAll('.code-completion')].map(row => {
      const label = (row.querySelector('.code-completion-name, span')?.textContent || row.textContent || '').trim();
      const r = row.getBoundingClientRect();
      return {label, x: r.x + r.width / 2, y: r.y + r.height / 2};
    }).filter(item => item.label);
    return candidates.find(item => /^capitalize/.test(item.label)) || candidates[0] || null;
  })()`);
  if (!row) return {pass: false, note: 'no completion row appeared'};
  await page('Input.dispatchMouseEvent', {type: 'mouseMoved', x: row.x, y: row.y, button: 'none'});
  await sleep(450);
  let reader = await evaluate(`(() => {
    const el = document.querySelector('.method-reader');
    const title = document.querySelector('.method-reader-title')?.textContent || '';
    const r = el?.getBoundingClientRect();
    return {open: Boolean(el && !el.hidden && r && r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'), title};
  })()`);
  if (!reader.open) {
    await page('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 420, y: 35, button: 'none'});
    await sleep(350);
    await page('Input.dispatchMouseEvent', {type: 'mouseMoved', x: row.x, y: row.y, button: 'none'});
    await sleep(450);
    reader = await evaluate(`(() => {
      const el = document.querySelector('.method-reader');
      const title = document.querySelector('.method-reader-title')?.textContent || '';
      const r = el?.getBoundingClientRect();
      return {open: Boolean(el && !el.hidden && r && r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'), title};
    })()`);
  }
  return {pass: reader.open && /capitalize/i.test(reader.title), note: reader.open ? reader.title : 'method reader stayed closed'};
}

async function runPlayground() {
  const route = routeDefinitions.find(item => item.id === 'playground');
  await navigate(route, {id: '1440x900', width: 1440, height: 900});
  await waitFor(`!!document.querySelector('#editor textarea')`, 20000);
  await evaluate(`(() => {
    const select = document.querySelector('#language');
    if (select) { select.value = 'ruby'; select.dispatchEvent(new Event('change', {bubbles: true})); }
    return true;
  })()`);
  await sleep(500);
  const output = await evaluate(`(() => {
    const area = document.querySelector('#editor textarea');
    if (!area) return 'missing editor';
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(area, 'puts "quality probe ok"');
    area.dispatchEvent(new Event('input', {bubbles: true}));
    document.querySelector('#run')?.click();
    return 'started';
  })()`);
  const firstPass = await waitFor(`(() => /quality probe ok/.test(document.querySelector('#output')?.textContent || ''))()`, 12000)
    .then(() => true, () => false);
  if (firstPass) {
    return {...settleRunCheck(true, false), note: 'playground output contained the probe text'};
  }
  // The retry is diagnostic only. A first-run failure stays a failure, even if
  // the second click produces the expected text.
  await evaluate(`document.querySelector('#run')?.click(); true`);
  const retryPass = await waitFor(`(() => /quality probe ok/.test(document.querySelector('#output')?.textContent || ''))()`, 12000)
    .then(() => true, () => false);
  const text = await evaluate(`(document.querySelector('#output')?.textContent || '').trim().slice(0, 120)`);
  return {
    ...settleRunCheck(false, retryPass),
    note: retryPass
      ? `first run missed the probe text; retry produced it; output: ${text}`
      : `two runs missed the probe text; output: ${text || 'empty'}`
  };
}

async function runPractice() {
  const route = routeDefinitions.find(item => item.id === 'practice');
  await navigate(route, {id: '1440x900', width: 1440, height: 900});
  await waitFor(`!!document.querySelector('#practice-editor .code-editor')`, 20000);
  await evaluate(`document.querySelector('#test-run')?.click(); true`);
  const firstPass = await waitFor(`(() => { const text = document.querySelector('#results')?.textContent || ''; return text.length > 20 && !/Run the examples/i.test(text); })()`, 12000)
    .then(() => true, () => false);
  if (firstPass) {
    return {...settleRunCheck(true, false), note: 'practice results updated'};
  }
  // Same rule as the playground: the retry collects evidence, not a pass.
  await evaluate(`document.querySelector('#test-run')?.click(); true`);
  const retryPass = await waitFor(`(() => { const text = document.querySelector('#results')?.textContent || ''; return text.length > 20 && !/Run the examples/i.test(text); })()`, 12000)
    .then(() => true, () => false);
  const text = await evaluate(`(document.querySelector('#results')?.textContent || '').trim().slice(0, 120)`);
  return {
    ...settleRunCheck(false, retryPass),
    note: retryPass
      ? `first practice run did not update results; retry did; results: ${text}`
      : `two practice runs did not update results; results: ${text || 'empty'}`
  };
}

async function emptyState() {
  const route = routeDefinitions.find(item => item.id === 'playground');
  await navigate(route, {id: '1440x900', width: 1440, height: 900});
  await waitFor(`!!document.querySelector('#editor textarea')`, 20000);
  await evaluate(`(() => { try { localStorage.setItem('codefield.playground.autorun', '0'); } catch {} return true; })()`);
  await page('Page.reload', {ignoreCache: true});
  await waitFor('document.readyState === "complete"', 20000);
  await waitFor(`!!document.querySelector('#editor textarea')`, 20000);
  await sleep(1000);
  const state = await evaluate(`(() => {
    const elements = [...document.querySelectorAll('.output-placeholder, .live-visualizer-empty')];
    const el = elements.find(node => {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 1 && rect.height > 1 && !node.hidden;
    }) || elements[0] || null;
    if (!el) return {exists: false, visible: false, font: 0, text: ''};
    const r = el.getBoundingClientRect();
    return {
      exists: true,
      visible: getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && r.width > 1 && r.height > 1,
      font: Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10,
      text: (el.textContent || '').trim().slice(0, 80),
      autoRun: Boolean(document.querySelector('#live-preview-toggle')?.checked),
      output: (document.querySelector('#output')?.textContent || '').trim().slice(0, 60)
    };
  })()`);
  await evaluate(`(() => { try { localStorage.removeItem('codefield.playground.autorun'); } catch {} return true; })()`);
  return {pass: state.visible && state.font >= 10 && state.text.length > 0, note: state.exists ? `placeholder ${state.visible ? 'visible' : 'hidden'} at ${state.font}px; auto-run ${state.autoRun ? 'on' : 'off'}; output ${state.output || 'empty'}` : 'placeholder missing'};
}

async function practiceTabs() {
  const route = routeDefinitions.find(item => item.id === 'practice');
  await navigate(route, {id: '1440x900', width: 1440, height: 900});
  const hasTab = await evaluate(`!!document.querySelector('.sig-brief-toggle')`);
  if (!hasTab) return {pass: false, note: 'statement tab missing'};
  await evaluate(`document.querySelector('.sig-brief-toggle')?.click(); true`);
  await sleep(500);
  const collapsed = await evaluate(`(() => {
    const statement = document.querySelector('.problem-grid > .statement');
    const tab = document.querySelector('.sig-brief-toggle');
    return Boolean(statement?.classList.contains('is-collapsed') || (statement?.getBoundingClientRect().width || 0) <= 50 || tab?.getAttribute('aria-expanded') === 'false');
  })()`);
  await evaluate(`document.querySelector('.sig-brief-toggle')?.click(); true`);
  await sleep(450);
  return {pass: collapsed, note: collapsed ? 'collapse and reopen passed' : 'collapse did not apply'};
}

async function practiceState() {
  const route = routeDefinitions.find(item => item.id === 'practice');
  await navigate(route, {id: '1440x900', width: 1440, height: 900});
  const hasTab = await evaluate(`!!document.querySelector('.sig-brief-toggle')`);
  if (!hasTab) return {pass: false, note: 'statement tab missing'};
  await evaluate(`document.querySelector('.sig-brief-toggle')?.click(); true`);
  await sleep(450);
  await page('Page.reload', {ignoreCache: true});
  await waitFor('document.readyState === "complete"', 20000);
  await sleep(1400);
  const collapsed = await evaluate(`(() => Boolean(document.querySelector('.problem-grid > .statement')?.classList.contains('is-collapsed')))()`);
  await evaluate(`document.querySelector('.sig-brief-toggle')?.click(); true`);
  await evaluate(`(() => { try { localStorage.setItem('codefield.brief-collapsed', '0'); } catch {} return true; })()`);
  return {pass: collapsed, note: collapsed ? 'reload kept the collapsed rail' : 'reload did not keep the collapsed rail'};
}

async function learnTabs() {
  const route = routeDefinitions.find(item => item.id === 'learn');
  await navigate(route, {id: '390x844', width: 390, height: 844});
  const hasTab = await evaluate(`(() => { const el = document.querySelector('.mobile-learn-tabs [data-learn-tab="code"]'); return Boolean(el && el.getClientRects().length); })()`);
  if (!hasTab) return {pass: false, note: 'mobile learn tabs missing'};
  await evaluate(`document.querySelector('.mobile-learn-tabs [data-learn-tab="code"]')?.click(); true`);
  await sleep(450);
  const code = await evaluate(`(() => { const r = document.querySelector('.learn-workbench')?.getBoundingClientRect(); return Boolean(r && r.width > 100 && r.height > 100); })()`);
  await evaluate(`document.querySelector('.mobile-learn-tabs [data-learn-tab="lesson"]')?.click(); true`);
  await sleep(350);
  return {pass: code, note: code ? 'code tab showed the workbench' : 'code tab did not show the workbench'};
}

const method = await methodPreview();
setObservation('playground-1440x900', 'method-select-preview', method.pass, method.note);

const playgroundRun = await runPlayground();
setObservation('playground-1440x900', 'run-and-read', playgroundRun.pass, playgroundRun.note);
const practiceRun = await runPractice();
setObservation('practice-1440x900', 'run-and-read', practiceRun.pass, practiceRun.note);

const empty = await emptyState();
setObservation('playground-1440x900', 'empty-and-error', empty.pass, empty.note);

const tabs = await practiceTabs();
setObservation('practice-1440x900', 'tabs-and-collapse', tabs.pass, tabs.note);
const learnTab = await learnTabs();
setObservation('learn-390x844', 'tabs-and-collapse', learnTab.pass, learnTab.note);

const state = await practiceState();
setObservation('practice-1440x900', 'state-restore', state.pass, state.note);

const probe = {
  domain: 'layout',
  source: 'tools/quality/browser-probe.mjs',
  generatedAt: new Date().toISOString(),
  base,
  browser: version.Browser,
  viewports: viewports.map(viewport => viewport.id),
  interactions: {
    methodSelectPreview: method,
    playgroundRun,
    practiceRun,
    emptyState: empty,
    tabs,
    learnTabs: learnTab,
    stateRestore: state
  },
  surfaces
};

// Validate the exact adapter the CLI uses before writing anything. A probe that
// cannot be scored is a bug, not a partial success.
adaptLayoutProbe(probe, config);
const report = scoreQuality(config, adaptLayoutProbe(probe, config));
process.stderr.write(`probe score ${formatScore(report.score)} / 100, ready ${report.ready ? 'yes' : 'no'}\n`);

if (!options['no-write']) {
  await mkdir(dirname(out), {recursive: true});
  await writeFile(out, `${JSON.stringify(probe, null, 2)}\n`);
  process.stderr.write(`wrote ${out}\n`);
}

if (options.json) {
  console.log(JSON.stringify(probe, null, 2));
} else {
  const failed = surfaces.flatMap(surface => Object.entries(surface.observations)
    .filter(([, value]) => value === false)
    .map(([check]) => `${surface.id}:${check}`));
  console.log([
    `Quality probe: ${surfaces.length} surfaces at ${viewports.map(viewport => viewport.id).join(', ')}`,
    `Score: ${formatScore(report.score)} / 100 (ready ${report.ready ? 'yes' : 'no'})`,
    failed.length ? `Failures:\n  ${failed.join('\n  ')}` : 'Failures: none'
  ].join('\n'));
}

socket.close();
stopBrowser();
await sleep(300);
await rm(profile, {recursive: true, force: true}).catch(() => {});
process.exitCode = 0;

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (!value.startsWith('--')) continue;
    const [key, raw] = value.slice(2).split('=');
    if (raw !== undefined) {
      parsed[key] = raw;
    } else if (argv[index + 1] && !argv[index + 1].startsWith('--')) {
      parsed[key] = argv[index + 1];
      index += 1;
    } else {
      parsed[key] = true;
    }
  }
  return parsed;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
