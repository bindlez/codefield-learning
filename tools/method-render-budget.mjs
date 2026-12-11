/**
 * Synthetic 100-row method-list render budget.
 * Usage: node tools/method-render-budget.mjs
 * Requires Microsoft Edge or Google Chrome. No dev server is needed.
 *
 * This measures one synchronous 100-row insert plus one animation frame for
 * layout. It is a row-cost budget, not a full app trace.
 */
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const P95_BUDGET_MS = 50;
const MAX_BUDGET_MS = 80;
const RUNS = 12;
const ROWS = 100;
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

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-method-budget-'));
const port = 9700 + Math.floor(Math.random() * 90);
const child = spawn(browserPath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--mute-audio', '--hide-scrollbars',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'
], {stdio: 'ignore'});

let version;
for (let attempt = 0; attempt < 80 && !version; attempt += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) {
  child.kill();
  await rm(profile, {recursive: true, force: true}).catch(() => {});
  console.error('Browser did not start.');
  process.exit(2);
}

const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let id = 0;
const pending = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(message.error.message));
    else item.resolve(message.result);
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
await page('Runtime.enable');

const result = await page('Runtime.evaluate', {
  awaitPromise: true,
  returnByValue: true,
  expression: `(async () => {
    const rows = ${ROWS};
    const runs = ${RUNS};
    const style = document.createElement('style');
    style.textContent = 'body{margin:0;background:#171025;color:#e4d7ff;font:12px system-ui} #host{width:300px;padding:6px} .row{box-sizing:border-box;width:100%;margin:2px 0;padding:8px 9px;border:1px solid transparent;border-left:3px solid transparent;border-radius:6px;background:#201536;color:#e4d7ff;font:600 11.5px/1.35 ui-monospace,monospace;text-align:left} .row small{display:block;margin-top:4px;color:#b7aacb;font:10.5px/1.4 system-ui}';
    document.head.append(style);
    const host = document.createElement('div');
    host.id = 'host';
    document.body.append(host);
    const names = Array.from({length: rows}, (_, i) => 'String#method_' + String(i + 1).padStart(3, '0'));
    const build = () => {
      const fragment = document.createDocumentFragment();
      for (const [i, name] of names.entries()) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'row';
        button.textContent = name;
        const detail = document.createElement('small');
        detail.textContent = 'Returns the transformed value for row ' + (i + 1) + '.';
        button.append(detail);
        fragment.append(button);
      }
      return fragment;
    };
    const samples = [];
    for (let run = 0; run < runs; run += 1) {
      host.replaceChildren();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const start = performance.now();
      host.append(build());
      await new Promise(resolve => requestAnimationFrame(resolve));
      samples.push(performance.now() - start);
    }
    const sorted = [...samples].sort((a, b) => a - b);
    const at = p => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))];
    return {
      rows,
      runs,
      samples: samples.map(value => Math.round(value * 100) / 100),
      p50: Math.round(at(0.5) * 100) / 100,
      p95: Math.round(at(0.95) * 100) / 100,
      max: Math.round(sorted.at(-1) * 100) / 100
    };
  })()`
});

socket.close();
child.kill();
await rm(profile, {recursive: true, force: true}).catch(() => {});
if (result.exceptionDetails) {
  console.error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  process.exit(2);
}
const data = result.result.value;
console.log(`Method list render: ${data.rows} rows · p50 ${data.p50} ms · p95 ${data.p95} ms · max ${data.max} ms`);
console.log(`Budget: p95 < ${P95_BUDGET_MS} ms and max < ${MAX_BUDGET_MS} ms`);
if (data.p95 >= P95_BUDGET_MS || data.max >= MAX_BUDGET_MS) {
  console.error('Method render budget failed.');
  process.exit(1);
}
console.log('Method render budget passed.');
