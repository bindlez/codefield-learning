// Browser probe for the first testable demo gate.
//
// It drives the real Playground: loads the core routes, types a method chain,
// measures the hover card, verifies the transform preview and its order, pins
// the card, runs JavaScript, and measures post-GC heap growth across repeated
// hover cycles. Missing evidence is reported as zero by release-score.js.
//
// Usage:
//   node tools/release-probe.js --base http://127.0.0.1:8765 --out .cache/release/probe.json

import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => {
  if (value.startsWith('--')) pairs.push([value.slice(2), all[index + 1]?.startsWith('--') ? 'true' : all[index + 1]]);
  return pairs;
}, []));
const base = (args.base || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const out = args.out || '.cache/release/probe.json';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const round = value => Math.round(Number(value) * 10) / 10;
const candidates = [
  process.env.CODECHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);
const browserPath = candidates.find(path => existsSync(path));
if (!browserPath) {
  console.error('No Chrome or Edge found. Set CODECHROME_PATH.');
  process.exit(2);
}

const profile = await mkdtemp(join(tmpdir(), 'codefield-release-'));
const port = 9700 + Math.floor(Math.random() * 180);
const browser = spawn(browserPath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--mute-audio', '--hide-scrollbars',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'
], {stdio: 'ignore'});

let version;
for (let attempt = 0; attempt < 80 && !version; attempt += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) {
  browser.kill();
  await rm(profile, {recursive: true, force: true}).catch(() => {});
  console.error('Browser did not start.');
  process.exit(2);
}

const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let id = 0;
const pending = new Map();
const events = [];
const requestUrls = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const {resolve, reject} = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(Error(message.error.message));
    else resolve(message.result);
    return;
  }
  if (message.method) {
    events.push(message);
    if (message.method === 'Network.requestWillBeSent') requestUrls.set(message.params.requestId, message.params.request.url);
  }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const messageId = ++id;
  pending.set(messageId, {resolve, reject});
  socket.send(JSON.stringify({id: messageId, method, params, sessionId}));
});
const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
const page = (method, params = {}) => send(method, params, sessionId);
const evaluate = async expression => {
  const result = await page('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
};
const waitFor = async (expression, timeout = 12000, step = 100) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return Date.now() - started;
    await sleep(step);
  }
  throw Error(`Timed out waiting for ${expression}`);
};
const mouse = (x, y) => page('Input.dispatchMouseEvent', {type: 'mouseMoved', x, y, button: 'none'});
const click = async (x, y) => {
  await page('Input.dispatchMouseEvent', {type: 'mousePressed', x, y, button: 'left', clickCount: 1});
  await page('Input.dispatchMouseEvent', {type: 'mouseReleased', x, y, button: 'left', clickCount: 1});
};
const key = async (keyName, code, windowsVirtualKeyCode, modifiers = 0, commands) => {
  await page('Input.dispatchKeyEvent', {type: 'keyDown', key: keyName, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode, modifiers, ...(commands ? {commands} : {})});
  await page('Input.dispatchKeyEvent', {type: 'keyUp', key: keyName, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode, modifiers});
};
const sameOrigin = url => {
  try { return new URL(url).origin === new URL(base).origin; } catch { return false; }
};
const errorsSince = mark => [...new Set(events.slice(mark)
  .filter(event => event.method === 'Runtime.exceptionThrown' || (event.method === 'Log.entryAdded' && event.params?.entry?.level === 'error'))
  .map(event => event.params?.exceptionDetails?.exception?.description || event.params?.entry?.text)
  .filter(Boolean))];
const failedSince = mark => [...new Set(events.slice(mark)
  .filter(event => {
    if (event.method === 'Network.loadingFailed' && !event.params?.canceled) {
      const url = requestUrls.get(event.params.requestId) || '';
      return sameOrigin(url) && !/favicon\.ico/.test(url);
    }
    if (event.method === 'Network.responseReceived') {
      const response = event.params?.response || {};
      return response.status >= 400 && sameOrigin(response.url) && !/favicon\.ico/.test(response.url);
    }
    return false;
  })
  .map(event => {
    if (event.method === 'Network.loadingFailed') return `${event.params.errorText} ${requestUrls.get(event.params.requestId) || ''}`.trim();
    return `${event.params.response.status} ${event.params.response.url}`;
  })
  .filter(Boolean))];

const routeDefinitions = [
  {route: 'playground', path: '/app/index.html', ready: '.workspace'},
  {route: 'learn', path: '/app/learn.html?lesson=arrays-loops&language=javascript', ready: '.learn-shell'},
  {route: 'practice', path: '/app/problems-v2.html?p=two-sum', ready: '.practice-shell'}
];
const pages = [];
const routeErrors = [];
let routeFailed = [];
let load = null;
const OUT_POINT = {x: 420, y: 35};
const pageProbe = `(() => {
  window.__cfRelease = {lcp: 0, cls: 0, longTasks: [], shifts: []};
  try { new PerformanceObserver(list => { for (const e of list.getEntries()) window.__cfRelease.lcp = Math.max(window.__cfRelease.lcp, e.startTime || 0); }).observe({type: 'largest-contentful-paint', buffered: true}); } catch {}
  try { new PerformanceObserver(list => { for (const e of list.getEntries()) { if (!e.hadRecentInput) { window.__cfRelease.cls += e.value || 0; window.__cfRelease.shifts.push({value: e.value, at: Math.round(e.startTime), sources: (e.sources || []).map(s => { const box = r => r ? {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)} : null; return {node: s.node?.nodeName || '', cls: String(s.node?.className || '').split(' ')[0], id: s.node?.id || '', prev: box(s.previousRect), now: box(s.currentRect)}; }).slice(0, 6)}); } } }).observe({type: 'layout-shift', buffered: true}); } catch {}
  try { new PerformanceObserver(list => { for (const e of list.getEntries()) window.__cfRelease.longTasks.push(e.duration || 0); }).observe({type: 'longtask', buffered: true}); } catch {}
})();`;

await page('Page.enable');
await page('Runtime.enable');
await page('Network.enable');
await page('Log.enable');
await page('Performance.enable');
await page('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
await page('Page.addScriptToEvaluateOnNewDocument', {source: pageProbe});

try {
  for (const route of routeDefinitions) {
    events.length = 0;
    const started = Date.now();
    await page('Page.navigate', {url: `${base}${route.path}`});
    await waitFor('document.readyState === "complete"', 15000);
    let readyMs = null;
    try { readyMs = await waitFor(`(() => { const el = document.querySelector(${JSON.stringify(route.ready)}); if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 10 && r.height > 10; })()`, 12000); } catch {}
    // Learn paints a loader while its content pack hydrates. Do not measure a
    // hidden shell as the ready surface.
    if (route.route === 'learn') {
      try { await waitFor('!document.documentElement.classList.contains("cf-learn-booting")', 5000); } catch {}
    }
    await sleep(900);
    const mark = 0;
    const errors = errorsSince(mark);
    const failed = failedSince(mark);
    const nav = await evaluate(`(() => {
      const n = performance.getEntriesByType('navigation')[0] || {};
      const r = window.__cfRelease || {};
      return {loadMs: Math.round(n.loadEventEnd || n.duration || 0), domContentLoadedMs: Math.round(n.domContentLoadedEventEnd || 0), lcpMs: Math.round(r.lcp || 0), cls: Math.round((r.cls || 0) * 1000) / 1000, longTaskMs: Math.round((r.longTasks || []).reduce((sum, value) => sum + value, 0)), longTasks: (r.longTasks || []).length, shifts: (r.shifts || []).sort((a, b) => b.value - a.value).slice(0, 6)};
    })()`);
    pages.push({
      route: route.route,
      url: route.path,
      ok: !errors.length && !failed.length && Boolean(nav.loadMs),
      readyMs: readyMs === null ? Math.round(Date.now() - started) : Math.round(readyMs + (nav.domContentLoadedMs || 0)),
      loadMs: nav.loadMs,
      lcpMs: nav.lcpMs,
      cls: nav.cls,
      longTasks: nav.longTasks,
      longTaskMs: nav.longTaskMs,
      shifts: nav.shifts,
      consoleErrors: errors,
      failedRequests: failed
    });
    routeErrors.push(...errors);
    routeFailed = [...new Set([...routeFailed, ...failed])];
    if (route.route === 'playground') load = {readyMs: pages[0].readyMs, ...nav, viewport: '1440x900'};
  }

  // Core flow. Start from a clean event list so core errors are attributable.
  events.length = 0;
  await page('Page.navigate', {url: `${base}/app/index.html?release-probe=1`});
  await waitFor('document.readyState === "complete"', 15000);
  await waitFor('!!document.querySelector("#editor textarea")', 15000);
  await sleep(1400);
  const editor = await evaluate(`(() => { const el = document.querySelector('#editor textarea'); if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; })()`);
  if (!editor) throw Error('Editor textarea is missing.');
  await click(editor.x, editor.y);
  await key('a', 'KeyA', 65, 2, ['selectAll']);
  await page('Input.insertText', {text: 'word = "hello"\nword.cap'});
  await sleep(1300);
  const popup = await evaluate(`(() => [...document.querySelectorAll('.code-completion')].map(row => {
    const r = row.getBoundingClientRect();
    const label = (row.querySelector('.code-completion-name, span')?.textContent || row.textContent || '').trim();
    return {label, x: r.x + r.width / 2, y: r.y + r.height / 2};
  }).filter(row => row.label))()`);
  // Move the completion selection away from capitalize first, then hover
  // capitalize itself. The step must prove that hover changed the card to the
  // hovered method and its transform; an open keyboard preview alone must fail.
  const popupRow = popup.find(row => /^capitalize($|\s)/.test(row.label)) || popup.find(row => /^capitalize/.test(row.label)) || popup[0] || null;
  const steps = [];
  const step = (id, label, ok, detail) => steps.push({id, label, ok: Boolean(ok), detail: detail || ''});
  const reader = () => evaluate(`(() => {
    const el = document.querySelector('.method-reader');
    const title = document.querySelector('.method-reader-title')?.textContent || '';
    const signature = document.querySelector('.method-signature')?.textContent || '';
    const transform = document.querySelector('.method-transform-preview .method-value-preview')?.textContent || '';
    const note = document.querySelector('.method-transform-note')?.textContent || '';
    const sig = document.querySelector('.method-signature');
    const tr = document.querySelector('.method-transform-preview');
    const desc = document.querySelector('.method-description');
    const top = node => node ? node.getBoundingClientRect().top : null;
    const rect = el?.getBoundingClientRect();
    return {hidden: el?.hidden ?? null, open: Boolean(el && !el.hidden && rect && rect.width > 2 && rect.height > 2 && getComputedStyle(el).visibility !== 'hidden'), title, signature, transform, note,
      order: Boolean(sig && tr && top(tr) < top(sig) && (!desc || top(sig) < top(desc)))};
  })()`);

  // Close the keyboard-owned card without moving focus or closing the popup.
  // The test hook is present only on ?release-probe=1. The hover below must
  // open the card again from hidden.
  const probeHook = await evaluate(`(() => { const hook = window.__codefieldReleaseProbe; if (!hook) return false; hook.closeCard(); return true; })()`);
  await sleep(150);
  const beforeCard = await reader();

  let completionMs = null;
  if (popupRow) {
    await evaluate(`(() => {
      const reader = document.querySelector('.method-reader');
      const title = document.querySelector('.method-reader-title');
      window.__cfHover = {start: performance.now(), end: 0};
      const read = () => {
        if (reader && !reader.hidden && /String#capitalize$/.test(title?.textContent || '') && !window.__cfHover.end) {
          window.__cfHover.end = performance.now() - window.__cfHover.start;
        } else requestAnimationFrame(read);
      };
      requestAnimationFrame(read);
    })()`);
    await mouse(popupRow.x, popupRow.y);
    for (let i = 0; i < 12; i += 1) {
      await sleep(25);
      completionMs = await evaluate('window.__cfHover?.end || 0');
      if (completionMs) break;
    }
    let state = await reader();
    if (!state.open || !/String#capitalize$/.test(state.title)) {
      // The first pointer move can race a busy worker or an animation. Retry
      // once, but never treat a hidden or unchanged card as a pass.
      await mouse(OUT_POINT.x, OUT_POINT.y);
      await sleep(400);
      await mouse(popupRow.x, popupRow.y);
      await sleep(220);
      state = await reader();
    }
    const latency = completionMs === null || completionMs === undefined ? 'not measured' : `${Math.round(completionMs)} ms`;
    const fromClosed = probeHook && !beforeCard.open;
    const transformOk = state.transform.includes('hello') && state.transform.includes('Hello');
    step('completionHover', 'Completion hover opens the method card from the completion list', state.open && fromClosed && /String#capitalize$/.test(state.title) && transformOk, `${fromClosed ? 'closed' : 'not closed'} → ${state.title || 'no title'} · ${state.transform || 'no transform'} · ${latency}`);
  } else {
    step('completionHover', 'Completion hover updates the method card', false, 'No completion rows appeared.');
  }

  // Leave the completion list. The point must be outside the method rail;
  // the rail itself is a valid hover target and would keep the card alive.
  await mouse(OUT_POINT.x, OUT_POINT.y);
  await sleep(650);
  let state = await reader();
  step('leaveCloses', 'Leaving the card closes a hover preview', !state.open, state.open ? `still open: ${state.title}` : 'closed');

  // Close the popup and its keyboard preview, then use the method list.
  await key('Escape', 'Escape', 27);
  await sleep(350);
  const rowAt = async name => {
    await evaluate(`(() => {
      const b = document.querySelector('.selected-method[data-method="${name}"]');
      const pane = b?.closest('.method-dock-pane');
      if (!b || !pane) return false;
      b.scrollIntoView({block:'center'});
      return true;
    })()`);
    await sleep(220);
    return evaluate(`(() => {
      const b = document.querySelector('.selected-method[data-method="${name}"]');
      if (!b) return null;
      const r = b.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return {x: r.x + r.width / 2, y: r.y + r.height / 2, hit: String(hit?.closest('.selected-method')?.dataset?.method || '')};
    })()`);
  };
  // Filter to the row so a six-row shortlist cannot leave the target under
  // other chrome. The user-facing list behaves the same way.
  await evaluate(`(() => { const q=document.querySelector('#selected-search'); if(!q)return false; q.value='capitalize'; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
  await sleep(180);
  let capitalize = await rowAt('capitalize');
  if (capitalize) {
    await mouse(capitalize.x, capitalize.y);
    await sleep(250);
    state = await reader();
  } else {
    state = {hidden: true, title: '', transform: '', note: '', order: false};
  }
  step('transform', 'Transform preview shows before → after', state.transform.includes('hello') && state.transform.includes('Hello') && state.transform.includes('→'), state.transform || `No transform preview: ${JSON.stringify(state)}`);
  step('order', 'Transform sits above the signature', state.order, state.order ? 'transform → signature → description' : `Correct order not observed: ${JSON.stringify(state)}`);

  // A click pins the card even after the pointer leaves. Re-read the row after
  // the card opens: the list gets shorter and the old coordinates can drift.
  let pinned = false;
  if (capitalize) {
    const pinPoint = await rowAt('capitalize');
    if (pinPoint) await click(pinPoint.x, pinPoint.y);
    await sleep(250);
    await mouse(OUT_POINT.x, OUT_POINT.y);
    await sleep(650);
    state = await reader();
    pinned = state.hidden === false;
    await evaluate(`window.__codefieldReleaseProbe?.closeCard(); true`);
    await sleep(350);
  }
  step('clickPins', 'A click keeps the card open', pinned, pinned ? 'card stayed open' : 'card closed after click');

  // A method with no observable transform must explain the gap, not hide it.
  // It is outside the six-row shortlist, so filter the list to it first.
  await evaluate(`(() => { const q=document.querySelector('#selected-search'); if(!q)return false; q.value='casecmp'; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
  await sleep(180);
  const casecmp = await rowAt('casecmp');
  if (casecmp) {
    await mouse(casecmp.x, casecmp.y);
    await sleep(300);
    state = await reader();
  } else {
    state = {hidden: true, note: '', title: ''};
  }
  step('noPreviewNote', 'A method without a value shows a clear note', Boolean(state.note && state.note.trim().length > 8), state.note || 'No note found');
  await mouse(OUT_POINT.x, OUT_POINT.y);
  await sleep(450);
  await evaluate(`window.__codefieldReleaseProbe?.closeCard(); true`);
  await sleep(300);
  // Restore the six-row default and re-read the row for the latency loop.
  await evaluate(`(() => { const q=document.querySelector('#selected-search'); if(!q)return false; q.value='capitalize'; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
  await sleep(180);
  capitalize = await rowAt('capitalize');

  // Hover latency: six open/close cycles on the real row.
  const samples = [];
  if (capitalize) {
    for (let i = 0; i < 6; i += 1) {
      await mouse(OUT_POINT.x, OUT_POINT.y);
      await sleep(550);
      await evaluate(`window.__codefieldReleaseProbe?.closeCard(); true`);
      await sleep(180);
      // Only time a closed card; an already-open card would measure a no-op.
      const closed = await evaluate(`document.querySelector('.method-reader')?.hidden !== false`);
      if (!closed) continue;
      await evaluate(`(() => { const reader = document.querySelector('.method-reader'); window.__cfHover = {start: performance.now(), end: 0}; const tick = () => { if (reader && !reader.hidden && !window.__cfHover.end) window.__cfHover.end = performance.now() - window.__cfHover.start; else requestAnimationFrame(tick); }; requestAnimationFrame(tick); return true; })()`);
      await mouse(capitalize.x, capitalize.y);
      let value = 0;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        await sleep(20);
        value = await evaluate('window.__cfHover?.end || 0');
        if (value) break;
      }
      if (value) samples.push(Math.round(value));
      await mouse(OUT_POINT.x, OUT_POINT.y);
      await sleep(500);
      await evaluate(`window.__codefieldReleaseProbe?.closeCard(); true`);
      await sleep(150);
    }
  }
  samples.sort((a, b) => a - b);
  const p50 = samples.length ? samples[Math.floor((samples.length - 1) * 0.5)] : null;
  const p95 = samples.length ? samples[Math.min(samples.length - 1, Math.ceil(samples.length * 0.95) - 1)] : null;

  // Memory and listener growth. Warm up first, then compare two GC points.
  await page('HeapProfiler.enable');
  const metricsNow = async () => {
    await page('HeapProfiler.collectGarbage');
    await sleep(180);
    const heap = await page('Runtime.getHeapUsage');
    const metrics = await page('Performance.getMetrics');
    const value = name => Number(metrics.metrics?.find(metric => metric.name === name)?.value || 0);
    return {heap: Number(heap.usedSize || 0), nodes: value('Nodes'), listeners: value('JSEventListeners')};
  };
  for (let i = 0; i < 3; i += 1) {
    if (!capitalize) break;
    await mouse(capitalize.x, capitalize.y);
    await sleep(120);
    await mouse(OUT_POINT.x, OUT_POINT.y);
    await sleep(420);
  }
  await mouse(OUT_POINT.x, OUT_POINT.y);
  await sleep(300);
  const beforeMemory = await metricsNow();
  const cycles = 14;
  for (let i = 0; i < cycles; i += 1) {
    if (!capitalize) break;
    await mouse(capitalize.x, capitalize.y);
    await sleep(100);
    await mouse(OUT_POINT.x, OUT_POINT.y);
    await sleep(400);
  }
  await mouse(OUT_POINT.x, OUT_POINT.y);
  await sleep(300);
  const after = await metricsNow();
  const growthPct = beforeMemory.heap ? Math.max(0, (after.heap - beforeMemory.heap) / beforeMemory.heap * 100) : null;

  // Accessibility: a quick machine check, not a screen-reader pass.
  const a11y = await evaluate(`(() => {
    const visible = el => { const c = getComputedStyle(el), r = el.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 1 && r.height > 1; };
    const controls = [...document.querySelectorAll('button, a[href], [role="button"], summary, select, input:not([type="hidden"]), textarea')].filter(visible);
    const name = el => (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || el.getAttribute('placeholder') || el.labels?.[0]?.textContent || el.textContent || '').trim();
    const unlabeled = controls.filter(el => !name(el)).slice(0, 12).map(el => (el.id ? '#' + el.id : el.tagName.toLowerCase()) + '.' + String(el.className || '').split(' ')[0]);
    const ids = new Map();
    for (const el of document.querySelectorAll('[id]')) if (visible(el)) ids.set(el.id, (ids.get(el.id) || 0) + 1);
    const duplicateVisibleIds = [...ids].filter(([, count]) => count > 1).map(([value]) => value).slice(0, 8);
    const imagesNoAlt = [...document.images].filter(visible).filter(img => !img.hasAttribute('alt')).map(img => img.src.split('/').pop()).slice(0, 8);
    return {unlabeled, duplicateVisibleIds, imagesNoAlt};
  })()`);

  // Keyboard path, before the run switches the page to JavaScript. Typing a
  // prefix and arrowing through the completion list must preview the same card
  // as a pointer hover.
  const completionState = () => evaluate(`(() => {
    const popups = [...document.querySelectorAll('.code-completions')].filter(el => !el.hidden);
    const popup = popups.at(-1) || null;
    const rows = popup ? [...popup.querySelectorAll('.code-completion')] : [];
    const selected = popup?.querySelector('.code-completion.selected') || null;
    return {count: rows.length, label: (selected?.querySelector('.code-completion-name, span')?.textContent || selected?.textContent || '').trim(), hidden: !popup, popups: document.querySelectorAll('.code-completions').length};
  })()`);
  const waitKeyboard = async (predicate, timeout = 4000) => {
    const started = Date.now();
    let select, card;
    do {
      select = await completionState();
      card = await reader();
      if (predicate(select, card)) return {select, card, ok: true};
      await sleep(100);
    } while (Date.now() - started < timeout);
    return {select, card, ok: false};
  };
  let keyboard = {ok: false, detail: 'Keyboard preview was not reached.'};
  try {
    await evaluate(`window.__codefieldReleaseProbe?.closeCard(); true`);
    await mouse(OUT_POINT.x, OUT_POINT.y);
    await click(editor.x, editor.y);
    await mouse(OUT_POINT.x, OUT_POINT.y);
    await key('a', 'KeyA', 65, 2, ['selectAll']);
    await page('Input.insertText', {text: 'word = "hello"\nword.ca'});
    const initial = await waitKeyboard((select, card) => !select.hidden && /^capitalize/.test(select.label) && card.open && /capitalize/.test(card.title) && card.transform.includes('Hello'));
    const initialSelect = initial.select, initialCard = initial.card;

    await key('a', 'KeyA', 65, 2, ['selectAll']);
    await page('Input.insertText', {text: 'word = "hello"\nword.ch'});
    const chars = await waitKeyboard((select, card) => !select.hidden && /^chars/.test(select.label) && card.open && /chars/.test(card.title) && card.transform.length > 0);
    const charsSelect = chars.select, charsCard = chars.card;
    const charsPoint = await evaluate(`(() => { const row = document.querySelector('.code-completion.selected'); if (!row) return null; const r = row.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; })()`);
    await evaluate(`window.__codefieldReleaseProbe?.closeCard(); true`);
    await sleep(160);
    if (charsPoint) await mouse(charsPoint.x, charsPoint.y);
    const hoveredChars = await waitKeyboard((select, card) => card.open && /chars/.test(card.title) && card.transform.length > 0);
    await mouse(OUT_POINT.x, OUT_POINT.y);
    await sleep(450);

    await key('ArrowDown', 'ArrowDown', 40);
    const arrow = await waitKeyboard((select, card) => !select.hidden && select.label !== charsSelect.label && card.open && card.title.includes(select.label.replace(/\(.*/, '')));
    const arrowSelect = arrow.select, arrowCard = arrow.card;

    // Escape must close the popup and the card it owns.
    await key('Escape', 'Escape', 27);
    const escaped = await waitKeyboard((select, card) => select.hidden && !card.open);

    // Enter must accept the highlighted method and keep its card open.
    await key('a', 'KeyA', 65, 2, ['selectAll']);
    await page('Input.insertText', {text: 'word = "hello"\nword.ch'});
    const enterReady = await waitKeyboard((select, card) => !select.hidden && /^chars/.test(select.label));
    await key('ArrowDown', 'ArrowDown', 40);
    await key('Enter', 'Enter', 13);
    const accepted = await waitKeyboard((select, card) => select.hidden && card.open && /chomp/.test(card.title));
    const acceptedText = await evaluate(`(() => document.querySelector('#editor textarea')?.value || '')()`);
    const acceptedLine = acceptedText.trim().split('\n').at(-1) || '';
    const enterOk = enterReady.ok && accepted.ok && /word\.chomp$/.test(acceptedLine);

    // Desktop split: from 900 px up the method list stays visible beside the
    // method card. No long reader replaces it and no expand control exists.
    await page('Emulation.setDeviceMetricsOverride', {width: 1024, height: 900, deviceScaleFactor: 1, mobile: false});
    await sleep(400);
    const split = await evaluate(`(() => {
      const dock = document.querySelector('.method-rail .method-dock');
      const reader = document.querySelector('.method-reader');
      const d = dock?.getBoundingClientRect(), r = reader?.getBoundingClientRect();
      return {dock: Boolean(d && d.width > 40 && d.height > 40 && getComputedStyle(dock).display !== 'none'), reader: Boolean(r && r.width > 40 && r.height > 40 && getComputedStyle(reader).display !== 'none'), expand: Boolean(document.querySelector('.method-rail > .core-expand'))};
    })()`);

    // The card shrinks the list. A row that was visible at the bottom of the
    // full list must scroll back into the shorter pane when its card opens.
    await sleep(1400);
    await evaluate(`window.__codefieldReleaseProbe?.closeCard(); true`);
    await sleep(350);
    const cardClosed = await evaluate(`document.querySelector('.method-reader')?.hidden === true`);
    const bottomRow = await evaluate(`(() => {
      const pane = document.querySelector('#method-pane-methods .method-dock-pane') || document.querySelector('.method-rail .method-dock-pane');
      const rows = [...document.querySelectorAll('#selected-methods button.selected-method')];
      if (!pane || !rows.length) return null;
      const p = pane.getBoundingClientRect();
      const inside = rows.filter(row => { const b = row.getBoundingClientRect(); return b.top >= p.top && b.bottom <= p.bottom - 4; });
      const b = inside.at(-1);
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return {x: r.x + r.width / 2, y: r.y + r.height / 2, label: b.dataset.method || ''};
    })()`);
    if (bottomRow) await mouse(bottomRow.x, bottomRow.y);
    const hoverRow = bottomRow ? await waitKeyboard((select, card) => card.open && card.title.toLowerCase().includes(bottomRow.label.toLowerCase())) : {ok: false};
    const rowVisible = await evaluate(`(() => {
      const b = document.querySelector('#selected-methods button.selected-method.is-active');
      const pane = b?.closest('.method-dock-pane');
      if (!b || !pane) return false;
      const r = b.getBoundingClientRect(), p = pane.getBoundingClientRect();
      return r.top >= p.top - 1 && r.bottom <= p.bottom + 1;
    })()`);
    await evaluate(`document.querySelector('#selected-methods button.selected-method.is-active')?.focus({preventScroll: true}); true`);
    await key('ArrowDown', 'ArrowDown', 40);
    await sleep(300);
    const arrowRow = await evaluate(`(() => {
      const b = document.querySelector('#selected-methods button.selected-method.is-active');
      const pane = b?.closest('.method-dock-pane');
      if (!b || !pane) return {label: '', visible: false};
      const r = b.getBoundingClientRect(), p = pane.getBoundingClientRect();
      return {label: b.dataset.method || '', visible: r.top >= p.top - 1 && r.bottom <= p.bottom + 1};
    })()`);
    const arrowTitle = await evaluate(`document.querySelector('.method-reader-title')?.textContent || ''`);
    const listSplitOk = Boolean(cardClosed && hoverRow.ok && rowVisible && arrowRow.visible && arrowRow.label && arrowTitle.toLowerCase().includes(arrowRow.label.toLowerCase()));
    await page('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
    await sleep(200);
    const splitOk = split.dock && split.reader && !split.expand && listSplitOk;

    keyboard = {ok: Boolean(initial.ok && chars.ok && hoveredChars.ok && arrow.ok && escaped.ok && enterOk && splitOk), initial: initial.ok, chars: chars.ok, hover: hoveredChars.ok, arrow: arrow.ok, escape: escaped.ok, enter: enterOk, split: splitOk, detail: `.ca ${initialSelect.label || 'none'} / ${initialCard.title || 'none'} ${initialCard.transform || 'no transform'} flags=${[initial.ok,initialSelect.hidden,initialCard.open]} · .ch ${charsSelect.label || 'none'} (${charsSelect.count}) / ${charsCard.title || 'none'} ${charsCard.transform || 'no transform'} flags=${[chars.ok,charsSelect.hidden,charsCard.open]} · chars hover=${hoveredChars.ok} · arrow ${arrowSelect.label || 'none'}/${arrowCard.title || 'none'} flags=${[arrow.ok,arrowSelect.hidden,arrowCard.open]} · escape=${escaped.ok} · enter=${enterOk} (${acceptedLine || 'no text'}) / ${accepted.card.title || 'no title'} · split=${splitOk}`};
    step('keyboardPreview', 'Typing, arrows, Enter and Escape control the method preview', keyboard.ok, keyboard.detail);
  } catch (error) {
    keyboard = {ok: false, detail: String(error?.message || error)};
    step('keyboardPreview', 'Typing, arrows, Enter and Escape control the method preview', false, keyboard.detail);
  }

  // Run JavaScript and read the real output.
  let run = {ok: false, language: 'javascript', detail: 'Run was not reached.'};
  const runStarted = Date.now();
  try {
    await evaluate(`(() => { const select = document.querySelector('#language'); if (!select) return false; select.value = 'javascript'; select.dispatchEvent(new Event('change', {bubbles: true})); return true; })()`);
    await sleep(900);
    await waitFor('!!document.querySelector("#editor textarea")', 12000);
    const box = await evaluate(`(() => { const el = document.querySelector('#editor textarea'); const r = el.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; })()`);
    await click(box.x, box.y);
    await key('a', 'KeyA', 65, 2, ['selectAll']);
    await page('Input.insertText', {text: 'console.log("hello"); console.log(6 * 7)'});
    await sleep(500);
    await evaluate(`document.querySelector('#run')?.click(); true`);
    let output = '';
    for (let attempt = 0; attempt < 80; attempt += 1) {
      await sleep(250);
      output = await evaluate(`document.querySelector('#output')?.innerText || ''`);
      if (/hello/i.test(output) && /42/.test(output)) break;
    }
    const ok = /hello/i.test(output) && /42/.test(output);
    run = {ok, language: 'javascript', ms: Date.now() - runStarted, detail: ok ? 'hello and 42 printed' : `output did not contain hello and 42: ${output.slice(0, 160)}`, output: output.slice(-300)};
  } catch (error) {
    run = {ok: false, language: 'javascript', ms: Date.now() - runStarted, detail: String(error?.message || error)};
  }

  const coreErrors = errorsSince(0);
  const coreFailed = failedSince(0);
  const report = {
    at: new Date().toISOString(),
    base,
    viewport: '1440x900',
    pages,
    load,
    core: {steps, consoleErrors: [...new Set([...coreErrors, ...routeErrors])], failedRequests: [...new Set([...coreFailed, ...routeFailed])]},
    interaction: {samples, p50, p95, completionHoverMs: completionMs === null || completionMs === undefined ? null : Math.round(completionMs)},
    memory: {
      beforeBytes: beforeMemory.heap, afterBytes: after.heap,
      growthPct: growthPct === null ? null : round(growthPct),
      nodesBefore: beforeMemory.nodes, nodesAfter: after.nodes, nodeGrowth: after.nodes - beforeMemory.nodes,
      listenersBefore: beforeMemory.listeners, listenersAfter: after.listeners, listenerGrowth: after.listeners - beforeMemory.listeners,
      cycles
    },
    a11y,
    run
  };
  await mkdir(dirname(out), {recursive: true});
  await writeFile(out, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({pages: pages.map(page => ({route: page.route, ok: page.ok, loadMs: page.loadMs})), steps, interaction: report.interaction, memory: report.memory, run: report.run, a11y}, null, 2));
  console.log(`Wrote ${out}`);
} finally {
  socket.close();
  browser.kill();
  await sleep(300);
  await rm(profile, {recursive: true, force: true}).catch(() => {});
}
