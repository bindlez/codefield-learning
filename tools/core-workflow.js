// Core workflow audit: the surfaces a learner needs to build and play for hours.
//
// Drives a real headless browser through the editor, run pipeline, panel
// visibility, keyboard shortcuts, version history, practice lab, find, and the
// drop-in voice surface. Every step reports pass/fail with evidence, so a
// half-finished workflow shows up as a named failure rather than a vibe.
//
// Usage: node tools/core-workflow.js [baseUrl]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const browsers = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'];
const browser = browsers.find(p => existsSync(p));
if (!browser) { console.error('No browser found'); process.exit(2); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-core-'));
const WIDTH = Number(process.env.AUDIT_WIDTH || 1440), HEIGHT = Number(process.env.AUDIT_HEIGHT || 900);
const port = 9700 + Math.floor(Math.random() * 200);
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 60 && !version; i += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) { console.error('Browser did not start'); child.kill(); process.exit(2); }
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); }
  else if (m.method) events.push(m);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (m, p = {}) => send(m, p, sessionId);
await page('Page.enable'); await page('Runtime.enable'); await page('Network.enable'); await page('Log.enable');
// Always audit what is on disk, never a cached bundle from an earlier build.
await page('Network.setCacheDisabled', { cacheDisabled: true });
await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
const ev = async expression => {
  const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description || r.exceptionDetails.text };
  return r.result?.value;
};
const consoleErrors = () => [...new Set(events
  .filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params?.entry?.level === 'error'))
  .map(e => e.params?.exceptionDetails?.exception?.description || e.params?.entry?.text))];
const failedRequests = () => [...new Set(events.filter(e => e.method === 'Network.loadingFailed' && !e.params?.canceled).map(e => e.params.errorText))];

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 600) }); return ok; };

async function goto(url) {
  events.length = 0;
  await page('Page.navigate', { url });
  for (let i = 0; i < 150; i += 1) { if (await ev('document.readyState === "complete"')) break; await sleep(100); }
  await sleep(1200);
}

async function key(code, { ctrl = false, key: k = code } = {}) {
  const modifiers = ctrl ? 2 : 0;
  await page('Input.dispatchKeyEvent', { type: 'keyDown', modifiers, key: k, code, windowsVirtualKeyCode: k.length === 1 ? k.toUpperCase().charCodeAt(0) : 0 });
  await page('Input.dispatchKeyEvent', { type: 'keyUp', modifiers, key: k, code });
  await sleep(250);
}

await goto(`${base}/app/index.html`);
await ev(`(() => { try { localStorage.clear(); } catch {} return true; })()`);
await goto(`${base}/app/index.html`);
check('playground loads without console errors', consoleErrors().length === 0, consoleErrors().join('\n'));
check('playground loads without failed requests', failedRequests().length === 0, failedRequests().join('\n'));

// Every core panel must be on screen with a usable height.
const panels = await ev(`[...document.querySelectorAll('.layout > *, .editor-area > *')]
  .filter(node => node.className)
  .filter(node => getComputedStyle(node).display !== 'none')
  .map(node => { const r = node.getBoundingClientRect(); return { cls: node.className, w: Math.round(r.width), h: Math.round(r.height), hidden: node.hidden }; })`);
const zeroPanels = panels.filter(p => !p.hidden && (p.w === 0 || p.h === 0));
check('every mounted panel has visible size', zeroPanels.length === 0, JSON.stringify(zeroPanels));

// Layout must not scroll horizontally at desktop width.
const overflow = await ev(`({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth })`);
check('no horizontal page overflow', overflow.scroll <= overflow.client, JSON.stringify(overflow));

// Core globals the voice solution needs.
const globals = await ev(`({ core: typeof window.codefieldCore, version: window.codefieldCore?.version, spoken: typeof window.codefieldCore?.spoken, editors: typeof window.codefieldEditors, palette: typeof window.codefieldPalette })`);
check('codefieldCore v1 is available', globals.core === 'object' && globals.version === 1, JSON.stringify(globals));
check('spoken drop-in surface is available', globals.spoken === 'object', JSON.stringify(globals));
check('editor registry is available', globals.editors === 'object', JSON.stringify(globals));

// Editor round-trip through the public command surface.
const typed = await ev(`(() => {
  const core = window.codefieldCore;
  const snapshot = core.execute('snapshot');
  if (!snapshot.ok) return snapshot;
  core.execute('insert', { text: 'puts 6 * 7' });
  const after = core.execute('snapshot');
  const found = core.execute('find', { text: '6 * 7' });
  core.execute('undo');
  const undone = core.execute('snapshot');
  return { before: snapshot.code, after: after.code, found, undone: undone.code };
})()`);
check('editor insert/find/undo round-trip', typed?.after?.includes('puts 6 * 7') && typed?.found?.ok === true && !typed?.undone?.endsWith('puts 6 * 7'), JSON.stringify(typed));

// Spoken planning never edits the code.
const planned = await ev(`(() => {
  const spoken = window.codefieldCore.spoken;
  const editor = window.codefieldEditors.activeEditor();
  editor.replaceAll('one two three');
  editor.selectRange(0, 0);
  const before = editor.getValue();
  const select = spoken.plan('select next word');
  const unknown = spoken.plan('banana smoothie');
  const long = spoken.plan('insert ' + 'x'.repeat(300));
  return { before, unchanged: editor.getValue() === before, select, unknown: unknown.command.type, longNeedsConfirm: long.needsConfirmation };
})()`);
check('spoken plan is read-only', planned?.unchanged === true, JSON.stringify(planned));
check('spoken selection grammar resolves', planned?.select?.selection, JSON.stringify(planned?.select));
check('unknown speech is refused, not inserted', planned?.unknown === 'unknown', JSON.stringify(planned));
check('large spoken edits need confirmation', planned?.longNeedsConfirm === true, JSON.stringify(planned));

const applied = await ev(`(() => {
  const spoken = window.codefieldCore.spoken;
  const editor = window.codefieldEditors.activeEditor();
  editor.replaceAll('');
  const insert = spoken.apply('insert puts 1');
  const gated = spoken.apply('select all');
  const afterGated = editor.getValue();
  editor.replaceAll('');
  const big = spoken.apply('insert ' + 'y'.repeat(300));
  const confirmed = spoken.apply('insert ' + 'y'.repeat(300), { confirmed: true });
  return { insert, gated, afterGated, bigNeedsConfirm: big.needsConfirmation, confirmedOk: confirmed.ok, length: editor.getValue().length };
})()`);
check('spoken insert goes through the editor', applied?.insert?.ok === true, JSON.stringify(applied?.insert));
check('spoken select all works', applied?.gated?.ok === true, JSON.stringify(applied?.gated));
check('gated edit does not touch code until confirmed', applied?.bigNeedsConfirm === true && applied?.confirmedOk === true && applied?.length === 300, JSON.stringify(applied));

const providers = await ev(`(() => {
  const spoken = window.codefieldCore.spoken;
  const registered = spoken.register({ id: 'audit-stub', label: 'Audit stub', createRecognizer: () => ({ start() { setTimeout(() => this.onresult({ results: [[{ transcript: 'insert puts 42' }]] }), 10); }, stop() {} }) });
  return { registered, listed: spoken.providers() };
})()`);
check('a voice provider registers', providers?.registered === true && providers.listed?.some(p => p.id === 'audit-stub'), JSON.stringify(providers));

const listened = await ev(`(async () => {
  const editor = window.codefieldEditors.activeEditor();
  editor.replaceAll('');
  const result = await window.codefieldCore.spoken.listen('audit-stub', { timeoutMs: 4000 });
  return { transcript: result.transcript, applied: result.result, code: editor.getValue() };
})()`);
check('listen() applies a stub transcript', listened?.code?.includes('puts 42'), JSON.stringify(listened));

// Run pipeline: every offline language must print real output in the rail.
const runOnce = async (language, code) => {
  events.length = 0;
  await ev(`(() => { const s = document.querySelector('#language'); s.value = ${JSON.stringify(language)}; s.dispatchEvent(new Event('change')); return true; })()`);
  await sleep(500);
  await ev(`(() => { const ed = window.codefieldEditors.activeEditor(); ed.replaceAll(${JSON.stringify(code)}); return true; })()`);
  await sleep(400);
  await ev(`document.querySelector('#run').click()`);
  let text = '';
  for (let i = 0; i < 160; i += 1) {
    await sleep(250);
    text = await ev(`(() => { const out = document.querySelector('#output'); return out ? out.innerText : ''; })()`);
    const state = await ev(`document.querySelector('.compact-runner-state')?.dataset.state`);
    if (state && state !== 'running' && /42/.test(text)) break;
  }
  const visible = await ev(`(() => {
    const panel = document.querySelector('.compact-runner-output');
    const out = document.querySelector('#output');
    if (!panel || !out) return { visible: false };
    const paneSelected = document.querySelector('.compact-runner-tabs button[aria-selected="true"]')?.dataset.pane;
    if (paneSelected === 'output') panel.hidden = false;
    const r = out.getBoundingClientRect();
    return { paneSelected, w: Math.round(r.width), h: Math.round(r.height) };
  })()`);
  return { text, visible, errors: consoleErrors() };
};
for (const [language, code] of [['javascript', 'console.log(40 + 2);'], ['ruby', 'puts 40 + 2'], ['python', 'print(40 + 2)']]) {
  const run = await runOnce(language, code);
  check(`run ${language} prints 42`, /42/.test(run.text), run.text.slice(-300));
  check(`run ${language} reports no console errors`, run.errors.length === 0, run.errors.join('\n'));
}

// The rail tab switch must actually show the output pane.
const outputTab = await ev(`(() => {
  const tab = [...document.querySelectorAll('.compact-runner-tabs button')].find(b => b.dataset.pane === 'output');
  if (!tab) return { found: false };
  tab.click();
  const pane = document.querySelector('.compact-runner-output');
  const out = document.querySelector('#output');
  const r = out.getBoundingClientRect();
  return { found: true, hidden: pane.hidden, w: Math.round(r.width), h: Math.round(r.height), text: out.innerText.slice(-120) };
})()`);
check('Run output tab shows the program output', outputTab?.found && !outputTab.hidden && outputTab.w > 40 && outputTab.h > 20, JSON.stringify(outputTab));

// Live typing values: computed bindings must resolve before the auto-run
// debounce, so the panels guide the next keystroke rather than the last run.
const typeLive = async (language, code, wait = 220) => {
  await ev(`(() => { const s = document.querySelector('#language'); s.value = ${JSON.stringify(language)}; s.dispatchEvent(new Event('change')); return true; })()`);
  await sleep(600);
  await ev(`(() => { const ed = window.codefieldEditors.activeEditor(); ed.replaceAll(${JSON.stringify(code)}); return true; })()`);
  await sleep(wait);
  return ev(`(() => {
    const text = s => document.querySelector(s)?.textContent?.replace(/\\s+/g, ' ').trim() || '';
    return { current: text('.editor-current-value'), live: document.querySelector('.editor-current-value')?.dataset.live, map: text('#code-map-vars'), expression: text('.expression-preview'), expressionHidden: document.querySelector('.expression-preview')?.hidden };
  })()`);
};
const liveJs = await typeLive('javascript', 'const prices = [12, 5, 20];\nconst budget = 30;\nconst affordable = prices.filter(p => p <= 20);\nconst total = prices.reduce((sum, p) => sum + p, 0);');
check('live values resolve a computed binding before a run', liveJs?.live === 'typing' && /total = 37/.test(liveJs.current) && /Typing preview/.test(liveJs.current), JSON.stringify(liveJs));
check('the code map shows live values, not only names', /prices/.test(liveJs.map) && /affordable/.test(liveJs.map) && /total · Number/.test(liveJs.map) && /37/.test(liveJs.map), liveJs.map);
const mapFit = await ev(`(() => [...document.querySelectorAll('.code-map-chips')].map(el => ({ sw: el.scrollWidth, cw: el.clientWidth })))()`);
const mapBox = await ev(`(() => { const r = document.querySelector('.code-map')?.getBoundingClientRect(); return { h: Math.round(r?.height || 0), w: Math.round(r?.width || 0) }; })()`);
check('the code map fits and stays compact with four bindings', Array.isArray(mapFit) && mapFit.every(x => x.sw <= x.cw + 2) && mapBox.h <= 50, JSON.stringify({ mapFit, mapBox }));
const liveBare = await typeLive('javascript', 'const prices = [12, 5, 20];\n\nprices.filter(p => p > 5).map(p => p * 10)');
check('a bare line previews its own result while typing', /prices\.filter/.test(liveBare.current) && /\[120,200\]/.test(liveBare.current) && /Typing preview/.test(liveBare.current), JSON.stringify(liveBare));
const caretMove = await ev(`(() => new Promise(resolve => {
  const ed = window.codefieldEditors.activeEditor();
  ed.replaceAll('1 + 2');
  const input = document.querySelector('#editor textarea');
  input.focus(); input.setSelectionRange(1, 1);
  input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'ArrowLeft' }));
  setTimeout(() => { const el = document.querySelector('.editor-current-value'); resolve({ text: el?.textContent?.replace(/\\s+/g, ' ').trim(), live: el?.dataset.live, caret: input.selectionStart }); }, 140);
}))()`);
check('the current value follows the caret within a line', caretMove?.caret === 1 && /1 → 1/.test(caretMove.text) && !/1 \+ 2 → 3/.test(caretMove.text), JSON.stringify(caretMove));
const liveRuby = await typeLive('ruby', 'nums = [1, 2, 3]\nbig = nums.map { |n| n * 2 }\ntotal = nums.sum');
check('live values resolve Ruby blocks before a run', /total = 6/.test(liveRuby.current) && /Typing preview/.test(liveRuby.current), JSON.stringify(liveRuby));
const livePython = await typeLive('python', 'nums = [1, 2, 3]\ntotal = sum(nums)\nbig = total * 2');
check('live values resolve Python helpers before a run', /big = 12/.test(livePython.current) && /Typing preview/.test(livePython.current), JSON.stringify(livePython));
check('live typing adds no console errors', consoleErrors().length === 0, consoleErrors().join('\n'));

// Keyboard: Ctrl+Enter runs from the editor.
await ev(`(() => {
  const s = document.querySelector('#language');
  s.value = 'javascript';
  s.dispatchEvent(new Event('change'));
  return true;
})()`);
await sleep(700);
await ev(`(() => { const tab = document.querySelector('.compact-runner-tabs button[data-pane="atlas"]'); tab?.click(); const ed = window.codefieldEditors.activeEditor(); ed.replaceAll('console.log("kb run");'); ed.focus(); return true; })()`);
await sleep(400);
await page('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: 2, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await page('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await sleep(3000);
const afterShortcut = await ev(`document.querySelector('#output')?.innerText || ''`);
check('Ctrl+Enter runs the program', /kb run/.test(afterShortcut), afterShortcut.slice(-200));

// Brain help is an offer, not an interruption. A failed run must stay quiet
// long enough to read the message, must appear below the result instead of
// inside it, and must never interrupt someone who has started typing.
await ev(`(() => { document.querySelector('.compact-runner-tabs button[data-pane="output"]')?.click(); const ed = window.codefieldEditors.activeEditor(); ed.replaceAll('console.log(missing.value);'); ed.focus(); return true; })()`);
await sleep(400);
await ev(`document.querySelector('#run').click()`);
await sleep(2800);
const quietRun = await ev(`({ nudges: document.querySelectorAll('.brain-nudge').length, h: Math.round(document.querySelector('#output')?.getBoundingClientRect().height || 0), panelH: Math.round(document.querySelector('.output-panel')?.getBoundingClientRect().height || 0), output: document.querySelector('.compact-runner-output')?.innerText.slice(0, 120) || '' })`);
check('a failed run does not pop help immediately', quietRun.nudges === 0 && quietRun.h >= 30 && quietRun.output.length > 20, JSON.stringify(quietRun));
await page('Input.insertText', { text: ' ' });
await sleep(11500);
const typedQuiet = await ev(`({ nudges: document.querySelectorAll('.brain-nudge').length })`);
check('typing cancels the pending help offer', typedQuiet.nudges === 0, JSON.stringify(typedQuiet));
await ev(`document.querySelector('#run').click()`);
await sleep(13000);
const offered = await ev(`(() => {
  const card = document.querySelector('.brain-nudge[data-brain-live]');
  if (!card) return { found: false, nudges: document.querySelectorAll('.brain-nudge').length };
  const panel = document.querySelector('.output-panel');
  const out = document.querySelector('#output');
  const outBox = out?.getBoundingClientRect();
  const cardBox = card.getBoundingClientRect();
  return {
    found: true,
    insideResult: Boolean(card.closest('.output-panel, .practice-result-pane, .checkpoint-result, .learning-output')),
    afterPanel: Boolean(panel && (card.previousElementSibling === panel || card.previousElementSibling?.contains(panel) || card.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_PRECEDING)),
    belowResult: outBox && cardBox ? cardBox.top >= outBox.bottom - 2 : null,
    outputH: Math.round(outBox?.height || 0),
    errorText: (document.querySelector('.compact-runner-output')?.innerText || '').slice(0, 60),
    tall: Math.round(cardBox.height),
    panelH: Math.round(document.querySelector('.output-panel')?.getBoundingClientRect().height || 0),
    inViewport: cardBox.top >= 0 && cardBox.left >= 0 && cardBox.bottom <= innerHeight + 0.5 && cardBox.right <= innerWidth + 0.5,
    overlapsOutput: (() => { const o = document.querySelector('.output-panel')?.getBoundingClientRect(); return o ? !(cardBox.right <= o.left || cardBox.left >= o.right || cardBox.bottom <= o.top || cardBox.top >= o.bottom) : false; })(),
    title: card.querySelector('strong')?.textContent || ''
  };
})()`);
check('the help offer is a visible pill that leaves the result untouched', offered.found === true && offered.insideResult === false && offered.inViewport === true && offered.overlapsOutput === false && offered.panelH === quietRun.panelH && offered.errorText.length > 20 && offered.tall <= 160, JSON.stringify({ offered, before: quietRun.panelH }));
// Local guidance comes first: a Rust-style frame, help and one question before
// any model is offered.
const ladder = await ev(`(() => {
  const cards = [...document.querySelectorAll('.next-move')];
  const block = cards[cards.length - 1]?.querySelector('.debug-ladder');
  if (!block) return { found: false, cards: cards.length };
  block.querySelector('.dl-reveal')?.click();
  return {
    found: true,
    code: block.dataset.code,
    frame: Boolean(block.querySelector('.dl-frame')),
    help: Boolean(block.querySelector('.dl-help')),
    ask: Boolean(block.querySelector('.dl-ask')),
    hintShown: block.querySelector('.dl-hint') ? !block.querySelector('.dl-hint').hidden : false,
    habit: Boolean(block.querySelector('.dl-habit'))
  };
})()`);
check('a failure gets a local Rust-style frame and a hint before AI', ladder.found === true && /^(CF|E)\d+/.test(ladder.code || '') && ladder.frame === true && ladder.help === true && ladder.ask === true && ladder.hintShown === true && ladder.habit === true, JSON.stringify(ladder));
await ev(`document.querySelector('.brain-nudge[data-brain-live] .brain-dismiss')?.click()`);
await sleep(300);
const dismissed = await ev(`document.querySelectorAll('.brain-nudge[data-brain-live]').length`);
check('the help offer can be dismissed', dismissed === 0, String(dismissed));

// Friction notes appear only after typing and stay local.
await ev(`(() => {
  const ed = window.codefieldEditors.activeEditor();
  ed.replaceAll('const spareValue = 1;');
  document.querySelector('.code-input')?.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
})()`);
await sleep(2400);
const friction = await ev(`(() => { const strip = document.querySelector('#codefield-strict-review'); return strip ? { hidden: strip.hidden, text: (strip.textContent || '').trim().replace(/ +/g, ' ').slice(0, 140) } : { missing: true }; })()`);
check('small friction is named quietly after typing', friction.hidden === false && /spareValue/.test(friction.text || '') && /never used/.test(friction.text || ''), JSON.stringify(friction));
await ev(`document.querySelector('#codefield-strict-review .strict-strip-hide')?.click()`);

// Floating tutor: opening the chat must not move the page at all.
const pageBefore = await ev(`(() => {
  const rect = s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  return {
    editor: rect('.code-editor'),
    statement: rect('.statement'),
    chrome: [getComputedStyle(document.body).marginRight, getComputedStyle(document.body).paddingBottom],
    scroll: [Math.round(scrollX), Math.round(scrollY)]
  };
})()`);
await ev(`window.codefieldCoach?.open?.()`);
// Long enough for late font/editor layout to settle, matching what a reader sees.
await sleep(2400);
const glass = await ev(`(() => {
  const rect = s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const panel = document.querySelector('.coach');
  const style = getComputedStyle(panel);
  const bg = style.backgroundColor;
  const slash = /\\/\\s*([0-9.]+)\\s*\\)/.exec(bg);
  const comma = /rgba\\([^)]*,\\s*([0-9.]+)\\s*\\)/.exec(bg);
  const parts = slash ? [null, null, null, slash[1]] : comma ? [null, null, null, comma[1]] : [];
  const box = panel.getBoundingClientRect();
  return {
    open: panel.classList.contains('open'),
    side: /coach-(left|right)/.test(document.documentElement.className),
    editor: rect('.code-editor'),
    statement: rect('.statement'),
    chrome: [getComputedStyle(document.body).marginRight, getComputedStyle(document.body).paddingBottom],
    scroll: [Math.round(scrollX), Math.round(scrollY)],
    alpha: parts.length === 4 ? Number(parts[3]) : 1,
    bg,
    blur: style.backdropFilter || style.webkitBackdropFilter || '',
    inside: box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight,
    overlap: (() => { const e = document.querySelector('.code-input')?.getBoundingClientRect(); return e ? Math.max(0, Math.round(Math.min(box.right, e.right) - Math.max(box.left, e.left))) : null; })(),
    dockDisabled: document.querySelector('#coach-dock')?.disabled === true,
    headerTop: Math.round(document.querySelector('body > header')?.getBoundingClientRect().top ?? 0)
  };
})()`);
check('opening the tutor leaves the page exactly where it was', glass.open === true && glass.side === true && JSON.stringify(glass.editor) === JSON.stringify(pageBefore.editor) && JSON.stringify(glass.statement) === JSON.stringify(pageBefore.statement) && JSON.stringify(glass.chrome) === JSON.stringify(pageBefore.chrome) && JSON.stringify(glass.scroll) === JSON.stringify(pageBefore.scroll) && glass.headerTop === 0, JSON.stringify({ before: pageBefore, after: glass }));
check('the tutor is see-through glass', glass.alpha < 0.95 && /blur/.test(glass.blur) && glass.inside === true, JSON.stringify({ alpha: glass.alpha, blur: glass.blur, inside: glass.inside }));
check('the tutor sits beside the code, never on it', glass.overlap === 0, String(glass.overlap));
check('the side switch refuses a side that would cover the code', glass.dockDisabled === true, String(glass.dockDisabled));
await ev(`document.querySelector('#coach-peek')?.click()`);
// The glass alpha animates; finish the transition before measuring it.
await sleep(400);
const peeked = await ev(`(() => {
  const style = getComputedStyle(document.querySelector('.coach'));
  const bg = style.backgroundColor;
  const slash = /\\/\\s*([0-9.]+)\\s*\\)/.exec(bg);
  const comma = /rgba\\([^)]*,\\s*([0-9.]+)\\s*\\)/.exec(bg);
  const parts = slash ? [null, null, null, slash[1]] : comma ? [null, null, null, comma[1]] : [];
  const editor = document.querySelector('.code-editor')?.getBoundingClientRect();
  const under = editor ? document.elementFromPoint(editor.left + editor.width / 2, editor.top + 30) : null;
  return {
    on: document.documentElement.classList.contains('coach-peek'),
    bg,
    alpha: parts.length === 4 ? Number(parts[3]) : 1,
    log: getComputedStyle(document.querySelector('.coach-log')).pointerEvents,
    head: getComputedStyle(document.querySelector('.coach-head')).pointerEvents,
    passes: under ? !under.closest('.coach') : null
  };
})()`);
check('peek turns the tutor nearly clear and lets the code take the pointer', peeked.on === true && peeked.alpha <= 0.4 && peeked.log === 'none' && peeked.head === 'auto' && peeked.passes === true, JSON.stringify(peeked));
await ev(`document.querySelector('#coach-peek')?.click()`);
await sleep(250);
for (const [width, height] of [[1024, 768], [800, 900], [390, 844]]) {
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  await sleep(500);
  const narrow = await ev(`(() => {
    const box = document.querySelector('.coach')?.getBoundingClientRect();
    return box ? {
      inside: box.left >= 0 && box.right <= innerWidth + 0.5 && box.top >= 0 && box.bottom <= innerHeight + 0.5,
      overlap: (() => { const e = document.querySelector('.code-input')?.getBoundingClientRect(); return e ? Math.max(0, Math.round(Math.min(box.right, e.right) - Math.max(box.left, e.left))) : null; })(),
      margin: getComputedStyle(document.body).marginRight,
      sheet: document.documentElement.classList.contains('coach-sheet'),
      overflow: document.documentElement.scrollWidth <= innerWidth,
      headerTop: Math.round(document.querySelector('body > header')?.getBoundingClientRect().top ?? 0)
    } : { missing: true };
  })()`);
  check(`at ${width}px the tutor fits the screen without pushing the page`, narrow.missing !== true && narrow.inside === true && narrow.margin === '0px' && narrow.overflow === true && narrow.headerTop === 0 && (narrow.sheet === true || narrow.overlap === 0), JSON.stringify(narrow));
  if (width === 800) check('with no free column the tutor becomes a bottom sheet', narrow.sheet === true, JSON.stringify(narrow));
}
await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await sleep(400);
await ev(`window.codefieldCoach?.close?.()`);
await sleep(500);
const afterClose = await ev(`(() => {
  const rect = s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  return {
    editor: rect('.code-editor'),
    statement: rect('.statement'),
    scroll: [Math.round(scrollX), Math.round(scrollY)],
    open: document.body.classList.contains('coach-open'),
    hidden: document.querySelector('.coach')?.getAttribute('aria-hidden')
  };
})()`);
check('closing the tutor leaves the page untouched', JSON.stringify(afterClose.editor) === JSON.stringify(pageBefore.editor) && JSON.stringify(afterClose.statement) === JSON.stringify(pageBefore.statement) && JSON.stringify(afterClose.scroll) === JSON.stringify(pageBefore.scroll) && afterClose.open === false && afterClose.hidden === 'true', JSON.stringify(afterClose));
// Leave the editor in the state the next section expects.
await ev(`(() => { window.codefieldEditors.activeEditor().replaceAll('console.log("kb run");'); return true; })()`);

// Version history: save, then restore after changing the code.
await ev(`(() => {
  const name = document.querySelector('#version-name');
  name.value = 'Audit snapshot';
  name.dispatchEvent(new Event('input', { bubbles: true }));
  document.querySelector('#version-save').click();
  return true;
})()`);
await sleep(400);
const saved = await ev(`({ options: [...document.querySelectorAll('#version-select option')].map(o => o.textContent), status: document.querySelector('#version-status')?.textContent })`);
check('version history saves a version', saved.options.some(o => /Audit snapshot/.test(o)), JSON.stringify(saved));

await ev(`(() => { const ed = window.codefieldEditors.activeEditor(); ed.replaceAll('// changed'); return true; })()`);
await ev(`(() => { const select = document.querySelector('#version-select'); const option = [...select.options].find(o => /Audit snapshot/.test(o.textContent)); select.value = option.value; select.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('#version-restore').click(); return true; })()`);
await sleep(500);
const restored = await ev(`({ code: window.codefieldEditors.activeEditor().getValue(), status: document.querySelector('#version-status')?.textContent })`);
check('version history restores a version', /kb run/.test(restored.code) && !/changed/.test(restored.code), JSON.stringify(restored));

// Practice lab: create a problem and check a run against it.
await ev(`(() => {
  const set = (id, value) => { const node = document.querySelector(id); node.value = value; node.dispatchEvent(new Event('input', { bubbles: true })); };
  document.querySelector('details summary') && [...document.querySelectorAll('details summary')].find(s => /Create a problem/.test(s.textContent))?.click();
  set('#problem-title', 'Audit problem');
  set('#problem-description', 'Print 42.');
  set('#problem-starter', 'console.log(42);');
  set('#problem-expected', '42');
  document.querySelector('#problem-save').click();
  return true;
})()`);
await sleep(500);
const problem = await ev(`({ options: [...document.querySelectorAll('#problem-select option')].map(o => o.textContent), status: document.querySelector('#problem-status')?.textContent })`);
check('practice lab saves a problem', problem.options.some(o => /Audit problem/.test(o)), JSON.stringify(problem));

await ev(`(() => {
  const select = document.querySelector('#problem-select');
  const option = [...select.options].find(o => /Audit problem/.test(o.textContent));
  select.value = option.value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  document.querySelector('#problem-load').click();
  return true;
})()`);
await sleep(600);
const loaded = await ev(`window.codefieldEditors.activeEditor().getValue()`);
check('problem form records its own language', problem.options.some(o => /Audit problem · javascript/.test(o)), JSON.stringify(problem.options));
check('practice lab loads its starter code', /console\.log\(42\)/.test(String(loaded)), String(loaded).slice(0, 200));
check('practice lab loads into the problem language', await ev(`document.querySelector('#language').value`) === 'javascript', await ev(`document.querySelector('#language').value`));

await ev(`(() => { const ed = window.codefieldEditors.activeEditor(); ed.replaceAll('console.log(42);'); return true; })()`);
await sleep(300);
await ev(`document.querySelector('#run').click()`);
await sleep(3000);
await ev(`document.querySelector('#problem-check').click()`);
await sleep(600);
const checked = await ev(`document.querySelector('#problem-status')?.textContent || ''`);
check('practice lab checks the last run', /pass|match|correct|✓/i.test(checked), checked);

// Find in the editor jumps to the match.
const found = await ev(`(() => {
  const ed = window.codefieldEditors.activeEditor();
  ed.replaceAll('alpha\\nbeta\\ngamma');
  ed.focus();
  const ok = ed.find('gamma');
  return { ok, selection: ed.getSelection() };
})()`);
check('editor find selects the match', found?.ok === true && found.selection === 'gamma', JSON.stringify(found));

// Voice workspace route still loads with the shared core.
await goto(`${base}/app/voice.html`);
check('voice workspace loads clean', consoleErrors().length === 0, consoleErrors().join('\n'));
const voiceCore = await ev(`({ core: typeof window.codefieldCore, spoken: typeof window.codefieldCore?.spoken })`);
check('voice workspace exposes the core surface', voiceCore.core === 'object', JSON.stringify(voiceCore));

// The problem itself is a working surface, not a hidden drawer.
await goto(`${base}/app/problems-v2.html?p=two-sum`);
await sleep(1000);
await ev(`(() => { const start = document.querySelector('#briefing-start'); if (start && document.querySelector('#briefing')?.hidden === false) start.click(); return true; })()`);
await sleep(900);
const startupHelp = await ev(`({ nudges: document.querySelectorAll('.brain-nudge').length, launch: Boolean(document.querySelector('#brain-launch')) })`);
check('opening a problem does not push help in front of the statement', startupHelp.nudges === 0, JSON.stringify(startupHelp));
const layout = await ev(`(() => {
  const box = s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; };
  return {
    stage: document.querySelector('#problem-grid')?.hidden ? 'briefing' : 'code',
    statement: box('.statement'),
    statementParent: document.querySelector('.statement')?.parentElement?.className,
    statementHidden: document.querySelector('.statement')?.hidden,
    editor: box('#practice-editor'),
    grid: box('#problem-grid'),
    viewport: [innerWidth, innerHeight],
    pvCells: document.querySelectorAll('.statement .pv-cell').length,
    pvExamples: document.querySelectorAll('.statement .pv-example').length,
    overflowX: document.documentElement.scrollWidth > innerWidth
  };
})()`);
check('practice code stage shows the problem statement', layout?.stage === 'code' && layout.statement?.h >= 240 && layout.statement?.w >= 240, JSON.stringify(layout));
check('practice statement lives in the workspace grid', /problem-grid/.test(String(layout?.statementParent)) && layout?.statementHidden === false, JSON.stringify(layout));
check('practice statement visualises its examples', layout?.pvCells >= 2 && layout?.pvExamples >= 1, JSON.stringify(layout));
check('practice editor keeps a working height', layout?.editor?.h >= 240, JSON.stringify(layout));
check('practice page has no horizontal overflow', layout?.overflowX === false, JSON.stringify(layout));

// The column toggle is the only control that owns the statement on desktop, so
// it has to work in both directions and remember the choice.
const readBrief = () => ev(`(() => { const t = document.querySelector('.sig-brief-toggle'); const s = document.querySelector('.statement'); return { present: !!t, collapsed: !!s && (s.classList.contains('is-collapsed') || s.getBoundingClientRect().width <= 60), stored: (() => { try { return localStorage.getItem('codefield.brief-collapsed'); } catch { return null; } })(), w: Math.round(s?.getBoundingClientRect().width || 0) }; })()`);
const briefOpen = await readBrief();
await ev(`document.querySelector('.sig-brief-toggle')?.click()`);
await sleep(400);
const briefClosed = await readBrief();
check('the Problem toggle collapses the statement', briefOpen?.present === true && briefOpen?.collapsed === false && briefClosed?.collapsed === true && briefClosed?.stored === '1', JSON.stringify({ briefOpen, briefClosed }));
await ev(`document.querySelector('.sig-brief-toggle')?.click()`);
await sleep(400);
const briefBack = await readBrief();
check('the Problem toggle restores the statement', briefBack?.collapsed === false && briefBack?.stored === '0' && briefBack?.w >= 300, JSON.stringify(briefBack));

// The floating coach must not resize the problem canvas.
if (await ev(`document.body.classList.contains('coach-open')`)) {
  await ev(`document.querySelector('#coach-toggle')?.click()`);
  await sleep(500);
}
const practiceBefore = await ev(`(() => {
  const box = s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
  return { editor: box('#practice-editor'), statement: box('.statement') };
})()`);
for (let i = 0; i < 3; i += 1) {
  const open = await ev(`document.body.classList.contains('coach-open')`);
  if (open) break;
  await ev(`(() => { document.querySelector('#coach-toggle')?.click(); return true; })()`);
  await sleep(1100);
}
const coach = await ev(`(() => {
  const box = s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; };
  return {
    open: document.body.classList.contains('coach-open'),
    editor: box('#practice-editor'),
    statement: box('.statement'),
    overflowX: document.documentElement.scrollWidth > innerWidth
  };
})()`);
check('coach opens on the problem page', coach?.open === true, JSON.stringify(coach));
check('coach leaves the editor usable', coach?.editor?.h >= 200 && coach?.editor?.w >= 300, JSON.stringify(coach));
check('coach keeps the statement visible', coach?.statement?.h >= 240, JSON.stringify(coach));
check('coach does not resize the problem canvas', coach?.editor?.w === practiceBefore.editor?.[0] && coach?.editor?.h === practiceBefore.editor?.[1] && coach?.statement?.w === practiceBefore.statement?.[0] && coach?.statement?.h === practiceBefore.statement?.[1], JSON.stringify({ before: practiceBefore, after: coach }));
const practiceCover = await ev(`(() => {
  const c = document.querySelector('.coach')?.getBoundingClientRect();
  const e = document.querySelector('#practice-editor')?.getBoundingClientRect();
  return c && e ? Math.max(0, Math.round(Math.min(c.right, e.right) - Math.max(c.left, e.left))) : null;
})()`);
check('the tutor leaves the practice editor uncovered', practiceCover === 0, String(practiceCover));
await page('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
await sleep(700);
const practiceNarrow = await ev(`(() => {
  const c = document.querySelector('.coach')?.getBoundingClientRect();
  const e = document.querySelector('#practice-editor')?.getBoundingClientRect();
  return c && e ? {
    overlap: Math.max(0, Math.round(Math.min(c.right, e.right) - Math.max(c.left, e.left))),
    inside: c.left >= 0 && c.right <= innerWidth && c.top >= 0,
    width: Math.round(c.width)
  } : null;
})()`);
check('at 1024 practice the tutor takes the reading side', practiceNarrow?.overlap === 0 && practiceNarrow?.inside === true, JSON.stringify(practiceNarrow));
await ev(`window.codefieldCoach?.setSide?.('right'); true`);
await sleep(700);
const practiceForced = await ev(`(() => {
  const c = document.querySelector('.coach')?.getBoundingClientRect();
  const e = document.querySelector('#practice-editor')?.getBoundingClientRect();
  return c && e ? Math.max(0, Math.round(Math.min(c.right, e.right) - Math.max(c.left, e.left))) : null;
})()`);
check('a chosen side that would cover the problem code is refitted', practiceForced === 0, String(practiceForced));
await ev(`window.codefieldCoach?.setSide?.('left'); true`);
await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await sleep(500);

// The panel takes 430px; the nav must scroll, not land on the header actions.
await page('Emulation.setDeviceMetricsOverride', { width: 1215, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(500);
const headerFit = await ev(`(() => {
  const actions = document.querySelector('body > header .attr-toggle') || document.querySelector('body > header .coach-toggle');
  const nav = document.querySelector('body > header .unified-nav');
  const links = [...document.querySelectorAll('body > header .unified-links a')].filter(a => a.getClientRects().length);
  const overlaps = [];
  const navRect = nav?.getBoundingClientRect();
  const q = actions?.getBoundingClientRect();
  if (q) {
    for (const a of links) {
      const r = a.getBoundingClientRect();
      // A link scrolled out of the nav's own strip is clipped, not overlapping.
      if (navRect && (r.left < navRect.left - 1 || r.right > navRect.right + 1)) continue;
      if (r.right > q.left + 1 && r.left < q.right - 1 && r.bottom > q.top + 1 && r.top < q.bottom - 1) overlaps.push(a.textContent.trim());
    }
  }
  return { links: links.length, overlaps, navRight: Math.round(navRect?.right || 0), actionsLeft: Math.round(q?.left || 0) };
})()`);
check('coach keeps header actions clear of the nav', Array.isArray(headerFit?.overlaps) && headerFit.overlaps.length === 0 && headerFit.navRight <= headerFit.actionsLeft + 1, JSON.stringify(headerFit));
await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await sleep(400);
check('coach adds no horizontal overflow', coach?.overflowX === false, JSON.stringify(coach));

// Width sweep: at every size the problem is visible, the editor is reachable,
// and nothing is clipped behind a frozen viewport.
await ev(`if (document.body.classList.contains('coach-open')) document.querySelector('#coach-toggle')?.click(); true`);
await sleep(500);
const probePractice = () => ev(`(() => {
  // Headless pages are hidden, so CSS transitions never advance. Finish them
  // before reading layout or the first frame's values are reported forever.
  for (const animation of document.getAnimations()) { try { animation.finish(); } catch { try { animation.cancel(); } catch {} } }
  const railEl = document.querySelector('.practice-result-rail');
  if (railEl) for (const animation of railEl.getAnimations()) { try { animation.finish(); } catch {} try { animation.cancel(); } catch {} }
  if (railEl) railEl.getBoundingClientRect();
  const visible = el => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const size = el => { if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
  const workbench = document.querySelector('.workbench');
  return {
    tab: document.body.dataset.practiceTab || '',
    tabsShown: visible(document.querySelector('.practice-mobile-tabs')),
    split: visible(document.querySelector('.statement')) && visible(workbench),
    // A locked body with taller content is the trap the reader hit: the page
    // cannot scroll, so everything below the window is gone.
    bodyClipped: getComputedStyle(document.body).overflowY === 'hidden' && document.body.scrollHeight > document.body.clientHeight + 4,
    statement: visible(document.querySelector('.statement')) ? size(document.querySelector('.statement')) : null,
    statementCollapsed: !!document.querySelector('.statement')?.classList.contains('is-collapsed'),
    editor: visible(workbench) ? size(document.querySelector('#practice-editor')) : null,
    rail: size(document.querySelector('.practice-result-rail')),
    railMax: document.querySelector('.practice-result-rail') ? getComputedStyle(document.querySelector('.practice-result-rail')).maxHeight : null,
    railOverflow: document.querySelector('.practice-result-rail') ? getComputedStyle(document.querySelector('.practice-result-rail')).overflowY : null,
    toggleHidden: !visible(document.querySelector('.sig-brief-toggle')),
    overflowX: document.documentElement.scrollWidth > innerWidth,
    pageScrolls: document.documentElement.scrollHeight > innerHeight - 4
  };
})()`);
const switchPracticeTab = async tab => {
  await ev(`(() => { const button = document.querySelector('.practice-mobile-tabs [data-practice-tab="${tab}"]'); if (button) button.click(); return true; })()`);
  await sleep(450);
};
for (const [width, height] of [[430, 932], [700, 800], [900, 800], [1000, 800], [1024, 768], [1280, 800]]) {
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await sleep(550);
  const initial = await probePractice();
  let study = initial;
  if (!initial.statement) { await switchPracticeTab('study'); study = await probePractice(); }
  check(`practice statement visible at ${width}px`, Array.isArray(study.statement) && study.statement[1] >= 220, JSON.stringify(study));
  check(`practice page is not clipped at ${width}px`, study.bodyClipped === false, JSON.stringify(study));
  check(`practice has no horizontal overflow at ${width}px`, study.overflowX === false, JSON.stringify(study));
  if (width < 761) check(`practice offers Study/Code at ${width}px`, study.tabsShown === true, JSON.stringify(study));
  else check(`practice holds a split at ${width}px`, study.split === true && study.tabsShown === false, JSON.stringify(study));
  await switchPracticeTab('code');
  const codeLayout = await probePractice();
  check(`practice editor reachable at ${width}px`, Array.isArray(codeLayout.editor) && codeLayout.editor[1] >= 240, JSON.stringify(codeLayout));
  // Desktop: the rail is a window inside the column, not a 900px stack.
  // Phone: the rail must not become a second scroller around the pane/scene
  // scrollers — the page owns the scroll there.
  check(`practice results stay one scroll container at ${width}px`,
    width < 761
      ? (!codeLayout.rail || (codeLayout.railOverflow !== 'auto' && codeLayout.railOverflow !== 'scroll'))
      : (!codeLayout.rail || codeLayout.rail[1] <= 520),
    JSON.stringify(codeLayout));
  check(`practice column toggle matches its band at ${width}px`, codeLayout.toggleHidden === (width < 761), JSON.stringify(codeLayout));
  await switchPracticeTab('study');
  const backToStudy = await probePractice();
  if (width < 1050) check(`practice returns to the statement at ${width}px`, Array.isArray(backToStudy.statement) && backToStudy.statement[1] >= 220, JSON.stringify(backToStudy));
  // The column toggle is the only visibility owner in the split band.
  if (width >= 761 && width < 1050) {
    await ev(`document.querySelector('.sig-brief-toggle')?.click()`);
    await sleep(400);
    const collapsed = await probePractice();
    await ev(`document.querySelector('.sig-brief-toggle')?.click()`);
    await sleep(400);
    const restored = await probePractice();
    check(`practice toggle works in the split at ${width}px`, collapsed.statementCollapsed === true && collapsed.statement?.[0] <= 60 && Array.isArray(restored.statement) && restored.statement[0] > 220 && Array.isArray(restored.editor) && restored.editor[0] > 300, JSON.stringify({ collapsed, restored }));
  }
}

// Practice result rail: the offer must not be born inside the results pane, and
// it must stay small enough that the failing row keeps its space.
await ev(`(() => { document.dispatchEvent(new CustomEvent('codefield:brain-state', { detail: { kind: 'error', code: 'synthetic-placement', title: 'Placement probe', host: document.querySelector('#results') || document.querySelector('.practice-result-pane') } })); return true; })()`);
await sleep(13000);
const practiceOffer = await ev(`(() => {
  const card = document.querySelector('.brain-nudge[data-brain-live]');
  if (!card) return { found: false };
  return {
    found: true,
    insideResult: Boolean(card.closest('.practice-result-pane, .output-panel, .checkpoint-result')),
    inRail: Boolean(card.closest('.practice-result-rail')),
    h: Math.round(card.getBoundingClientRect().height),
    w: Math.round(card.getBoundingClientRect().width),
    inViewport: (() => { const r = card.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5; })(),
    title: card.querySelector('strong')?.textContent || ''
  };
})()`);
check('practice help offer is a visible pill outside the result pane', practiceOffer.found === true && practiceOffer.insideResult === false && practiceOffer.inViewport === true && practiceOffer.h <= 160, JSON.stringify(practiceOffer));
await ev(`document.querySelector('.brain-nudge[data-brain-live] .brain-dismiss')?.click()`);
await sleep(200);

// The pill is fixed: it must stay on screen at tablet and phone widths too.
for (const [width, height] of [[1024, 768], [800, 900], [390, 844]]) {
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  await sleep(400);
  await ev(`document.dispatchEvent(new CustomEvent('codefield:brain-state', { detail: { kind: 'error', code: 'probe-${width}', title: 'Placement probe', host: document.querySelector('.practice-result-pane') || document.querySelector('#results') } }))`);
  await sleep(13000);
  const pill = await ev(`(() => {
    const card = document.querySelector('.brain-nudge[data-brain-live]');
    if (!card) return { found: false };
    const r = card.getBoundingClientRect();
    return {
      found: true,
      insideResult: Boolean(card.closest('.practice-result-pane, .output-panel, .checkpoint-result')),
      inViewport: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5,
      coversStatement: (() => { const s = document.querySelector('.statement')?.getBoundingClientRect(); return s ? !(r.right <= s.left || r.left >= s.right || r.bottom <= s.top || r.top >= s.bottom) : false; })(),
      h: Math.round(r.height), w: Math.round(r.width)
    };
  })()`);
  check(`practice help pill stays on screen at ${width}`, pill.found === true && pill.insideResult === false && pill.inViewport === true && pill.coversStatement === false && pill.h <= 160, JSON.stringify(pill));
  await ev(`document.querySelector('.brain-nudge[data-brain-live] .brain-dismiss')?.click()`);
  await sleep(200);
}
await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });

// Learn must never stack a 2400px lesson above a locked viewport again.
for (const [width, height] of [[900, 800], [430, 932]]) {
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await goto(`${base}/app/learn.html?lesson=arrays-loops&language=javascript`);
  await sleep(900);
  const readLearn = () => ev(`(() => {
    const box = s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.left), Math.round(r.top)]; };
    const vis = s => { const el = document.querySelector(s); if (!el) return false; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return c.display !== 'none' && r.width > 2 && r.height > 2; };
    return {
      lesson: box('.lesson-pane'), workbench: box('.learn-workbench'), editor: box('.learn-workbench .code-editor'),
      tabs: vis('.mobile-learn-tabs'), tab: document.body.dataset.learnTab,
      body: [document.body.scrollHeight, document.body.clientHeight, getComputedStyle(document.body).overflowY],
      page: [document.documentElement.scrollHeight, innerHeight]
    };
  })()`);
  if (width < 761) {
    await ev(`document.querySelector('button[data-learn-tab="code"]')?.click()`);
    await sleep(400);
  }
  const learn = await readLearn();
  check(`learn is not a clipped stack at ${width}px`, learn.body[0] <= learn.body[1] + 4 || !/hidden/.test(learn.body[2]), JSON.stringify(learn));
  check(`learn keeps its code surface reachable at ${width}px`, Array.isArray(learn.editor) && learn.editor[1] >= 200 && (width >= 821 ? Array.isArray(learn.workbench) && learn.workbench[2] > 200 : learn.tabs === true), JSON.stringify(learn));
}
// The tutor fits the lesson, not its example snippets.
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(500);
await ev(`window.codefieldCoach?.open?.()`);
await sleep(1300);
const learnFit = await ev(`(() => {
  const c = document.querySelector('.coach')?.getBoundingClientRect();
  const w = document.querySelector('.learn-workbench')?.getBoundingClientRect();
  const e = document.querySelector('.learn-workbench .code-editor')?.getBoundingClientRect();
  const over = (a, b) => a && b ? Math.max(0, Math.round(Math.min(a.right, b.right) - Math.max(a.left, b.left))) : null;
  return c ? { side: document.documentElement.className, coach: [Math.round(c.left), Math.round(c.width)], workbench: over(c, w), editor: over(c, e) } : null;
})()`);
check('on a lesson the tutor takes the reading half, not the workbench', learnFit?.workbench === 0 && learnFit?.editor === 0, JSON.stringify(learnFit));
await ev(`window.codefieldCoach?.setSide?.('right'); true`);
await sleep(700);
const learnChosen = await ev(`(() => {
  const c = document.querySelector('.coach')?.getBoundingClientRect();
  const e = document.querySelector('.learn-workbench .code-editor')?.getBoundingClientRect();
  return c && e ? Math.max(0, Math.round(Math.min(c.right, e.right) - Math.max(c.left, e.left))) : null;
})()`);
check('a chosen side that would cover the lesson code is refitted', learnChosen === 0, String(learnChosen));
await ev(`window.codefieldCoach?.setSide?.('left'); window.codefieldCoach?.close?.(); true`);
await sleep(400);
await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await sleep(400);
// A fresh load in the tab band must land on the statement, not behind it.
await page('Emulation.setDeviceMetricsOverride', { width: 1000, height: 800, deviceScaleFactor: 1, mobile: false });
await goto(`${base}/app/problems-v2.html?p=two-sum`);
await sleep(1100);
await ev(`(() => { const start = document.querySelector('#briefing-start'); if (start && document.querySelector('#briefing')?.hidden === false) start.click(); return true; })()`);
await sleep(700);
const freshNarrow = await probePractice();
check('a fresh 1000px load opens on the statement', freshNarrow?.tab === 'study' && Array.isArray(freshNarrow?.statement) && freshNarrow.statement[1] >= 220, JSON.stringify(freshNarrow));

await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await sleep(450);

// The visualiser must describe the problem that was published, never invent a
// target or read one array's indices against another array's values.
const openProblem = async slug => {
  await goto(`${base}/app/problems-v2.html?p=${slug}`);
  await sleep(1000);
  await ev(`(() => { const start = document.querySelector('#briefing-start'); if (start && document.querySelector('#briefing')?.hidden === false) start.click(); return true; })()`);
  await sleep(800);
};
await openProblem('koko-eating-bananas');
const koko = await ev(`({ pairHint: !!document.querySelector('.statement .pv-hint'), stepper: !!document.querySelector('.statement .pv-stepper') })`);
check('visualiser invents no pair target for Koko', koko?.pairHint === false, JSON.stringify(koko));

await openProblem('merge-sorted-array');
const merge = await ev(`(() => {
  const next = document.querySelector('.statement .pv-stepper button[aria-label="Next index"]');
  next?.click(); next?.click();
  const readout = document.querySelector('.statement .pv-readout')?.textContent || '';
  return { pairHint: !!document.querySelector('.statement .pv-hint'), readout };
})()`);
check('walkthrough reads only its own array', merge?.pairHint === false && !/undefined/.test(merge?.readout || '') && /^nums1\[\d\]/.test(merge?.readout || ''), JSON.stringify(merge));

await openProblem('running-sum-of-1d-array');
const running = await ev(`({ reveal: [...document.querySelectorAll('.statement .pv-example button')].some(b => /published answer/i.test(b.textContent)), cells: document.querySelectorAll('.statement .pv-cell').length })`);
check('a computed array is not mistaken for index pairs', running?.reveal === false, JSON.stringify(running));

// Its example does contain a pair that sums to the target, but the task is a
// range, so the pair checker must stay out of it.
await openProblem('minimum-size-subarray-sum');
const windowed = await ev(`({ pairHint: !!document.querySelector('.statement .pv-hint'), cells: document.querySelectorAll('.statement .pv-cell').length })`);
check('a window problem gets no pair checker', windowed?.pairHint === false && windowed?.cells > 0, JSON.stringify(windowed));

await openProblem('two-sum');
const pair = await ev(`({ hint: document.querySelector('.statement .pv-hint')?.textContent || '', reveal: [...document.querySelectorAll('.statement .pv-example button')].some(b => /published answer/i.test(b.textContent)) })`);
check('two-sum still offers the pair checker', /target/i.test(pair?.hint || '') && pair?.reveal === true, JSON.stringify(pair));

// Long inputs are cut for width, but the cut must be labelled and reversible.
const truncated = await ev(`(async () => {
  const { mountProblemVisual } = await import('/app/problem-visual.js');
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-9999px;top:0;width:640px';
  document.body.append(host);
  const nums = Array.from({ length: 40 }, (_, i) => i);
  const chars = 'a'.repeat(60);
  mountProblemVisual(host, { title: 'Synthetic shape', tags: [], examples: [{ input: 'nums = [' + nums.join(',') + '], s = "' + chars + '"', output: '0' }] }, { limit: 1 });
  const buttons = [...host.querySelectorAll('.pv-more')];
  const before = { cells: host.querySelectorAll('.pv-cell').length, labels: buttons.map(b => b.textContent) };
  buttons.forEach(button => button.click());
  const after = host.querySelectorAll('.pv-cell').length;
  const stringShown = host.querySelectorAll('.pv-param')[1]?.querySelector('.pv-raw')?.textContent || '';
  host.remove();
  return { before, after, buttons: buttons.length, stringShown: stringShown.length, wholeString: /^"?a{60}"?$/.test(stringShown) };
})()`);
check('long inputs label and expand their cut', truncated?.buttons === 1 && truncated?.before?.cells === 32 && truncated?.after === 40 && truncated?.wholeString === true, JSON.stringify(truncated));

const shot = await page('Page.captureScreenshot', { format: 'png' });
const shotPath = join(process.cwd(), 'core-workflow-voice.png');
await writeFile(shotPath, Buffer.from(shot.data, 'base64'));

const failed = results.filter(r => !r.ok);
console.log(JSON.stringify({ total: results.length, passed: results.length - failed.length, failed, results }, null, 1));
console.log(failed.length ? `\nFAIL ${failed.length}\n` : '\nALL CORE WORKFLOWS PASS\n');
ws.close(); child.kill(); await sleep(300); await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(failed.length ? 1 : 0);
