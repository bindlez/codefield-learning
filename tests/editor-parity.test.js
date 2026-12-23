import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const surfaces = {
  Playground: 'app/app.js',
  Practice: 'app/practice.js',
  Learn: 'app/learn.js',
  Notebook: 'app/notebook.js',
  Comparison: 'app/studio.js',
  Floating: 'app/floating.js'
};
const capabilities = ['Controls', 'Languages', 'Completion', 'Selection and inspection', 'Persistence', 'Run', 'Accessibility'];

test('the parity matrix inventories every required editor surface and capability', () => {
  const doc = read('docs/editor-parity.md');
  assert.match(doc, /Codefield 0\.4\.0-alpha/);
  for (const surface of Object.keys(surfaces)) {
    assert.ok(doc.includes(`| **${surface}**`), `matrix row for ${surface}`);
  }
  for (const capability of capabilities) {
    assert.ok(doc.includes(`### ${capability}`), `capability row for ${capability}`);
  }
  assert.match(doc, /\| Surface \| Implementation \| Editor mount \| Toolbar and controls \|/);
});

test('documented parity claims match the surface source files', () => {
  const doc = read('docs/editor-parity.md');
  for (const [surface, path] of Object.entries(surfaces)) {
    const source = read(path);
    assert.match(source, /createEditor\s*\(/, `${surface} mounts the shared editor`);
    assert.match(source, /autoIndent\s*:\s*true/, `${surface} enables auto-indent`);
  }
  const playground = read(surfaces.Playground);
  const practice = read(surfaces.Practice);
  const learn = read(surfaces.Learn);
  const notebook = read(surfaces.Notebook);
  const comparison = read(surfaces.Comparison);
  const floating = read(surfaces.Floating);
  assert.match(playground, /complete,/);
  assert.match(practice, /complete:\s*context\s*=>\s*sharedCompletion/);
  assert.match(learn, /complete:\s*context\s*=>\s*sharedCompletion/);
  assert.match(notebook, /javascriptCompletion/);
  assert.doesNotMatch(comparison, /\bcomplete\s*:/);
  assert.doesNotMatch(floating, /\bcomplete\s*:/);
  for (const [surface, path, key] of [
    ['Playground', surfaces.Playground, 'codefield.workspace.v2'],
    ['Practice', surfaces.Practice, 'codefield.practice.v1'],
    ['Learn', surfaces.Learn, 'codefield.learn.v1'],
    ['Notebook', surfaces.Notebook, 'codefield.notebook.v1'],
    ['Comparison', surfaces.Comparison, 'codefield.studio.v1'],
    ['Floating', surfaces.Floating, 'codefield.floating.draft']
  ]) {
    assert.ok(read(path).includes(key), `${surface} storage key exists in source`);
    assert.ok(doc.includes(key), `${surface} storage key is documented`);
  }
  assert.match(doc, /Rust Playground/);
  assert.match(doc, /Compiler Explorer/);
});

test('reproducible parity cases cover all six surfaces', () => {
  const doc = read('docs/editor-parity.md');
  const [, cases = ''] = doc.split('## Reproducible parity cases');
  const ids = [...cases.matchAll(/^### (PC-\d{2}) —/gm)].map(match => match[1]);
  assert.deepEqual(ids, ['PC-01', 'PC-02', 'PC-03', 'PC-04', 'PC-05', 'PC-06', 'PC-07']);
  for (const surface of Object.keys(surfaces)) assert.ok(cases.includes(surface), `parity cases mention ${surface}`);
  for (const field of ['Steps', 'Expected']) {
    assert.equal((cases.match(new RegExp(`\\*\\*${field}:\\*\\*`, 'g')) || []).length, ids.length, `every case has ${field}`);
  }
});
