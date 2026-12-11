/**
 * Focused browser check for MOTION-01.
 * Usage: node tools/motion-mode-check.mjs http://127.0.0.1:8765
 *
 * It loads the real Playground, opens Motion mode through the supported
 * `?motion=1` entry, and checks that the guide shows exactly one current step
 * and one primary action at 1440 and 390. It also watches console errors and
 * failed same-origin requests.
 */
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
const viewports = [
  {label: '1440', width: 1440, height: 900},
  {label: '390', width: 390, height: 844}
];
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
const profile = await mkdtemp(join(tmpdir(), 'cf-motion-check-'));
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
const events = [];
const requestUrls = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(message.error.message));
    else item.resolve(message.result);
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
const waitFor = async (expression, timeout = 20000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return;
    await sleep(120);
  }
  throw Error(`Timed out waiting for ${expression}`);
};

await page('Page.enable');
await page('Runtime.enable');
await page('Network.enable');

const failures = [];
const check = (ok, label, detail = '') => {
  if (!ok) failures.push({label, detail});
  console.log(`${ok ? '✔' : '✖'} ${label}${detail ? ` · ${detail}` : ''}`);
};
const errorsSince = mark => [...new Set(events.slice(mark)
  .filter(event => event.method === 'Runtime.exceptionThrown' || (event.method === 'Log.entryAdded' && event.params?.entry?.level === 'error'))
  .map(event => event.params?.exceptionDetails?.exception?.description || event.params?.entry?.text)
  .filter(Boolean))];
const failedSince = mark => [...new Set(events.slice(mark)
  .filter(event => {
    if (event.method !== 'Network.loadingFailed' || event.params?.canceled) return false;
    const url = requestUrls.get(event.params.requestId) || '';
    return url.startsWith(base);
  })
  .map(event => event.params?.errorText || 'request failed'))];

for (const viewport of viewports) {
  const mark = events.length;
  await page('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: viewport.width <= 430
  });
  // A fresh state is required: Motion remembers the last stop in localStorage.
  const token = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await page('Page.navigate', {url: `${base}/app/index.html?motion-reset=${token}`});
  await waitFor(`document.readyState === 'complete'`, 25000);
  await evaluate(`localStorage.removeItem('codefield.motion.v1')`);
  await page('Page.navigate', {url: `${base}/app/index.html?motion=1&motion-check=${token}`});
  await waitFor(`document.readyState === 'complete' && !!document.querySelector('#motion-guide')`, 25000);
  await waitFor(`document.querySelectorAll('#motion-guide .motion-step').length === 1`, 12000);
  await sleep(250);

  const state = await evaluate(`(() => {
    const panel = document.querySelector('#motion-guide');
    const visible = element => {
      if (!element || !element.isConnected) return false;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 2 && rect.height > 2;
    };
    const steps = [...document.querySelectorAll('#motion-guide .motion-step')].filter(visible);
    const primaries = [...document.querySelectorAll('#motion-guide .motion-primary')].filter(visible);
    const stuck = [...document.querySelectorAll('#motion-guide .motion-stuck')].filter(visible);
    const launcher = document.querySelector('.motion-toggle');
    const moreLauncher = document.querySelector('.motion-more-toggle');
    const rect = panel.getBoundingClientRect();
    return {
      bodyActive: document.body.classList.contains('motion-mode-active'),
      panelVisible: visible(panel),
      panelLabel: panel.getAttribute('aria-label'),
      collapsed: panel.classList.contains('is-collapsed'),
      stepCount: steps.length,
      primaryCount: primaries.length,
      primaryText: primaries[0]?.textContent?.trim() || '',
      stepTitle: document.querySelector('#motion-step-title')?.textContent?.trim() || '',
      stepKind: document.querySelector('.motion-step-kind')?.textContent?.trim() || '',
      stuckCount: stuck.length,
      launcherPresent: !!launcher || !!moreLauncher,
      launcherVisible: visible(launcher) || visible(moreLauncher),
      launcherInMore: !!moreLauncher,
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    };
  })()`);

  check(state.bodyActive, `${viewport.label}px: Motion mode is active`, state.bodyActive ? '' : 'body lacks motion-mode-active');
  check(state.panelVisible, `${viewport.label}px: guide is visible`, JSON.stringify({w: state.width, h: state.height}));
  check(state.panelLabel === 'Motion mode guide', `${viewport.label}px: guide has a name`, state.panelLabel || 'missing');
  check(state.collapsed === false, `${viewport.label}px: guide is expanded`, state.collapsed ? 'collapsed' : '');
  check(state.stepCount === 1, `${viewport.label}px: exactly one current step`, `steps ${state.stepCount} · ${state.stepKind} ${state.stepTitle}`);
  check(state.primaryCount === 1, `${viewport.label}px: exactly one primary action`, `primaries ${state.primaryCount} · ${state.primaryText}`);
  check(state.primaryText.length > 0, `${viewport.label}px: primary action has a label`, state.primaryText);
  check(state.stuckCount === 1, `${viewport.label}px: one secondary “I’m stuck” action`, `stuck ${state.stuckCount}`);
  check(state.launcherPresent, `${viewport.label}px: Motion launcher exists`, state.launcherInMore ? 'in the More menu' : 'in the header');

  const errors = errorsSince(mark);
  const failed = failedSince(mark);
  check(errors.length === 0, `${viewport.label}px: no console errors`, errors.slice(0, 3).join(' | '));
  check(failed.length === 0, `${viewport.label}px: no failed same-origin requests`, failed.slice(0, 3).join(' | '));
}

socket.close();
child.kill();
await rm(profile, {recursive: true, force: true}).catch(() => {});
if (failures.length) {
  console.error(`\n${failures.length} Motion mode check(s) failed.`);
  process.exit(1);
}
console.log(`\nAll Motion mode checks passed at ${viewports.map(item => item.label).join(', ')} px.`);
