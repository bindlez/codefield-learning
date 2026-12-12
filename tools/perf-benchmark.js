// Repeatable performance measurements for Codefield.
//
// HTTP:
//   node tools/perf-benchmark.js --mode http --base http://127.0.0.1:8877 --out .cache/perf/baseline-http.json
// Browser (Chrome/Edge CDP, fresh profile, phone viewport):
//   node tools/perf-benchmark.js --mode browser --base http://127.0.0.1:8877 --out .cache/perf/baseline-browser.json
//
// The harness intentionally measures cold and warm navigation separately, and
// reports transfer bytes, DOM nodes, long tasks and post-GC JS heap so a change
// has to prove itself on more than one axis.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import http from 'node:http';

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => {
  if (value.startsWith('--')) pairs.push([value.slice(2), all[index + 1]?.startsWith('--') ? 'true' : all[index + 1]]);
  return pairs;
}, []));
const base = (args.base || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const mode = args.mode || 'all';
const output = args.out || '';
const reps = Math.max(1, Number(args.reps) || 1);
const pages = (args.pages || [
  '/app/index.html',
  '/app/learn.html?lesson=ltl-01-loop&language=javascript',
  '/app/learning-lab.html',
  '/app/problems-v2.html'
].join(',')).split(',').filter(Boolean);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const pct = (values, p) => values.length ? values[Math.min(values.length - 1, Math.floor((values.length - 1) * p))] : 0;
const round = value => Math.round(Number(value) * 100) / 100;

function parseUrl(pathname) {
  const url = new URL(pathname, base);
  return { path: url.pathname + url.search, hostname: url.hostname, port: url.port || 80 };
}

function requestOnce(pathname, agent) {
  const { path, hostname, port } = parseUrl(pathname);
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const req = http.get({
      hostname, port, path, agent,
      headers: {
        'Accept-Encoding': 'br, gzip',
        'User-Agent': 'Codefield-perf/1.0',
        Connection: 'keep-alive'
      }
    }, response => {
      let bytes = 0;
      response.on('data', chunk => { bytes += chunk.length; });
      response.on('end', () => resolve({
        ms: performance.now() - started,
        status: response.statusCode,
        bytes,
        encoding: response.headers['content-encoding'] || 'identity'
      }));
    });
    req.on('error', reject);
    req.setTimeout(15000, () => req.destroy(Error('request timed out')));
  });
}

async function measureHttp(pathname, concurrency, count) {
  const agent = new http.Agent({ keepAlive: true, maxSockets: concurrency });
  // Prime DNS/socket/compression exactly as a browser would before measuring.
  await Promise.all(Array.from({ length: Math.min(concurrency, 8) }, () => requestOnce(pathname, agent)));
  const samples = [];
  let bytes = 0;
  let status = 0;
  let index = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (index < count) {
      index++;
      const result = await requestOnce(pathname, agent);
      samples.push(result.ms);
      bytes += result.bytes;
      status ||= result.status;
    }
  });
  const started = performance.now();
  await Promise.all(workers);
  const elapsed = performance.now() - started;
  agent.destroy();
  samples.sort((a, b) => a - b);
  return {
    pathname,
    requests: count,
    concurrency,
    status,
    requestsPerSecond: round(count / (elapsed / 1000)),
    p50Ms: round(pct(samples, 0.5)),
    p95Ms: round(pct(samples, 0.95)),
    meanMs: round(samples.reduce((sum, value) => sum + value, 0) / samples.length),
    transferredBytes: bytes
  };
}

async function benchmarkHttp() {
  const results = [];
  for (const pathname of pages) {
    for (const concurrency of [1, 10]) {
      // Page HTML is tiny; bundles carry the payload. Keep enough samples for
      // stable percentiles without turning a quick local run into a suite.
      results.push(await measureHttp(pathname, concurrency, concurrency === 1 ? 80 : 400));
    }
  }
  return { mode: 'http', base, at: new Date().toISOString(), results };
}

function browserExecutable() {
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
  return candidates.find(path => existsSync(path)) || null;
}

async function connectCdp(port) {
  let version;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      break;
    } catch {
      await sleep(200);
    }
  }
  if (!version) throw Error(`Browser did not open a debugging port on ${port}.`);
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(Error('Could not attach to browser.')); });
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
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
    socket.send(JSON.stringify({ id: messageId, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params = {}) => send(method, params, sessionId);
  const evaluate = async expression => {
    const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  };
  return {
    page, evaluate, close: () => socket.close(),
    waitFor: async (expression, timeout = 20000) => {
      const started = Date.now();
      while (Date.now() - started < timeout) {
        if (await evaluate(expression)) return true;
        await sleep(100);
      }
      throw Error(`Timed out waiting for ${expression}`);
    }
  };
}

const pageProbe = `(() => {
  window.__cfLongTasks = [];
  window.__cfLcp = 0;
  try { new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__cfLongTasks.push(entry.duration); }).observe({ type: 'longtask', buffered: true }); } catch {}
  try { new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__cfLcp = Math.max(window.__cfLcp, entry.startTime || 0); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
})();`;

async function measureBrowserPage(client, pathname) {
  const url = new URL(pathname, base).href;
  await client.page('Network.setCacheDisabled', { cacheDisabled: true });
  await client.page('Page.navigate', { url });
  await client.waitFor('document.readyState === "complete"');
  await sleep(1800);
  let cold;
  try {
    cold = await client.evaluate(`(() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const resources = performance.getEntriesByType('resource');
      const bytes = resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
      const encoded = resources.reduce((sum, entry) => sum + (entry.encodedBodySize || 0), 0);
      return {
        ttfbMs: nav.responseStart,
        domContentLoadedMs: nav.domContentLoadedEventEnd,
        loadMs: nav.loadEventEnd,
        lcpMs: window.__cfLcp || 0,
        domNodes: document.getElementsByTagName('*').length,
        resources: resources.length,
        transferredBytes: bytes,
        encodedBytes: encoded,
        longTasks: window.__cfLongTasks.length,
        longTaskMs: Math.round(window.__cfLongTasks.reduce((sum, value) => sum + value, 0)),
        title: document.title,
        resourceDetails: resources
          .map(entry => ({ name: entry.name.replace(location.origin, ''), transfer: entry.transferSize || 0, encoded: entry.encodedBodySize || 0, decoded: entry.decodedBodySize || 0, duration: Math.round(entry.duration) }))
          .sort((a, b) => b.transfer - a.transfer)
          .slice(0, 24)
      };
    })()`);
  } catch (error) {
    cold = { error: String(error?.message || error) };
  }
  let heap;
  try {
    await client.page('HeapProfiler.enable');
    await client.page('HeapProfiler.collectGarbage');
    await sleep(250);
    heap = await client.page('Runtime.getHeapUsage');
  } catch {
    heap = { usedSize: 0, totalSize: 0 };
  }

  await client.page('Network.setCacheDisabled', { cacheDisabled: false });
  await client.page('Page.reload', { ignoreCache: false });
  await client.waitFor('document.readyState === "complete"');
  await sleep(1200);
  let warm;
  try {
    warm = await client.evaluate(`(() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const resources = performance.getEntriesByType('resource');
      return {
        ttfbMs: nav.responseStart,
        domContentLoadedMs: nav.domContentLoadedEventEnd,
        loadMs: nav.loadEventEnd,
        lcpMs: window.__cfLcp || 0,
        resources: resources.length,
        transferredBytes: resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0)
      };
    })()`);
  } catch (error) {
    warm = { error: String(error?.message || error) };
  }
  return {
    pathname,
    cold,
    warm,
    heapUsedBytes: heap.usedSize || 0,
    heapTotalBytes: heap.totalSize || 0
  };
}

async function benchmarkBrowser() {
  const executable = browserExecutable();
  if (!executable) throw Error('No Chrome or Edge found. Set CODECHROME_PATH.');
  const profile = await mkdtemp(join(tmpdir(), 'codefield-perf-'));
  const port = 9600 + Math.floor(Math.random() * 200);
  const browser = spawn(executable, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--mute-audio', '--hide-scrollbars',
    '--window-size=390,844', '--force-device-scale-factor=1',
    `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'
  ], { stdio: 'ignore' });
  let client;
  try {
    client = await connectCdp(port);
    await client.page('Page.enable');
    await client.page('Runtime.enable');
    await client.page('Network.enable');
    // A cold sample must not read the previous navigation from the service
    // worker cache. PWA behaviour has its own checks.
    await client.page('Network.setBypassServiceWorker', { bypass: true }).catch(() => {});
    await client.page('Performance.enable');
    await client.page('Page.addScriptToEvaluateOnNewDocument', { source: pageProbe });
    await client.page('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 2, mobile: true
    });
    // Warm the browser process without running the app or installing its
    // service worker before the cold measurement.
    await client.page('Page.navigate', { url: 'about:blank' });
    await client.waitFor('document.readyState === "complete"');
    await sleep(300);
    const results = [];
    for (const pathname of pages) {
      const runs = [];
      for (let rep = 0; rep < reps; rep++) runs.push(await measureBrowserPage(client, pathname));
      const median = key => {
        const values = runs.map(run => Number(run.cold[key] || 0)).sort((a, b) => a - b);
        return values[Math.floor(values.length / 2)];
      };
      // The release score reads loadMs and longTaskMs at the top level.
      // Keep them next to the detailed cold and warm blocks.
      const med = {
        pathname,
        loadMs: median('loadMs'),
        longTaskMs: median('longTaskMs'),
        cold: {
          ttfbMs: median('ttfbMs'),
          domContentLoadedMs: median('domContentLoadedMs'),
          loadMs: median('loadMs'),
          lcpMs: median('lcpMs'),
          domNodes: median('domNodes'),
          resources: median('resources'),
          transferredBytes: median('transferredBytes'),
          encodedBytes: median('encodedBytes'),
          longTasks: median('longTasks'),
          longTaskMs: median('longTaskMs'),
          title: runs[0].cold.title,
          resourceDetails: runs[0].cold.resourceDetails
        },
        warm: {
          ttfbMs: runs.map(run => run.warm.ttfbMs).sort((a, b) => a - b)[Math.floor(runs.length / 2)],
          domContentLoadedMs: runs.map(run => run.warm.domContentLoadedMs).sort((a, b) => a - b)[Math.floor(runs.length / 2)],
          loadMs: runs.map(run => run.warm.loadMs).sort((a, b) => a - b)[Math.floor(runs.length / 2)],
          lcpMs: runs.map(run => run.warm.lcpMs).sort((a, b) => a - b)[Math.floor(runs.length / 2)],
          resources: runs.map(run => run.warm.resources).sort((a, b) => a - b)[Math.floor(runs.length / 2)],
          transferredBytes: runs.map(run => run.warm.transferredBytes).sort((a, b) => a - b)[Math.floor(runs.length / 2)]
        },
        heapUsedBytes: runs.map(run => run.heapUsedBytes).sort((a, b) => a - b)[Math.floor(runs.length / 2)],
        heapTotalBytes: runs.map(run => run.heapTotalBytes).sort((a, b) => a - b)[Math.floor(runs.length / 2)]
      };
      results.push(med);
    }
    return { mode: 'browser', base, viewport: '390x844 @2x', at: new Date().toISOString(), results };
  } finally {
    client?.close();
    browser.kill();
    await sleep(300);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}

async function main() {
  const result = {};
  if (mode === 'http' || mode === 'all') result.http = await benchmarkHttp();
  if (mode === 'browser' || mode === 'all') result.browser = await benchmarkBrowser();
  const text = JSON.stringify(result, null, 2);
  if (output) {
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, text + '\n');
    console.log(`Wrote ${output}`);
  }
  console.log(text);
}

main().catch(error => { console.error(error); process.exit(1); });