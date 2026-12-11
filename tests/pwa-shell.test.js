import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const app = new URL('../app/', import.meta.url);
const read = name => readFile(new URL(name, app), 'utf8');
const pngSize = buffer => ({
  width: buffer.readUInt32BE(16),
  height: buffer.readUInt32BE(20)
});

test('the manifest has a valid scope, start route, display, and colors', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  assert.equal(manifest.name, 'Codefield — see your code run');
  assert.equal(manifest.short_name, 'Codefield');
  assert.equal(manifest.lang, 'en');
  assert.equal(manifest.dir, 'ltr');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.display_override.includes('standalone'));
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.start_url, /^\.\/index\.html/);
  assert.equal(manifest.scope, './');
  const base = new URL('manifest.webmanifest', app);
  const start = new URL(manifest.start_url, base);
  const scope = new URL(manifest.scope, base);
  assert.ok(scope.pathname.endsWith('/app/'), 'scope ends at the app directory');
  assert.ok(start.href.startsWith(scope.href), 'start_url stays inside scope');
});

test('the manifest ships 192, 512, and maskable icons at real sizes', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  const icons = new Map(manifest.icons.map(icon => [icon.src, icon]));
  assert.equal(icons.get('./icon-192.png')?.sizes, '192x192');
  assert.equal(icons.get('./icon-512.png')?.sizes, '512x512');
  assert.equal(icons.get('./icon-maskable-512.png')?.sizes, '512x512');
  assert.equal(icons.get('./icon-maskable-512.png')?.purpose, 'maskable');
  for (const [src, expected] of [['./icon-192.png', 192], ['./icon-512.png', 512], ['./icon-maskable-512.png', 512]]) {
    const file = new URL(src, app);
    assert.ok((await stat(file)).size > 1000, `${src} is a real icon`);
    const size = pngSize(await readFile(file));
    assert.equal(size.width, expected, `${src} width`);
    assert.equal(size.height, expected, `${src} height`);
  }
});

test('the shell caches the installed start route, offline page, and maskable icon', async () => {
  const sw = await read('sw.js');
  assert.match(sw, /const CACHE = 'codefield-shell-v\d+'/);
  for (const asset of ['./index.html?source=pwa', './offline.html', './manifest.webmanifest', './pwa.js', './workspace-palette.js', './icon-192.png', './icon-512.png', './icon-maskable-512.png']) {
    assert.ok(sw.includes(`'${asset}'`), `shell includes ${asset}`);
  }
  assert.match(sw, /SKIP_WAITING/);
  assert.match(sw, /startsWith\('codefield-'\)/);
  assert.match(sw, /request\.mode === 'navigate'/);
});

test('the registration offers a controlled update and reload', async () => {
  const pwa = await read('pwa.js');
  assert.match(pwa, /navigator\.serviceWorker\.register\('\.\/sw\.js'\)/);
  assert.match(pwa, /updatefound/);
  assert.match(pwa, /registration\.waiting/);
  assert.match(pwa, /controllerchange/);
  assert.match(pwa, /location\.reload\(\)/);
  assert.match(pwa, /cf-update-ready/);
});
