// Core audit: drives the Playground in a real browser and reports console
// errors, failed requests, broken internal links and run-pipeline behaviour.
// Usage: node tools/core-audit.js [baseUrl]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const browsers = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = browsers.find(p => existsSync(p));
if (!browser) { console.error('No browser found'); process.exit(2); }

const profile = await mkdtemp(join(tmpdir(), 'cf-audit-'));
const WIDTH = Number(process.env.AUDIT_WIDTH || 1440), HEIGHT = Number(process.env.AUDIT_HEIGHT || 900);
const port = 9400 + Math.floor(Math.random() * 300);
const child = spawn(browser, ['--headless=new','--disable-gpu','--no-first-run','--mute-audio',`--user-data-dir=${profile}`,`--remote-debugging-port=${port}`,'about:blank'], { stdio: 'ignore' });
let version; for (let i=0;i<60;i++){ try{ version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; }catch{ await sleep(200); } }
const ws = new WebSocket(version.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); } else if (m.method) events.push(m); };
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (m, p = {}) => send(m, p, sessionId);
await page('Page.enable'); await page('Runtime.enable'); await page('Network.enable'); await page('Log.enable');
await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
const ev = async expression => { const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description || r.exceptionDetails.text }; return r.result?.value; };
const report = [];
const log = (label, value) => { report.push([label, value]); };

const goto = async url => {
  events.length = 0;
  await page('Page.navigate', { url });
  for (let i=0;i<150;i++){ if (await ev('document.readyState === "complete"')) break; await sleep(100); }
  await sleep(1200);
};

await goto(`${base}/app/index.html`);
const consoleErrors = () => events.filter(e => (e.method === 'Runtime.exceptionThrown') || (e.method === 'Log.entryAdded' && ['error','warning'].includes(e.params?.entry?.level))).map(e => e.params?.exceptionDetails?.exception?.description || e.params?.entry?.text);
const failedRequests = () => events.filter(e => e.method === 'Network.loadingFailed' && !e.params?.canceled).map(e => e.params.errorText + ' ' + (e.params.requestId||''));
const badResponses = () => events.filter(e => e.method === 'Network.responseReceived' && e.params.response.status >= 400).map(e => `${e.params.response.status} ${e.params.response.url}`);
log('console errors on load', consoleErrors());
log('failed requests on load', failedRequests());
log('HTTP >=400 on load', badResponses());

// Every internal link/mode target must answer.
const links = await ev(`[...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => h && !/^(https?:|mailto:|#|codefield:)/.test(h))`);
const unique = [...new Set(links)];
const broken = [];
for (const href of unique) {
  const url = new URL(href, `${base}/app/index.html`).href;
  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) broken.push(`${res.status} ${href}`);
}
log('checkable links', unique.length);
log('broken links', broken);

// Run pipeline per language in the playground.
const runOnce = async (code, language) => {
  events.length = 0;
  await ev(`(() => { document.querySelector('#language').value = ${JSON.stringify(language)}; document.querySelector('#language').dispatchEvent(new Event('change')); return true; })()`);
  await sleep(400);
  await ev(`(() => { const ed = window.codefieldEditors?.activeEditor(); if (ed) ed.replaceAll(${JSON.stringify(code)}); return Boolean(ed); })()`);
  await sleep(300);
  await ev(`document.querySelector('#run').click()`);
  let out = '';
  for (let i=0;i<120;i++){ await sleep(250); out = await ev(`document.querySelector('#output').innerText`); if (/${'hello|42|no output'}/i.test(out) && !/running/i.test(await ev(`document.querySelector('#output-status')?.textContent||''`))) { if (!/RUNNING/i.test(await ev(`document.querySelector('#output-status')?.textContent||''`))) break; } }
  return { status: await ev(`document.querySelector('#output-status')?.textContent`), output: out.slice(-400), note: await ev(`document.querySelector('#execution-note')?.textContent`), errors: consoleErrors() };
};
for (const [language, code] of [['javascript','console.log("hello"); console.log(6*7);'], ['ruby','puts "hello"\nputs 6*7'], ['python','print("hello")\nprint(6*7)']]) {
  log(`run ${language}`, await runOnce(code, language));
}

// Screenshot the playground for a visual check.
const shot = await page('Page.captureScreenshot', { format: 'png' });
const { writeFile } = await import('node:fs/promises');
const shotPath = join(process.cwd(), 'core-audit-playground.png');
await writeFile(shotPath, Buffer.from(shot.data, 'base64'));
log('screenshot', shotPath);

console.log(JSON.stringify(report.map(([k,v]) => [k, v]), null, 1));
ws.close(); child.kill(); await sleep(300); await rm(profile, { recursive: true, force: true }).catch(()=>{});
