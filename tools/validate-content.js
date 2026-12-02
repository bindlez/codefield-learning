#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CONTENT_PACK_FORMAT, readContentPack } from '../app/content-sdk.js';
import { bundledContent, contentPacks } from '../app/content/index.js';

function summary(pack) {
  const lessons = pack.paths.reduce((total, pathItem) => total + pathItem.tutorialIds.length, 0);
  return `${pack.title}: ${pack.paths.length} path${pack.paths.length === 1 ? '' : 's'}, ` +
    `${lessons} tutorial${lessons === 1 ? '' : 's'}, ` +
    `${pack.problems.length} problem${pack.problems.length === 1 ? '' : 's'}`;
}

async function load(file) {
  const absolute = path.resolve(file);
  if (!fs.existsSync(absolute)) throw new Error('No such content file: ' + file);
  if (absolute.endsWith('.json')) {
    const text = fs.readFileSync(absolute, 'utf8');
    return readContentPack(text);
  }
  const module = await import(pathToFileURL(absolute).href + '?t=' + Date.now());
  const value = module.default || module.pack || module.contentPack
    || Object.values(module).find(item => item && item.format === CONTENT_PACK_FORMAT);
  if (!value) throw new Error('The module must export default, pack, contentPack, or a defined content pack.');
  return readContentPack(value);
}

try {
  if (process.argv[2]) {
    console.log(summary(await load(process.argv[2])));
  } else {
    for (const pack of contentPacks) console.log('✓ ' + summary(pack));
    console.log('✓ merged ' + summary(bundledContent));
  }
} catch (error) {
  console.error('Content validation failed: ' + error.message);
  process.exitCode = 1;
}
