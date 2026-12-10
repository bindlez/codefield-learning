#!/usr/bin/env node
// Run sites/codefield/worker.js against the staged public folder.
//
// This is a local stand-in for the Workers runtime. It checks the parts the
// Worker adds on top of static assets: redirects, crawl files, headers and
// cache rules. Run it after `npm run sites:stage` and before a deploy.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'sites', 'codefield');
const publicDir = path.join(site, 'public');
const origin = 'https://codefield-y3obq4.freebuff.site';
const preview = 'https://codefield-y3obq4-preview.freebuff.site';

const { default: worker } = await import(pathToFileURL(path.join(site, 'worker.js')).href);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

function assetFetch(request) {
  const url = new URL(request.url);
  let rel = decodeURIComponent(url.pathname).replace(/^\//, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const file = path.join(publicDir, rel);
  if (!file.startsWith(publicDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    return new Response('Not found', { status: 404 });
  }
  const type = TYPES[path.extname(file)] || 'application/octet-stream';
  return new Response(fs.readFileSync(file), { headers: { 'Content-Type': type } });
}

const failures = [];
let checks = 0;

async function call(url, host = origin) {
  const request = new Request(new URL(url, host));
  return worker.fetch(request, { ASSETS: { fetch: assetFetch } });
}

function expect(label, actual, wanted) {
  checks += 1;
  if (actual !== wanted) failures.push(label + ': got ' + actual + ', want ' + wanted);
}

async function status(url, wanted, host) {
  const response = await call(url, host);
  expect(url + ' status', response.status, wanted);
  return response;
}

// Redirects.
for (const from of ['/', '/app', '/app/index.html', '/app/book-studio.html', '/app/ui-history.html']) {
  const response = await status(from, 308);
  const location = new URL(response.headers.get('location'), origin);
  const wanted = from === '/app/index.html'
    ? '/app/'
    : from === '/app/book-studio.html' || from === '/app/ui-history.html'
      ? from.replace(/\.html$/, '')
      : '/app/';
  expect(from + ' location', location.pathname, wanted);
}

// Home page and headers.
const home = await status('/app/', 200);
expect('/app/ nosniff', home.headers.get('x-content-type-options'), 'nosniff');
expect('/app/ frame', home.headers.get('x-frame-options'), 'SAMEORIGIN');
expect('/app/ hsts', home.headers.get('strict-transport-security'), 'max-age=31536000');
expect('/app/ robots', home.headers.get('x-robots-tag'), 'index, follow');
expect('/app/ cache', home.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
const html = await home.text();
expect('/app/ has app shell', /<title>Codefield/.test(html), true);
expect('/app/ canonical host', html.includes(origin + '/app/'), true);

// Hashed bundles are immutable; screenshots get a day.
const bundle = html.match(/route-index\.[A-Z0-9]+\.bundle\.js/);
if (!bundle) failures.push('no hashed bundle in /app/ HTML');
else {
  checks += 1;
  const response = await call('/app/' + bundle[0]);
  expect('bundle status', response.status, 200);
  expect('bundle cache', response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
}

const shot = '/app/ui-history/2026-12-09/playground.png';
checks += 1;
const shotResponse = await call(shot);
expect('screenshot status', shotResponse.status, 200);
expect('screenshot cache', shotResponse.headers.get('cache-control'), 'public, max-age=86400');

// Crawl files.
const robots = await status('/robots.txt', 200);
const robotsBody = await robots.text();
expect('robots allows', robotsBody.includes('Allow: /'), true);
expect('robots sitemap', robotsBody.includes(origin + '/sitemap.xml'), true);

const sitemap = await status('/sitemap.xml', 200);
const sitemapBody = await sitemap.text();
const locs = [...sitemapBody.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
expect('sitemap entries', locs.length > 20, true);
expect('sitemap hosts', locs.every((loc) => loc.startsWith(origin + '/app/')), true);
expect('sitemap book studio', locs.some((loc) => loc.endsWith('/app/book-studio')), true);

const health = await status('/healthz', 200);
expect('health body', (await health.json()).ok, true);

// Preview host: no indexing, but the app still serves.
const previewRobots = await call('/robots.txt', preview);
expect('preview robots', (await previewRobots.text()).includes('Disallow: /'), true);
const previewHome = await call('/app/', preview);
expect('preview noindex', previewHome.headers.get('x-robots-tag'), 'noindex, nofollow');

if (failures.length) {
  console.error('worker-check: ' + failures.length + ' of ' + checks + ' checks failed');
  for (const failure of failures) console.error('  - ' + failure);
  process.exit(1);
}

console.log('worker-check: ' + checks + ' checks passed against sites/codefield/public');
