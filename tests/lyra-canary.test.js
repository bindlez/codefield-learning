import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {activeArtifact, runCanary} from './lyra-fixture.js';

const active = await activeArtifact();

test('the canary is opt-in and versioned', async () => {
  const state = await runCanary({search: '', choice: 'auto'});
  const canary = state.window.CodefieldLyraCanary;

  assert.equal(canary.version, active.version);
  assert.equal(canary.path, active.providerPath);
  assert.equal(canary.shouldLoad('', 'auto'), false);
  assert.equal(canary.shouldLoad('?lyra=1', 'auto'), true);
  assert.equal(canary.shouldLoad('?lyra=0', 'lyra'), true);
  assert.equal(
    canary.bundleUrl('https://codefield.test/app/voice.html'),
    `https://codefield.test/app/${active.providerPath}`,
  );
  assert.equal(state.reloads.length, 0);
});

// The loader calls start() itself at page load. These tests exercise that real
// entry and wait one task for its import promise to settle.
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

test('the query flag loads at page start and keeps Browser speech on failure', async () => {
  const state = await runCanary({search: '?lyra=1', choice: 'auto'});
  await settle();

  assert.match(state.warnings[0][0], /Browser speech remains available/);
  assert.equal(state.store.get('codefield.voice.provider'), 'auto');
  assert.equal(state.reloads.length, 0);
});

test('a saved Lyra choice restores Browser speech when the page-start load fails', async () => {
  const state = await runCanary({search: '', choice: 'lyra'});
  await settle();

  assert.equal(state.store.get('codefield.voice.provider'), 'auto');
  assert.equal(state.reloads.length, 1);
});

test('a failed canary keeps Browser speech when Lyra was only a query flag', async () => {
  const state = await runCanary({search: '', choice: 'auto'});
  let reloads = 0;
  const loaded = await state.window.CodefieldLyraCanary.start({
    search: '?lyra=1',
    choice: 'auto',
    importer: () => Promise.reject(new Error('blocked')),
    reload: () => { reloads += 1; },
  });

  assert.equal(loaded, false);
  assert.equal(reloads, 0);
  assert.notEqual(state.store.get('codefield.voice.provider'), 'lyra');
  assert.match(state.warnings[0][0], /Browser speech remains available/);
});

test('a failed canary restores Browser speech when Lyra was saved', async () => {
  const state = await runCanary({search: '', choice: 'auto'});
  state.store.set('codefield.voice.provider', 'lyra');
  let reloads = 0;
  const loaded = await state.window.CodefieldLyraCanary.start({
    search: '?lyra=1',
    choice: 'lyra',
    importer: () => Promise.reject(new Error('blocked')),
    reload: () => { reloads += 1; },
  });

  assert.equal(loaded, false);
  assert.equal(reloads, 1);
  assert.equal(state.store.get('codefield.voice.provider'), 'auto');
});

test('a successful canary loads the versioned URL once', async () => {
  const state = await runCanary({search: '', choice: 'auto'});
  const urls = [];
  const loaded = await state.window.CodefieldLyraCanary.start({
    search: '?lyra=1',
    choice: 'auto',
    importer: (url) => { urls.push(url); return Promise.resolve(); },
    reload: () => { throw new Error('must not reload'); },
  });

  assert.equal(loaded, true);
  assert.deepEqual(urls, [`https://codefield.test/app/${active.providerPath}`]);
});

test('the classic loader leaves the route build one module script', async () => {
  const html = await readFile(new URL('../app/voice.html', import.meta.url), 'utf8');
  const modules = [...html.matchAll(/<script\b[^>]*\btype\s*=\s*["']module["'][^>]*>/gi)];
  const loader = html.indexOf('<script defer src="./lyra-canary.js"></script>');
  const module = html.indexOf('type="module"');

  assert.equal(modules.length, 1);
  assert.ok(loader >= 0);
  assert.ok(module > loader);
});

test('the bundle does not claim a missing bridge', async () => {
  const previous = globalThis.window;
  globalThis.window = {};
  try {
    await assert.doesNotReject(
      import(`${active.bundleUrl.href}?missing=${Date.now()}`),
    );
    assert.equal(globalThis.window.CodefieldVoice, undefined);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});
