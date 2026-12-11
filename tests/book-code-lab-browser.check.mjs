// The Book Code Lab is verified in a real browser: checkpoint grading,
// focus return, and the one-shot handoff into a separate Playground tab.
// The test is skipped when no local Chrome/Edge is available.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { access } from 'node:fs/promises';

const root = fileURLToPath(new URL('..', import.meta.url));
const candidates = [
  process.env.LAB_BROWSER_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

let browserPath = '';
for (const candidate of candidates) {
  try { await access(candidate); browserPath = candidate; break; } catch {}
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function waitForHttp(url, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await sleep(120);
  }
  throw new Error(`Server did not answer ${url}`);
}

function startBrowser(profile) {
  const child = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--remote-debugging-port=0', '--remote-allow-origins=*',
    '--window-size=1440,1000', `--user-data-dir=${profile}`, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ready = new Promise((resolve, reject) => {
    let buffered = '';
    let settled = false;
    const finish = (error, url) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearInterval(poll);
      if (error) reject(error); else resolve(url);
    };
    const timer = setTimeout(() => finish(new Error('Browser remote debugging did not start')), 15000);
    // Edge 158 exits the launcher process at once and prints the DevTools
    // line from a child process. The profile file is the reliable hand-off.
    const poll = setInterval(async () => {
      try {
        const [port, path] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n');
        if (port && path) finish(null, `ws://127.0.0.1:${port.trim()}${path.trim()}`);
      } catch {}
    }, 100);
    child.stderr.on('data', chunk => {
      buffered += String(chunk);
      const match = buffered.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) finish(null, match[1]);
    });
    child.once('error', error => finish(error));
  });
  return { child, ready };
}

class Cdp {
  constructor(url) {
    this.nextId = 0;
    this.pending = new Map();
    this.ws = new WebSocket(url);
    this.opened = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', event => {
      let message;
      try { message = JSON.parse(String(event.data)); } catch { return; }
      if (!message.id) { this.onEvent?.(message); return; }
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result);
    });
  }
  async send(method, params = {}, sessionId = undefined) {
    await this.opened;
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }
  close() { this.ws.close(); }
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
}

async function waitFor(cdp, expression, timeout = 20000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if (await evaluate(cdp, expression)) return; } catch {}
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${expression}`);
}

let server;
let browser;
let browserCdp;
let cdp;
let profile;
let origin;

before(async () => {
  if (!browserPath) return;
  const port = await freePort();
  origin = `http://127.0.0.1:${port}`;
  profile = await mkdtemp(join(tmpdir(), 'codefield-book-lab-'));
  server = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, CODEFIELD_PORT: String(port) },
    stdio: 'ignore'
  });
  await waitForHttp(`${origin}/app/book-studio.html`);
  const started = startBrowser(profile);
  browser = started.child;
  const browserWs = await started.ready;
  const debugUrl = new URL(browserWs);
  const debugOrigin = `${debugUrl.protocol === 'wss:' ? 'https:' : 'http:'}//${debugUrl.host}`;
  browserCdp = new Cdp(browserWs);
  const target = await fetch(`${debugOrigin}/json/new?${encodeURIComponent(`${origin}/app/book-studio.html`)}`, { method: 'PUT' }).then(response => response.json());
  cdp = new Cdp(target.webSocketDebuggerUrl);
  cdp.onEvent = message => {
    if (message.method === 'Page.javascriptDialogOpening') cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
  };
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Page.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});
  await waitFor(cdp, `document.readyState === 'complete' && location.origin === ${JSON.stringify(origin)} && location.pathname.endsWith('/app/book-studio.html')`);
});

after(async () => {
  // Windows can keep an Edge profile lock after the browser tree is killed.
  // Bound cleanup so this focused browser file cannot hold the test runner open.
  const watchdog = setTimeout(() => process.exit(process.exitCode || 1), 10000);
  cdp?.close();
  browserCdp?.close();
  if (browser && browser.exitCode === null) {
    if (process.platform === 'win32') {
      const killer = spawn('taskkill', ['/PID', String(browser.pid), '/T', '/F'], { stdio: 'ignore' });
      await Promise.race([once(killer, 'exit'), sleep(5000)]).catch(() => {});
    } else {
      browser.kill('SIGKILL');
      await Promise.race([once(browser, 'exit'), sleep(5000)]).catch(() => {});
    }
  }
  if (server && server.exitCode === null) {
    server.kill();
    await Promise.race([once(server, 'exit'), sleep(3000)]).catch(() => {});
  }
  if (profile) await Promise.race([rm(profile, { recursive: true, force: true }), sleep(3000)]).catch(() => {});
  clearTimeout(watchdog);
  process.exit(process.exitCode || 0);
});

const browserTest = (name, fn) => test(name, { skip: browserPath ? false : 'No local Chrome/Edge found.' }, fn);

browserTest('Book Code Lab grades printed output, returns focus, and hands off to a separate tab', async () => {
  const pack = {
    format: 'codefield-book', version: 1, id: 'handoff-test', title: 'Handoff Test', language: 'ruby',
    source: { format: 'manual', rights: 'private' },
    chapters: [{
      id: 'chapter-1', number: 1, title: 'One Run',
      sections: [
        { id: 'p1', type: 'prose', text: 'Read the page, then run the listing.' },
        { id: 'c1', type: 'code', caption: 'Listing 1.1', language: 'ruby', runnable: true, code: 'puts "hello"' },
        { id: 'e1', type: 'checkpoint', prompt: 'Print ok.', expected: 'ok', verification: 'manual', language: 'ruby', starter: '' },
        { id: 'e2', type: 'checkpoint', prompt: 'Raise after printing.', expected: 'ok', verification: 'manual', language: 'ruby', starter: '' }
      ]
    }]
  };
  await evaluate(cdp, `(async () => {
    const { saveBook } = await import('${origin}/app/book-store.js');
    await saveBook(${JSON.stringify(pack)});
    return true;
  })()`);
  await cdp.send('Page.navigate', { url: `${origin}/app/book-studio.html?book=handoff-test` });
  await waitFor(cdp, `document.readyState === 'complete' && !document.querySelector('#book-reader-view').hidden && !document.querySelector('#book-reader-code-lab').hidden`);
  await evaluate(cdp, `document.querySelector('#book-reader-code-lab').click()`);
  await waitFor(cdp, `!!document.querySelector('#book-code-lab-editor textarea')`);

  await evaluate(cdp, `document.querySelector('[data-lab-tab="guide"]').click()`);
  await waitFor(cdp, `document.querySelectorAll('#book-code-lab-guide .bcl-guide-section').length > 0`);
  await evaluate(cdp, `(() => {
    window.__guideChanges = 0;
    window.__guideObserver = new MutationObserver(() => { window.__guideChanges += 1; });
    window.__guideObserver.observe(document.querySelector('#book-code-lab-guide'), { childList: true, subtree: true });
    return true;
  })()`);
  await evaluate(cdp, `(() => {
    const input = document.querySelector('#book-code-lab-editor textarea');
    input.value += String.fromCharCode(10) + '# live guide check';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await waitFor(cdp, `window.__guideChanges > 0`, 8000);
  await evaluate(cdp, `window.__guideObserver.disconnect(); true`);

  await evaluate(cdp, `document.querySelector('#book-code-lab-tab-trace').focus()`);
  await evaluate(cdp, `document.querySelector('#book-code-lab-tab-trace').dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}))`);
  await waitFor(cdp, `document.querySelector('#book-code-lab-tab-explore').getAttribute('aria-selected') === 'true'`);

  await evaluate(cdp, `document.querySelector('[data-lab-section="e2"]').click()`);
  await waitFor(cdp, `document.querySelector('#book-code-lab-heading').textContent.includes('Raise')`);
  await evaluate(cdp, `(() => {
    const input = document.querySelector('#book-code-lab-editor textarea');
    input.value = 'puts "ok"' + String.fromCharCode(10) + 'raise "boom"';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await evaluate(cdp, `document.querySelector('#book-code-lab-run').click()`);
  await waitFor(cdp, `document.querySelector('#book-code-lab-output').textContent.includes('boom')`);
  assert.doesNotMatch(await evaluate(cdp, `document.querySelector('#book-code-lab-check').textContent`), /Checkpoint complete/);

  await evaluate(cdp, `document.querySelector('[data-lab-section="e1"]').click()`);
  await waitFor(cdp, `document.querySelector('#book-code-lab-heading').textContent.includes('Print ok')`);
  await evaluate(cdp, `(() => {
    const input = document.querySelector('#book-code-lab-editor textarea');
    input.value = 'puts "ok"';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await evaluate(cdp, `document.querySelector('#book-code-lab-run').click()`);
  await waitFor(cdp, `document.querySelector('#book-code-lab-check').textContent.includes('Output matches')`);
  await evaluate(cdp, `document.querySelector('#book-code-lab-save').click()`);
  await waitFor(cdp, `document.querySelector('#book-code-lab-save-state').textContent.includes('Saved')`);
  await evaluate(cdp, `document.querySelector('#book-code-lab-close').click()`);
  await waitFor(cdp, `document.querySelector('#book-code-lab').hidden`);
  assert.equal(await evaluate(cdp, `document.activeElement?.id`), 'book-reader-code-lab');

  await evaluate(cdp, `document.querySelector('#book-reader-code-lab').click()`);
  await waitFor(cdp, `!!document.querySelector('#book-code-lab-editor textarea')`);
  const box = await evaluate(cdp, `(() => { const b = document.querySelector('#book-code-lab-playground').getBoundingClientRect(); return {x: b.x + b.width / 2, y: b.y + b.height / 2}; })()`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });

  let popupTarget;
  const end = Date.now() + 12000;
  while (Date.now() < end && !popupTarget) {
    const targets = await browserCdp.send('Target.getTargets');
    popupTarget = targets.targetInfos.find(info => info.type === 'page' && /\/app\/index\.html/.test(info.url));
    if (!popupTarget) await sleep(100);
  }
  assert.ok(popupTarget, 'Open in Playground should create a separate page');
  const attached = await browserCdp.send('Target.attachToTarget', { targetId: popupTarget.targetId, flatten: true });
  const popupSession = attached.sessionId;
  const popupSend = (method, params = {}) => browserCdp.send(method, params, popupSession);
  await popupSend('Runtime.enable');
  const popupEval = async expression => {
    const result = await popupSend('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result?.value;
  };
  const popupWait = async (expression, timeout = 20000) => {
    const finish = Date.now() + timeout;
    while (Date.now() < finish) {
      try { if (await popupEval(expression)) return; } catch {}
      await sleep(100);
    }
    throw new Error(`Popup timed out waiting for ${expression}`);
  };
  await popupWait(`document.querySelector('#editor textarea')?.value.includes('puts "ok"')`);
  const handoff = await popupEval(`(() => {
    const banner = document.querySelector('.book-handoff-banner');
    return {
      text: banner?.textContent || '',
      display: banner ? getComputedStyle(banner).display : '',
      height: banner?.getBoundingClientRect().height || 0,
      back: banner?.querySelector('a')?.getAttribute('href') || '',
      url: location.href,
      keys: Object.keys(localStorage).filter(key => key.startsWith('codefield.book.handoff.')).length
    };
  })()`);
  assert.match(handoff.text, /Book Studio/);
  assert.notEqual(handoff.display, 'none');
  assert.ok(handoff.height > 0);
  assert.match(handoff.back, /book=handoff-test/);
  assert.match(handoff.back, /lab=e1/);
  assert.doesNotMatch(handoff.url, /from=book|bookHandoff/);
  assert.equal(handoff.keys, 0);
  await popupEval(`document.querySelector('.book-handoff-banner a').click()`);
  await popupWait(`!document.querySelector('#book-code-lab').hidden && document.querySelector('#book-code-lab').dataset.sectionId === 'e1'`);
  await browserCdp.send('Target.closeTarget', { targetId: popupTarget.targetId });
});