import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdir, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';

test('the startup URL serves the app directory index', async t => {
  const reservation = createServer();
  await new Promise(resolve => reservation.listen(0, '127.0.0.1', resolve));
  const port = reservation.address().port;
  await new Promise(resolve => reservation.close(resolve));
  const server = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, CODEFIELD_PORT: String(port), HOST: '127.0.0.1' }
  });
  t.after(() => server.kill());
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve);
    server.once('error', reject);
    server.once('exit', code => reject(new Error('Server exited with code ' + code)));
  });
  const base = 'http://127.0.0.1:' + port;
  const response = await fetch(base + '/', { redirect: 'follow' });
  assert.equal(response.status, 200);
  assert.match(response.url, /\/app\/$/);
  assert.match(await response.text(), /Codefield/);
  assert.equal((await fetch(base + '/app/')).status, 200);
  assert.equal((await fetch(base + '/server.js')).status, 404);

  // Every generated, content-hashed asset class must be safe to cache for a
  // year. A missed class means the browser revalidates the biggest file on
  // every visit.
  const files = await readdir(new URL('../app', import.meta.url));
  const immutable = [
    files.find(file => /^route-[\w-]+\.[A-Z0-9]+\.bundle\.js$/.test(file)),
    files.find(file => /^route-chunk-[A-Z0-9]+\.js$/.test(file)),
    files.find(file => /^route-[\w-]+\.[A-Z0-9]+\.css$/.test(file)),
    files.find(file => /^route-palette\.[A-Z0-9]+\.js$/.test(file))
  ];
  for (const file of immutable) {
    assert.ok(file, 'a generated asset of each class exists');
    const asset = await fetch(base + '/app/' + file);
    assert.equal(asset.status, 200, file);
    assert.match(asset.headers.get('cache-control') || '', /immutable/, file);
  }
  assert.match((await fetch(base + '/app/workspace-palette.js')).headers.get('cache-control') || '', /no-cache/);

  // No build currently emits a route asset, so create one fixture to keep the
  // route-asset cache branch covered if the build starts emitting images or fonts.
  const fixture = new URL('../app/route-asset-CACHETEST.js', import.meta.url);
  await writeFile(fixture, 'asset');
  t.after(() => unlink(fixture).catch(() => {}));
  const asset = await fetch(base + '/app/route-asset-CACHETEST.js');
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get('cache-control') || '', /immutable/);
});
