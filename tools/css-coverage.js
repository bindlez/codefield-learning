// Measure which bytes of each page stylesheet the browser actually uses.
// Usage: node tools/css-coverage.js --base http://127.0.0.1:8878 --pages /app/index.html,/app/learn.html...
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => {
  if (value.startsWith('--')) pairs.push([value.slice(2), all[index + 1]]);
  return pairs;
}, []));
const base = (args.base || 'http://127.0.0.1:8765').replace(/\/$/, '');
const pages = (args.pages || '/app/index.html,/app/learn.html?lesson=ltl-01-loop&language=javascript,/app/learning-lab.html,/app/problems-v2.html').split(',');
const out = args.out || '.cache/perf/css-coverage.json';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const browserPath = [
  process.env.CODECHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome'
].filter(Boolean).find(path => existsSync(path));

async function connect(port) {
  let version;
  for (let i = 0; i < 50; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await sleep(200); }
  }
  if (!version) throw Error('No browser debugging endpoint.');
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const sheets = [];
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.method === 'CSS.styleSheetAdded') {
      sheets.push(message.params.header);
      return;
    }
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(Error(message.error.message)); else resolve(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const messageId = ++id;
    pending.set(messageId, { resolve, reject });
    socket.send(JSON.stringify({ id: messageId, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params = {}) => send(method, params, sessionId);
  const evaluate = async expression => (await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
  return { page, evaluate, sheets, close: () => socket.close() };
}

async function run() {
  if (!browserPath) throw Error('No Chrome or Edge found.');
  const profile = await mkdtemp(join(tmpdir(), 'codefield-css-'));
  const port = 9800 + Math.floor(Math.random() * 150);
  const browser = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--window-size=390,844', '--force-device-scale-factor=1', `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`, 'about:blank'
  ], { stdio: 'ignore' });
  let client;
  try {
    client = await connect(port);
    await client.page('Page.enable');
    await client.page('Runtime.enable');
    await client.page('DOM.enable');
    await client.page('CSS.enable');
    const results = [];
    for (const pathname of pages) {
      // CSS.styleSheetAdded events are delivered to the session; a tiny polling
      // loop reads the browser's sheet map after navigation instead of relying
      // on event ordering.
      client.sheets.length = 0;
      await client.page('CSS.startRuleUsageTracking');
      await client.page('Page.navigate', { url: new URL(pathname, base).href });
      for (let i = 0; i < 80; i++) {
        const ready = await client.evaluate('document.readyState === "complete"');
        if (ready) break;
        await sleep(100);
      }
      await sleep(1200);
      const { ruleUsage } = await client.page('CSS.stopRuleUsageTracking');
      const sheetMap = new Map();
      for (const header of client.sheets) {
        if (!header.origin || header.disabled) continue;
        sheetMap.set(header.styleSheetId, { url: header.sourceURL, length: header.length || 0 });
      }
      const usage = new Map();
      for (const rule of ruleUsage) {
        const sheet = sheetMap.get(rule.styleSheetId);
        if (!sheet) continue;
        usage.set(rule.styleSheetId, (usage.get(rule.styleSheetId) || 0) + Math.max(0, rule.endOffset - rule.startOffset));
      }
      const rows = [...sheetMap.entries()].map(([id, sheet]) => {
        const used = usage.get(id) || 0;
        return { url: sheet.url, bytes: sheet.length, usedBytes: used, unusedBytes: Math.max(0, sheet.length - used), usedPct: sheet.length ? Math.round(used / sheet.length * 100) : 0 };
      }).sort((a, b) => b.bytes - a.bytes);
      results.push({ pathname, sheets: rows, totalBytes: rows.reduce((sum, row) => sum + row.bytes, 0), usedBytes: rows.reduce((sum, row) => sum + row.usedBytes, 0) });
    }
    const text = JSON.stringify({ base, at: new Date().toISOString(), results }, null, 2);
    await writeFile(out, text + '\n');
    console.log(`Wrote ${out}`);
    for (const result of results) console.log(result.pathname, `${result.usedBytes}/${result.totalBytes} bytes used`);
  } finally {
    client?.close();
    browser.kill();
    await sleep(250);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}

run().catch(error => { console.error(error); process.exit(1); });