import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDirectory = fileURLToPath(new URL('../app/', import.meta.url));
const digest = contents => createHash('sha256').update(contents).digest('hex').slice(0, 10).toUpperCase();
const attribute = (tag, name) => tag.match(new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"', 'i'))?.[1] || '';

test('generated route HTML points at content-hashed, existing assets', async () => {
  const pages = (await readdir(appDirectory)).filter(file => file.endsWith('.html'));
  let routed = 0;
  for (const page of pages) {
    const markup = await readFile(resolve(appDirectory, page), 'utf8');
    const modules = [...markup.matchAll(/<script\b[^>]*\btype="module"[^>]*><\/script>/gi)].map(match => match[0]);
    if (!modules.length) continue;
    routed += 1;
    assert.equal(modules.length, 1, `${page} has one route module`);
    const source = attribute(modules[0], 'src').replace(/^\.\//, '');
    assert.match(source, /^route-[\w-]+\.[A-Z0-9]+\.bundle\.js$/, `${page} uses a hashed route bundle`);
    assert.ok(attribute(modules[0], 'data-modules'), `${page} records its source modules`);
    for (const module of attribute(modules[0], 'data-modules').split(',')) {
      await access(resolve(appDirectory, module));
    }
    const bundle = await readFile(resolve(appDirectory, source));
    assert.equal(source.match(/\.([A-Z0-9]+)\.bundle\.js$/)[1], digest(bundle), `${page} bundle hash is current`);

    const styles = [...markup.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/gi)].map(match => match[0]);
    if (styles.length) {
      assert.equal(styles.length, 1, `${page} has one route stylesheet`);
      const name = attribute(styles[0], 'href').replace(/^\.\//, '');
      assert.match(name, /^route-[\w-]+\.[A-Z0-9]+\.css$/, `${page} uses a hashed stylesheet`);
      const sources = attribute(styles[0], 'data-sources').split(',').filter(Boolean);
      assert.ok(sources.length, `${page} records its stylesheet sources`);
      for (const stylesheet of sources) await access(resolve(appDirectory, stylesheet));
      const css = await readFile(resolve(appDirectory, name));
      assert.equal(name.match(/\.([A-Z0-9]+)\.css$/)[1], digest(css), `${page} stylesheet hash is current`);
    }

    const palettes = [...markup.matchAll(/<script\b[^>]*\bdata-source="workspace-palette\.js"[^>]*><\/script>/gi)].map(match => match[0]);
    if (palettes.length) {
      assert.equal(palettes.length, 1, `${page} has one command palette`);
      const name = attribute(palettes[0], 'src').replace(/^\.\//, '');
      assert.match(name, /^route-palette\.[A-Z0-9]+\.js$/, `${page} uses a hashed palette`);
      const palette = await readFile(resolve(appDirectory, name));
      assert.equal(name.match(/\.([A-Z0-9]+)\.js$/)[1], digest(palette), `${page} palette hash is current`);
    }
  }
  assert.equal(routed, 25, 'every routed page was checked');
});
