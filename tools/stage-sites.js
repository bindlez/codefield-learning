#!/usr/bin/env node
// Copy the browser app into the Sites public folder.
//
// The canonical checkout is the only source. `sites/codefield/public/` is
// generated output: it is rebuilt from `app/` and `src/` on every run, so a
// deploy never carries a stale page or an old hashed bundle.
//
// Usage: node tools/stage-sites.js [--check]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'sites', 'codefield');
const publicDir = path.join(site, 'public');
const sources = ['app', 'src'];
const check = process.argv.includes('--check');

function fail(message) {
  console.error('stage-sites: ' + message);
  process.exit(1);
}

for (const dir of sources) {
  if (!fs.existsSync(path.join(root, dir))) fail('missing source folder: ' + dir + '/');
}

for (const file of ['worker.js', 'manifest.json', 'site.json']) {
  if (!fs.existsSync(path.join(site, file))) fail('missing site file: sites/codefield/' + file);
}

function countFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(path.join(dir, entry.name));
    else total += 1;
  }
  return total;
}

function listFiles(dir, base = dir, out = new Set()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(full, base, out);
    else out.add(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

if (check) {
  if (!fs.existsSync(publicDir)) fail('public/ is missing; run npm run sites:stage');
  const expected = new Set();
  for (const dir of sources) {
    for (const file of listFiles(path.join(root, dir))) expected.add(dir + '/' + file);
  }
  const staged = listFiles(publicDir);
  const missing = [...expected].filter((file) => !staged.has(file));
  const extra = [...staged].filter((file) => !expected.has(file));
  if (missing.length || extra.length) {
    if (missing.length) console.error('missing from public/: ' + missing.slice(0, 5).join(', ') + (missing.length > 5 ? ' (+' + (missing.length - 5) + ')' : ''));
    if (extra.length) console.error('stale in public/: ' + extra.slice(0, 5).join(', ') + (extra.length > 5 ? ' (+' + (extra.length - 5) + ')' : ''));
    fail('public/ does not match the checkout; run npm run sites:stage');
  }
  console.log('stage-sites: public/ matches the checkout (' + staged.size + ' files)');
  process.exit(0);
}

fs.rmSync(publicDir, { recursive: true, force: true });
fs.mkdirSync(publicDir, { recursive: true });

const report = [];
for (const dir of sources) {
  const from = path.join(root, dir);
  const to = path.join(publicDir, dir);
  fs.cpSync(from, to, { recursive: true });
  report.push(dir + '/ (' + countFiles(to) + ' files)');
}

let bytes = 0;
for (const file of listFiles(publicDir)) bytes += fs.statSync(path.join(publicDir, file)).size;

console.log('stage-sites: rebuilt sites/codefield/public from ' + report.join(' and '));
console.log('stage-sites: ' + (bytes / 1048576).toFixed(1) + ' MiB · ' + countFiles(publicDir) + ' files');
