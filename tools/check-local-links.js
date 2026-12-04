import {readFile, readdir} from 'node:fs/promises';
const base = process.argv[2] || 'http://127.0.0.1:8766/';
const app = new URL('../app/', import.meta.url);
const urls = new Set();
for (const name of await readdir(app)) {
  if (!name.endsWith('.html')) continue;
  const page = new URL('app/' + name, base);
  urls.add(page.href);
  const html = await readFile(new URL(name, app), 'utf8');
  for (const match of html.matchAll(/(?:href|src)=["']([^"']+)["']/g)) {
    if (match[1].startsWith('#')) continue;
    const url = new URL(match[1], page);
    if (url.origin !== new URL(base).origin) continue;
    url.hash = ''; urls.add(url.href);
  }
}
const broken = [];
const queue = [...urls];
await Promise.all(Array.from({length: 6}, async () => {
  while (queue.length) {
    const url = queue.shift();
    try {
      const response = await fetch(url, {method: 'HEAD', signal: AbortSignal.timeout(10000)});
      if (!response.ok) broken.push({url, status: response.status});
    } catch (error) { broken.push({url, error: error.message}); }
  }
}));
console.log(JSON.stringify({checked: urls.size, broken}, null, 2));
if (broken.length) process.exitCode = 1;
