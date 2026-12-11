import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';

const appFile = new URL('../app/app.js', import.meta.url);
const appDirectory = new URL('../app/', import.meta.url);
const toolFile = new URL('../tools/method-explorer-check.mjs', import.meta.url);

test('boot removes the old method-card collapse key', async () => {
  const source = await readFile(appFile, 'utf8');
  assert.match(
    source,
    /localStorage\.removeItem\('codefield\.playground\.method-card\.v1'\)/,
    'app.js must remove the removed collapse key at boot'
  );
});

test('no app source writes the old method-card collapse key', async () => {
  const files = (await readdir(appDirectory))
    .filter(name => name.endsWith('.js') && !name.startsWith('route-'));
  for (const name of files) {
    const source = await readFile(new URL(name, appDirectory), 'utf8');
    assert.doesNotMatch(
      source,
      /localStorage\.setItem\(\s*['"]codefield\.playground\.method-card\.v1['"]/,
      `${name} writes the removed collapse key`
    );
  }
});

test('the browser contract carries a fixed 30-method fixture and seed/reload check', async () => {
  const source = await readFile(toolFile, 'utf8');
  const block = source.match(/const METHOD_FIXTURE = \[([\s\S]*?)\];/);
  assert.ok(block, 'method-explorer-check.mjs must define METHOD_FIXTURE');
  const names = [...block[1].matchAll(/'([^']+)'/g)].map(match => match[1]);
  assert.equal(names.length, 30, 'the fixture must contain exactly 30 methods');
  assert.equal(new Set(names).size, 30, 'the fixture must not repeat a method');
  assert.match(source, /localStorage\.setItem\('codefield\.playground\.method-card\.v1','seeded'\)/, 'the browser check must seed the old key');
  assert.match(source, /seed\/reload removes the old method collapse key/, 'the browser check must assert the reload cleanup');
  assert.match(source, /fixed 30-method fixture is present/, 'the browser check must assert the fixture in the modal');
});
