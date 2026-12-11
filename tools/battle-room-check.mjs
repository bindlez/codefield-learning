/**
 * Focused browser check for the multiplayer room panel.
 * Usage: node tools/battle-room-check.mjs http://127.0.0.1:8765
 * Requires the dev server and Microsoft Edge.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(path => existsSync(path));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-room-check-'));
const port = 9800 + Math.floor(Math.random() * 150);
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 80 && !version; i += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) { console.error('browser did not start'); process.exit(2); }
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(resolve => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
const errors = [];
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(`${item.method}: ${message.error.message}`));
    else item.resolve(message.result);
  } else if (message.method === 'Runtime.exceptionThrown') {
    errors.push(message.params?.exceptionDetails?.exception?.description || message.params?.exceptionDetails?.text || 'exception');
  } else if (message.method === 'Log.entryAdded' && message.params?.entry?.level === 'error') {
    errors.push(message.params.entry.text);
  }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const messageId = ++id;
  pending.set(messageId, { resolve, reject, method });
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
const waitFor = async (expression, timeout = 12000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await evaluate(expression)) return; } catch {}
    await sleep(120);
  }
  throw Error(`timed out: ${expression}`);
};
const click = async (x, y) => {
  await page('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
};
const rect = selector => evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; })()`);
const reach = async selector => {
  await evaluate(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:'nearest'})`);
  await sleep(100);
  return rect(selector);
};
const shot = async path => {
  const { data } = await page('Page.captureScreenshot', { format: 'png' });
  await writeFile(path, Buffer.from(data, 'base64'));
};

await page('Page.enable');
await page('Runtime.enable');
await page('Log.enable');
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await page('Page.navigate', { url: `${base}/app/problems-v2.html?p=two-sum` });
await waitFor(`document.readyState === 'complete' && !!document.querySelector('#battle')`);
try {
  await waitFor(`document.querySelector('.problem-head h1')?.textContent.includes('Two Sum')`, 30000);
} catch (error) {
  console.error('page state', await evaluate(`({ h1:document.querySelector('.problem-head h1')?.textContent, body:document.body.className, text:document.body.innerText.slice(0,400) })`));
  console.error('console errors', errors);
  throw error;
}
await sleep(600);

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });

const summary = await rect('#battle > summary');
await click(summary.x + summary.w / 2, summary.y + summary.h / 2);
await waitFor(`document.querySelector('#battle')?.open === true`);
await sleep(200);

const nameBox = await rect('#battle-name');
await click(nameBox.x + nameBox.w / 2, nameBox.y + nameBox.h / 2);
await page('Input.insertText', { text: 'Host' });
const createBox = await reach('[data-create]');
await click(createBox.x + createBox.w / 2, createBox.y + createBox.h / 2);
await waitFor(`location.search.includes('room=')`, 8000);
await waitFor(`document.querySelector('[data-match]') && !document.querySelector('[data-match]').hidden`, 12000);
await sleep(900);

const room = await evaluate(`new URLSearchParams(location.search).get('room')`);
const lobby = await evaluate(`(() => {
  const battle=document.querySelector('#battle');
  const shell=document.querySelector('.practice-shell');
  const start=document.querySelector('[data-start]');
  const code=document.querySelector('[data-room-code]');
  const standing=document.querySelectorAll('[data-standing] .battle-player');
  const status=document.querySelector('[role=status]');
  const b=battle.getBoundingClientRect();
  const s=shell.getBoundingClientRect();
  const r=start.getBoundingClientRect();
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {
    open:battle.open,
    match:!document.querySelector('[data-match]').hidden,
    code:code?.textContent.trim(),
    startHidden:start.hidden,
    startDisabled:start.disabled,
    startHit:hit?.closest('[data-start]')===start,
    battleBottom:Math.round(b.bottom),
    shellTop:Math.round(s.top),
    standing:standing.length,
    status:status?.textContent.trim(),
    summary:document.querySelector('[data-battle-summary]')?.textContent.trim()
  };
})()`);
check('room opens in the lobby', lobby.open && lobby.match, JSON.stringify(lobby));
check('room code is shown', lobby.code === room, JSON.stringify({ code: lobby.code, room }));
check('host sees a start button', lobby.startHidden === false, JSON.stringify(lobby));
check('start waits for a second player', lobby.startDisabled === true, JSON.stringify(lobby));
check('start button is not behind the workspace', lobby.startHit === true && lobby.battleBottom <= lobby.shellTop + 1, JSON.stringify(lobby));
check('lobby shows the host and a waiting hint', lobby.standing === 1 && /Start unlocks when 2 players join/.test(lobby.status), JSON.stringify(lobby));
check('summary shows the lobby state', lobby.summary === 'Lobby', JSON.stringify(lobby));
await shot('.cache/battle-room-lobby.png');

const copyBox = await reach('[data-copy]');
await click(copyBox.x + copyBox.w / 2, copyBox.y + copyBox.h / 2);
await sleep(350);
const copied = await evaluate(`({ status:document.querySelector('[role=status]')?.textContent, label:document.querySelector('[data-copy]')?.textContent })`);
check('copy invite reports the room code', copied.status.includes(room) && /copied|Room code/.test(copied.status), JSON.stringify(copied));

await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(800);
const phoneLobby = await evaluate(`(() => {
  const battle=document.querySelector('#battle');
  const shell=document.querySelector('.practice-shell');
  const start=document.querySelector('[data-start]');
  const b=battle.getBoundingClientRect();
  const s=shell.getBoundingClientRect();
  const r=start.getBoundingClientRect();
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {
    display:getComputedStyle(battle).display,
    startHidden:start.hidden,
    startDisabled:start.disabled,
    startHit:hit?.closest('[data-start]')===start,
    overflow:document.documentElement.scrollWidth - innerWidth,
    battleBottom:Math.round(b.bottom),
    shellTop:Math.round(s.top)
  };
})()`);
check('phone lobby keeps the start button visible', phoneLobby.display !== 'none' && phoneLobby.startHidden === false && phoneLobby.startHit === true && phoneLobby.overflow <= 1 && phoneLobby.battleBottom <= phoneLobby.shellTop + 1, JSON.stringify(phoneLobby));
await shot('.cache/battle-room-phone-lobby.png');
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(800);

const { targetId: guestTarget } = await send('Target.createTarget', { url: 'about:blank' });
const guestSession = (await send('Target.attachToTarget', { targetId: guestTarget, flatten: true })).sessionId;
const guestPage = (method, params = {}) => send(method, params, guestSession);
const guestEval = async expression => {
  const result = await guestPage('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
};
const guestWait = async (expression, timeout = 15000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await guestEval(expression)) return; } catch {}
    await sleep(120);
  }
  throw Error(`guest timed out: ${expression}`);
};
await guestPage('Page.enable');
await guestPage('Runtime.enable');
await guestPage('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await guestPage('Page.navigate', { url: `${base}/app/problems-v2.html?p=two-sum` });
await guestWait(`document.readyState === 'complete' && !!document.querySelector('#battle')`);
await guestWait(`document.querySelector('.problem-head h1')?.textContent.includes('Two Sum')`, 30000);
await sleep(500);
await guestEval(`document.querySelector('#battle').open = true`);
await sleep(200);
await guestEval(`document.querySelector('#battle-name').value = 'Guest UI'`);
await guestEval(`document.querySelector('#battle-code').value = ${JSON.stringify(room)}`);
await guestEval(`document.querySelector('[data-join]').click()`);
await guestWait(`location.search.includes('room=')`, 8000);
await guestWait(`document.querySelector('[data-match]') && !document.querySelector('[data-match]').hidden`, 12000);
await sleep(900);
const guestState = await guestEval(`(() => ({
  code:document.querySelector('[data-room-code]')?.textContent.trim(),
  startHidden:document.querySelector('[data-start]')?.hidden,
  standing:document.querySelectorAll('[data-standing] .battle-player').length,
  status:document.querySelector('[role=status]')?.textContent.trim(),
  summary:document.querySelector('[data-battle-summary]')?.textContent.trim()
}))()`);
check('guest joins from the room form', guestState.code === room && guestState.startHidden === true && guestState.standing === 2, JSON.stringify(guestState));
check('guest waits for the host', /Waiting for the host/.test(guestState.status), JSON.stringify(guestState));
await waitFor(`document.querySelector('[data-start]')?.disabled === false`, 6000);
await sleep(300);
const ready = await evaluate(`(() => {
  const start=document.querySelector('[data-start]');
  const status=document.querySelector('[role=status]');
  const standing=document.querySelectorAll('[data-standing] .battle-player');
  return { disabled:start.disabled, standing:standing.length, status:status?.textContent.trim() };
})()`);
check('start enables when two players are in', ready.disabled === false && ready.standing === 2, JSON.stringify(ready));
check('ready hint names the room code', /Ready/.test(ready.status), JSON.stringify(ready));

const startBox = await reach('[data-start]');
await click(startBox.x + startBox.w / 2, startBox.y + startBox.h / 2);
await waitFor(`document.querySelector('[data-start]')?.hidden === true`, 6000);
await sleep(900);
const live = await evaluate(`(() => {
  const battle=document.querySelector('#battle');
  const shell=document.querySelector('.practice-shell');
  const start=document.querySelector('[data-start]');
  const clock=document.querySelector('[data-room-clock]');
  const standing=document.querySelectorAll('[data-standing] .battle-player');
  const summary=document.querySelector('[data-battle-summary]');
  const b=battle.getBoundingClientRect();
  const s=shell.getBoundingClientRect();
  return {
    startHidden:start.hidden,
    clock:clock?.textContent.trim(),
    standing:standing.length,
    summary:summary?.textContent.trim(),
    summaryState:summary?.dataset.state,
    battleBottom:Math.round(b.bottom),
    shellTop:Math.round(s.top)
  };
})()`);
check('start begins the match', live.startHidden === true && /left/.test(live.clock), JSON.stringify(live));
check('live match shows both players', live.standing === 2, JSON.stringify(live));
check('summary shows the live state', live.summary === 'Live' && live.summaryState === 'live', JSON.stringify(live));
check('live room stays above the workspace', live.battleBottom <= live.shellTop + 1, JSON.stringify(live));
await shot('.cache/battle-room-live.png');

await guestWait(`document.querySelector('[data-room-clock]')?.textContent.includes('left')`, 6000);
const guestLive = await guestEval(`(() => ({
  clock:document.querySelector('[data-room-clock]')?.textContent.trim(),
  status:document.querySelector('[role=status]')?.textContent.trim(),
  summary:document.querySelector('[data-battle-summary]')?.textContent.trim(),
  startHidden:document.querySelector('[data-start]')?.hidden
}))()`);
check('guest sees the live match', /left/.test(guestLive.clock) && guestLive.summary === 'Live' && /Your keyboard|Watching/.test(guestLive.status) && guestLive.startHidden === true, JSON.stringify(guestLive));

await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(900);
const phone = await evaluate(`(() => {
  const battle=document.querySelector('#battle');
  const shell=document.querySelector('.practice-shell');
  const code=document.querySelector('[data-room-code]');
  const leave=document.querySelector('[data-leave]');
  const b=battle.getBoundingClientRect();
  const s=shell.getBoundingClientRect();
  return {
    display:getComputedStyle(battle).display,
    code:code?.textContent.trim(),
    codeVisible:Boolean(code && code.getBoundingClientRect().width > 0),
    leaveVisible:Boolean(leave && leave.getBoundingClientRect().width > 0),
    overflow:document.documentElement.scrollWidth - innerWidth,
    battleBottom:Math.round(b.bottom),
    shellTop:Math.round(s.top)
  };
})()`);
check('phone keeps the room panel visible', phone.display !== 'none' && phone.codeVisible && phone.leaveVisible, JSON.stringify(phone));
check('phone has no sideways overflow', phone.overflow <= 1, JSON.stringify(phone));
check('phone room stays above the workspace', phone.battleBottom <= phone.shellTop + 1, JSON.stringify(phone));
await shot('.cache/battle-room-phone.png');

await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(700);
const leaveBox = await reach('[data-leave]');
await click(leaveBox.x + leaveBox.w / 2, leaveBox.y + leaveBox.h / 2);
await waitFor(`!location.search.includes('room=')`, 6000);
await sleep(900);
const exited = await evaluate(`({ url:location.search, summary:document.querySelector('[data-battle-summary]')?.textContent, controls:!document.querySelector('[data-controls]')?.hidden })`);
check('exit room returns to the lobby form', !exited.url.includes('room=') && exited.summary === 'Create or join' && exited.controls === true, JSON.stringify(exited));

check('no console exceptions', errors.length === 0, errors.join(' | '));

console.log(JSON.stringify({ checks: results, passed: results.filter(item => item.ok).length, total: results.length }, null, 2));
await page('Page.close');
ws.close();
child.kill();
await sleep(500);
try { await rm(profile, { recursive: true, force: true }); } catch {}
process.exit(results.every(item => item.ok) ? 0 : 1);
