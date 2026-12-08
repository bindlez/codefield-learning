// Native-wheel and touch scroll audit. Catches pages that scroll down but
// cannot return, and content that is clipped behind a hidden overflow ancestor.
//
// Usage:
//   node tools/scroll-audit.js --base http://127.0.0.1:8878 --width 390 --height 844
//   node tools/scroll-audit.js --base http://127.0.0.1:8878 --width 1281 --height 720
//
// A non-zero exit status means at least one page was blocked, visibly clipped,
// or had a scroll gesture that could not reverse. Pass --strict false to only
// write the report.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => {
  if (value.startsWith('--')) pairs.push([value.slice(2), all[index + 1]]);
  return pairs;
}, []));
const base = (args.base || 'http://127.0.0.1:8878').replace(/\/$/, '');
const width = Number(args.width || 390);
const height = Number(args.height || 844);
const pages = (args.pages || '/app/index.html,/app/learn.html?lesson=ltl-01-loop&language=javascript,/app/learning-lab.html,/app/problems-v2.html,/app/learning-paths.html,/app/projects.html,/app/language-reference.html')
  .split(',').map(page => page.trim()).filter(Boolean)
  .map(page => page.replace(/^https?:\/\/[^/]+/, '').replace(/^\/+/, ''));
const out = args.out || '.cache/perf/scroll-audit.json';
const strict = args.strict !== 'false';
const mobile = width <= 900;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const browserPath = [
  process.env.CODECHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome'
].filter(Boolean).find(path => existsSync(path));

const SCROLLABLE = `[...document.querySelectorAll('*')].filter(element => {
  const style = getComputedStyle(element);
  return !['BODY', 'HTML'].includes(element.tagName) && !element.closest('details:not([open])') &&
    /(auto|scroll|overlay)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 2;
})`;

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
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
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
  return { page, evaluate, close: () => socket.close() };
}

async function wheel(client, x, y, deltaY) {
  await client.page('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY, modifiers: 0, pointerType: 'mouse' });
  await sleep(180);
}

async function swipe(client, x, startY, endY) {
  await client.page('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: startY }] });
  for (let step = 1; step <= 10; step++) {
    await client.page('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: startY + (endY - startY) * step / 10 }] });
    await sleep(16);
  }
  await client.page('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(700);
}

async function run() {
  if (!browserPath) throw Error('No Chrome or Edge found.');
  const profile = await mkdtemp(join(tmpdir(), 'codefield-scroll-'));
  const port = 9950 + Math.floor(Math.random() * 80);
  const browser = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    `--window-size=${width},${height}`, '--force-device-scale-factor=1', `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`, 'about:blank'
  ], { stdio: 'ignore' });
  let client;
  try {
    client = await connect(port);
    await client.page('Page.enable');
    await client.page('Runtime.enable');
    await client.page('Emulation.setDeviceMetricsOverride', {
      width, height, screenWidth: width, screenHeight: height,
      deviceScaleFactor: mobile ? 2 : 1, mobile
    });
    await client.page('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
    const results = [];
    for (const pathname of pages) {
      await client.page('Page.navigate', { url: new URL(pathname, base).href });
      for (let i = 0; i < 100; i++) {
        if (await client.evaluate('document.readyState === "complete"')) break;
        await sleep(100);
      }
      await sleep(1100);
      // Headless tabs can leave the tiny global transitions at time 0; settle
      // them before measuring rects and hit targets.
      await client.evaluate('document.getAnimations?.().forEach(animation => animation.finish())');
      await sleep(60);
      const state = await client.evaluate(`(() => {
        const describe = element => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName, id: element.id || '',
            className: typeof element.className === 'string' ? element.className.slice(0, 80) : '',
            overflowY: style.overflowY, position: style.position, scrollBehavior: style.scrollBehavior,
            scrollTop: element.scrollTop, scrollHeight: element.scrollHeight, clientHeight: element.clientHeight,
            rect: { top: Math.round(rect.top), left: Math.round(rect.left), width: Math.round(rect.width), height: Math.round(rect.height) },
            accessible: rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden'
          };
        };
        const containers = (${SCROLLABLE}).slice(0, 12).map((element, index) => {
          element.setAttribute('data-scroll-audit-id', String(index));
          return describe(element);
        });
        const clipped = [...document.querySelectorAll('main *, .shell *')].filter(element => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return /(hidden|clip)/.test(style.overflowY) && rect.width > 180 && rect.height > 80 &&
            element.scrollHeight > element.clientHeight + 80 && style.display !== 'none' && style.visibility !== 'hidden' &&
            Number(style.opacity) > 0.05 && style.pointerEvents !== 'none' && rect.bottom > 0 && rect.top < innerHeight;
        }).slice(0, 8).map(element => ({ ...describe(element), overhang: element.scrollHeight - element.clientHeight }));
        const obstructed = [...document.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="tab"]')].filter(element => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return !element.disabled && !element.closest('[hidden], details:not([open]), [inert], [aria-hidden="true"]') &&
            style.display !== 'none' && style.visibility !== 'hidden' && style.pointerEvents !== 'none' &&
            Number(style.opacity) > 0.05 && rect.width >= 18 && rect.height >= 18 &&
            rect.left + rect.width / 2 > 0 && rect.left + rect.width / 2 < innerWidth &&
            rect.top + rect.height / 2 > 0 && rect.top + rect.height / 2 < innerHeight;
        }).slice(0, 120).map(element => {
          const rect = element.getBoundingClientRect();
          const x = Math.round(rect.left + rect.width / 2);
          const y = Math.round(rect.top + rect.height / 2);
          for (let ancestor = element.parentElement; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
            const style = getComputedStyle(ancestor);
            if (!/(hidden|clip|auto|scroll)/.test(style.overflowX + ' ' + style.overflowY)) continue;
            const box = ancestor.getBoundingClientRect();
            if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
          }
          const hit = document.elementFromPoint(x, y);
          if (!hit || hit === element || element.contains(hit) || hit.contains(element)) return null;
          return {
            tag: element.tagName, id: element.id || '',
            className: typeof element.className === 'string' ? element.className.slice(0, 60) : '',
            label: (element.getAttribute('aria-label') || element.title || element.textContent || '').trim().slice(0, 40),
            covering: hit.tagName + (hit.id ? '#' + hit.id : '') + (typeof hit.className === 'string' && hit.className ? '.' + hit.className.split(' ')[0] : ''),
            critical: element.matches('[role="tab"], .mobile-learn-tabs button, .mobile-practice-tabs button') ||
              Boolean(element.closest('[role="tablist"], .mobile-learn-tabs, .mobile-practice-tabs')),
            rect: { x, y, width: Math.round(rect.width), height: Math.round(rect.height) }
          };
        }).filter(Boolean).slice(0, 10);
        return {
          viewport: { width: innerWidth, height: innerHeight },
          document: describe(document.documentElement),
          body: describe(document.body),
          documentBlocked: /(hidden|clip)/.test(getComputedStyle(document.body).overflowY) && document.documentElement.scrollHeight > innerHeight + 2,
          containers, clipped, obstructed
        };
      })()`);
      const tests = [];
      const point = await client.evaluate(`(() => {
        const candidates = [
          { x: Math.round(innerWidth / 2), y: Math.round(innerHeight / 2) },
          { x: 6, y: Math.round(innerHeight * .72) },
          { x: innerWidth - 6, y: Math.round(innerHeight * .72) },
          { x: Math.round(innerWidth / 2), y: Math.round(innerHeight * .28) }
        ];
        const consumesWheel = element => element?.closest?.('select, option, input, textarea, summary, .code-editor, [contenteditable="true"], details:not([open])');
        return candidates.find(candidate => {
          const element = document.elementFromPoint(candidate.x, candidate.y);
          return element && !consumesWheel(element) && getComputedStyle(element).visibility !== 'hidden';
        }) || candidates[0];
      })()`);
      const atPoint = await client.evaluate(`(() => { const e = document.elementFromPoint(${point.x}, ${point.y}); const chain = []; for (let n = e; n && chain.length < 8; n = n.parentElement) chain.push(n.tagName + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.split(' ').slice(0, 2).join('.') : '')); return chain; })()`);
      await client.evaluate('scrollTo(0, 0)');
      await wheel(client, point.x, point.y, 650);
      const globalDown = await client.evaluate('scrollY');
      await wheel(client, point.x, point.y, -650);
      const globalUp = await client.evaluate('scrollY');
      const windowMoved = globalDown > 1;
      tests.push({ target: 'window', atPoint, down: globalDown, up: globalUp, moved: windowMoved, returned: !windowMoved || globalUp < globalDown });
      const documentMax = await client.evaluate('Math.max(0, document.documentElement.scrollHeight - innerHeight)');
      if (documentMax > 1) {
        await client.evaluate(`scrollTo(0, ${documentMax})`);
        const boundaryPoint = await client.evaluate(`(() => {
          const scrollable = element => {
            const style = getComputedStyle(element);
            return !['BODY', 'HTML'].includes(element.tagName) && /(auto|scroll|overlay)/.test(style.overflowY) &&
              element.scrollHeight > element.clientHeight + 2;
          };
          const candidates = [
            { x: Math.round(innerWidth / 2), y: Math.round(innerHeight * .4) },
            { x: Math.round(innerWidth * .2), y: Math.round(innerHeight * .5) },
            { x: Math.round(innerWidth * .8), y: Math.round(innerHeight * .5) },
            { x: Math.round(innerWidth / 2), y: Math.round(innerHeight * .65) }
          ];
          for (const candidate of candidates) {
            const element = document.elementFromPoint(candidate.x, candidate.y);
            if (!element) continue;
            let blocked = false;
            if (element.closest('select, option, input, textarea, .code-editor, [contenteditable="true"], details:not([open])')) continue;
            for (let node = element; node; node = node.parentElement) {
              if (scrollable(node) || ['fixed', 'sticky'].includes(getComputedStyle(node).position)) { blocked = true; break; }
            }
            if (!blocked) return candidate;
          }
          return null;
        })()`);
        const boundaryAt = boundaryPoint ? await client.evaluate(`(() => { const e = document.elementFromPoint(${boundaryPoint.x}, ${boundaryPoint.y}); const chain = []; for (let n = e; n && chain.length < 8; n = n.parentElement) chain.push(n.tagName + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.split(' ').slice(0, 2).join('.') : '')); return chain; })()`) : [];
        const bottom = await client.evaluate('scrollY');
        if (boundaryPoint) await wheel(client, boundaryPoint.x, boundaryPoint.y, -650);
        let bottomUp = await client.evaluate('scrollY');
        if (boundaryPoint && bottomUp >= bottom - 1) {
          await wheel(client, boundaryPoint.x, boundaryPoint.y, -650);
          bottomUp = await client.evaluate('scrollY');
        }
        await client.evaluate('scrollTo(0, 0)');
        tests.push({
          target: 'window@bottom', down: bottom, up: bottomUp,
          moved: bottom > 1 && Boolean(boundaryPoint), returned: bottom <= 1 || !boundaryPoint || bottomUp < bottom,
          skipped: !boundaryPoint, point: boundaryPoint, atPoint: boundaryAt
        });
      }

      if (mobile) {
        await client.evaluate('scrollTo(0, 0)');
        const touchTarget = await client.evaluate(`(() => {
          let element = document.elementFromPoint(${point.x}, ${point.y});
          for (; element && element !== document.body; element = element.parentElement) {
            const style = getComputedStyle(element);
            if (/(auto|scroll|overlay)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 2) {
              element.setAttribute('data-scroll-audit-target', '');
              return element.tagName + (element.id ? '#' + element.id : '') + (typeof element.className === 'string' && element.className ? '.' + element.className.split(' ')[0] : '');
            }
          }
          return null;
        })()`);
        const touchStartY = point.y;
        // Keep both ends of the swipe inside short nested panels so the reverse
        // gesture tests the same scroller instead of starting outside it.
        const touchEndY = Math.max(40, touchStartY - Math.min(120, Math.round(height * .2)));
        await swipe(client, point.x, touchStartY, touchEndY);
        const touchDown = await client.evaluate('scrollY');
        const touchContainerDown = touchTarget ? await client.evaluate('document.querySelector("[data-scroll-audit-target]")?.scrollTop ?? 0') : 0;
        await swipe(client, point.x, touchEndY, touchStartY);
        const touchUp = await client.evaluate('scrollY');
        const touchContainerUp = touchTarget ? await client.evaluate('document.querySelector("[data-scroll-audit-target]")?.scrollTop ?? 0') : 0;
        await client.evaluate('document.querySelector("[data-scroll-audit-target]")?.removeAttribute("data-scroll-audit-target")');
        const touchMoved = touchDown > 1 || touchContainerDown > 1;
        const touchReturned = !touchMoved || (touchContainerDown > 1 ? touchContainerUp < touchContainerDown : touchUp < touchDown);
        tests.push({
          target: 'touch' + (touchTarget ? '@' + touchTarget : ''), down: touchDown, up: touchUp,
          containerDown: touchContainerDown, containerUp: touchContainerUp, moved: touchMoved, returned: touchReturned
        });
      }

      for (const [index, container] of state.containers.entries()) {
        if (!container.accessible) continue;
        const box = await client.evaluate(`(() => {
          const el = document.querySelector('[data-scroll-audit-id="${index}"]');
          if (!el) return null;
          el.scrollIntoView({ block: 'center', inline: 'center' });
          const s = getComputedStyle(el);
          if (s.pointerEvents === 'none' || Number(s.opacity) < 0.05) return null;
          const r = el.getBoundingClientRect();
          const top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom), left = Math.max(0, r.left), right = Math.min(innerWidth, r.right);
          if (bottom - top <= 8 || right - left <= 8) return null;
          const x = Math.round((left + right) / 2), y = Math.round((top + bottom) / 2);
          const hit = document.elementFromPoint(x, y);
          if (!hit || !(hit === el || el.contains(hit)) || hit.closest('select, option, input, textarea')) return null;
          return { x, y };
        })()`);
        if (!box) continue;
        const { x, y } = box;
        await sleep(120);
        await client.evaluate(`(() => { const el = document.querySelector('[data-scroll-audit-id="${index}"]'); if (el) el.scrollTop = 0; })()`);
        await wheel(client, x, y, 650);
        const down = await client.evaluate(`document.querySelector('[data-scroll-audit-id="${index}"]')?.scrollTop ?? -1`);
        await wheel(client, x, y, -650);
        const up = await client.evaluate(`document.querySelector('[data-scroll-audit-id="${index}"]')?.scrollTop ?? -1`);
        const moved = down > 1;
        tests.push({
          target: `${container.tag}${container.id ? '#' + container.id : ''}${container.className ? '.' + container.className.split(' ')[0] : ''}`,
          down, up, moved, returned: !moved || up < down, box: { x, y }
        });
        await client.evaluate(`(() => { const el = document.querySelector('[data-scroll-audit-id="${index}"]'); if (el) el.scrollTop = el.scrollHeight; })()`);
        await sleep(120);
        const bottomSafe = await client.evaluate(`(() => {
          const el = document.querySelector('[data-scroll-audit-id="${index}"]');
          const hit = document.elementFromPoint(${x}, ${y});
          return Boolean(el && hit && (hit === el || el.contains(hit)) && !hit.closest('select, option, input, textarea'));
        })()`);
        if (!bottomSafe) {
          await client.evaluate(`(() => { const el = document.querySelector('[data-scroll-audit-id="${index}"]'); if (el) el.scrollTop = 0; })()`);
          continue;
        }
        const bottom = await client.evaluate(`document.querySelector('[data-scroll-audit-id="${index}"]')?.scrollTop ?? -1`);
        const windowBottom = await client.evaluate('scrollY');
        await wheel(client, x, y, -650);
        const bottomUp = await client.evaluate(`document.querySelector('[data-scroll-audit-id="${index}"]')?.scrollTop ?? -1`);
        const windowBottomUp = await client.evaluate('scrollY');
        tests.push({
          target: `${container.tag}${container.id ? '#' + container.id : ''}${container.className ? '.' + container.className.split(' ')[0] : ''}@bottom`,
          down: bottom, up: bottomUp, moved: bottom > 1,
          returned: bottom <= 1 || bottomUp < bottom || windowBottomUp < windowBottom, box: { x, y }
        });
        await client.evaluate(`(() => { const el = document.querySelector('[data-scroll-audit-id="${index}"]'); if (el) el.scrollTop = 0; })()`);
      }
      const suspicious = tests.filter(test => test.moved && !test.returned);
      results.push({ pathname, state, tests, suspicious, blocked: state.documentBlocked, clipped: state.clipped, obstructed: state.obstructed });
    }
    const text = JSON.stringify({ base, viewport: { width, height }, mobile, at: new Date().toISOString(), results }, null, 2);
    await writeFile(out, text + '\n');
    console.log(`Wrote ${out}`);
    for (const result of results) {
      console.log(
        result.pathname,
        `blocked=${result.blocked}`,
        result.clipped.length ? `clipped=${result.clipped.map(c => c.className.split(' ')[0] + '+' + c.overhang).join(',')}` : '',
        result.obstructed.some(c => c.critical) ? `obstructed=${result.obstructed.filter(c => c.critical).map(c => c.label + '<' + c.covering).join(',')}` : '',
        result.tests.map(test => `${test.target}:${test.down}->${test.up}${test.moved && !test.returned ? ' STUCK' : !test.moved ? ' idle' : ''}`).join(' | ')
      );
    }
    const failures = results.filter(result => result.blocked || result.clipped.length || result.obstructed.some(c => c.critical) || result.suspicious.length);
    if (failures.length) {
      console.error(`Scroll audit failed: ${failures.length} page(s) need attention.`);
      if (strict) process.exitCode = 1;
    }
  } finally {
    client?.close();
    browser.kill();
    await sleep(250);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}

run().catch(error => { console.error(error); process.exit(1); });
