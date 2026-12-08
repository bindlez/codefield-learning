// Browser smoke check for the Codefield Brain.
//
// The unit tests cover the Brain's decisions. This drives a real browser
// against a running `node server.js` and checks the part only a browser can
// show: the bundled pages load, mount the coach exactly once, and expose the
// Brain's entry points. It uses the Chrome DevTools Protocol directly so no
// extra dependency is needed; Chrome or Edge is used when installed.
//
// Run after `node server.js` (or any other way of serving app/):
//   node tools/browser-smoke.js
//   CODECHROME_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" node tools/browser-smoke.js
//   CODEFIELD_URL=http://127.0.0.1:8765 node tools/browser-smoke.js

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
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

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const findBrowser = () => candidates.find(path => existsSync(path)) || null;

async function reachable() {
  try {
    const response = await fetch(base + '/app/index.html', { signal: AbortSignal.timeout(4000) });
    return response.ok;
  } catch {
    return false;
  }
}

// A tiny CDP client over the browser's HTTP/WebSocket debugging endpoint.
async function connect(port) {
  let version;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      break;
    } catch {
      await sleep(200);
    }
  }
  if (!version) throw Error(`The browser did not open a debugging port on ${port}.`);

  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(Error('Could not attach to the browser.')); });
  let id = 0;
  const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(Error(message.error.message));
    else resolve(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const messageId = ++id;
    pending.set(messageId, { resolve, reject });
    ws.send(JSON.stringify({ id: messageId, method, params, sessionId }));
  });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params = {}) => send(method, params, sessionId);
  const evaluate = async expression => {
    const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  };
  const waitFor = async (expression, timeout = 15000, describe = expression) => {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      if (await evaluate(expression)) return true;
      await sleep(100);
    }
    throw Error(`Timed out waiting for: ${describe}`);
  };
  return { page, evaluate, waitFor, close: () => ws.close() };
}

async function main() {
  if (!(await reachable())) {
    console.error(`Codefield is not answering at ${base}. Start it with: node server.js`);
    process.exit(2);
  }
  const browser = findBrowser();
  if (!browser) {
    console.error('No Chrome or Edge was found. Set CODECHROME_PATH to a Chromium-based browser executable.');
    process.exit(2);
  }

  const profile = await mkdtemp(join(tmpdir(), 'codefield-smoke-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const child = spawn(browser, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--mute-audio', `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`, 'about:blank'
  ], { stdio: 'ignore' });

  const results = [];
  const check = (name, value) => { results.push({ name, ok: Boolean(value) }); console.log(`${value ? '✔' : '✖'} ${name}`); };
  let client;
  try {
    client = await connect(port);
    for (const route of ['index', 'learn', 'problems-v2']) {
      await client.page('Page.navigate', { url: `${base}/app/${route}.html` });
      await client.waitFor('document.readyState === "complete"', 15000, `${route}.html to load`);
      await client.waitFor('!!window.codefieldCoach && !!window.codefieldBrain', 20000, `${route}.html to mount the Brain`);
      check(`${route}.html bundles and mounts the Brain`, await client.evaluate('typeof window.codefieldCoach.open === "function" && typeof window.codefieldBrain.review === "function"'));
      await sleep(1200); // let deferred coach mounts settle
      check(`${route}.html never mounts two coaches`, await client.evaluate('document.querySelectorAll("#coach").length <= 1'));
    }
    // The keyless coach is the primary fallback. Check that its lazy bundle
    // mounts, a question runs without a key, and the answer cites a real lesson.
    await client.page('Page.navigate', { url: `${base}/app/learn.html?lesson=hash-maps&language=javascript` });
    await client.waitFor('document.readyState === "complete"', 15000, 'offline coach page to load');
    await client.waitFor('!!window.codefieldCoach', 20000, 'offline coach facade');
    await client.evaluate('window.codefieldCoach.open()');
    await client.waitFor('document.querySelector("#coach")?.classList.contains("open")', 15000, 'coach to open');
    await client.evaluate(`(() => {
      const select = document.querySelector('#coach-provider');
      select.value = 'offline';
      select.dispatchEvent(new Event('change', {bubbles: true}));
      const input = document.querySelector('#coach-input');
      input.value = 'What is a sliding window?';
      document.querySelector('#coach-form').requestSubmit();
    })()`);
    await client.waitFor('document.querySelector("#coach-log")?.innerText.includes("What it is.")', 20000, 'offline concept answer');
    check('offline coach answers without a key and cites a lesson', await client.evaluate(`(() => {
      const log = document.querySelector('#coach-log');
      return Boolean(log?.innerText.includes('Sliding windows') && log.querySelector('a[href^="./learn.html?lesson=sliding-window"]'));
    })()`));
  } finally {
    try { client?.close(); } catch {}
    child.kill();
    await sleep(300);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }

  const failed = results.filter(result => !result.ok);
  if (failed.length) {
    console.error(`\n${failed.length} browser check(s) failed.`);
    process.exitCode = 1;
  } else console.log('\nAll browser checks passed.');
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 2;
});
