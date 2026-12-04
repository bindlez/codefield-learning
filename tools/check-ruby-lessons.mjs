#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node tools/check-ruby-lessons.mjs app/content/ruby-mastery/lessons-1.js');
  process.exit(1);
}

const require = createRequire(new URL('../leetcode-extension/package.json', import.meta.url));
const { DefaultRubyVM } = require('@ruby/wasm-wasi/dist/browser');
const bytes = await readFile(new URL('../leetcode-extension/node_modules/@ruby/4.0-wasm-wasi/dist/ruby+stdlib.wasm', import.meta.url));
const { vm } = await DefaultRubyVM(await WebAssembly.compile(bytes));
const run = code => vm.eval(`require "stringio"
out = StringIO.new
$stdout = out
begin
${code}
ensure
$stdout = STDOUT
end
out.string`).toString();

const module = await import(pathToFileURL(file).href + '?t=' + Date.now());
const tutorials = module.tutorials || module.default?.tutorials || module.rubyMasteryPack?.tutorials || [];
let failures = 0;
for (const tutorial of tutorials) {
  for (const [index, section] of (tutorial.sections || []).entries()) {
    if (section.type === 'lab') {
      try {
        const output = run(section.solution).trim();
        if (output !== section.expected.trim()) {
          throw new Error('expected ' + JSON.stringify(section.expected.trim()) + ', got ' + JSON.stringify(output));
        }
        console.log('✓ ' + tutorial.id + ' book lab');
      } catch (error) {
        failures += 1;
        console.error('✗ ' + tutorial.id + ' book lab: ' + error.message);
      }
      continue;
    }
    if (section.type !== 'code' || section.runnable === false || (section.language && section.language !== 'ruby')) continue;
    try {
      run(section.code);
    } catch (error) {
      failures += 1;
      console.error('✗ ' + tutorial.id + ' section ' + (index + 1) + ': ' + error.message);
    }
  }
  const checkpoint = tutorial.checkpoint;
  if (!checkpoint || (checkpoint.language && checkpoint.language !== 'ruby')) continue;
  try {
    const output = run(checkpoint.solution).trim();
    if (checkpoint.expect.kind === 'output' && output !== checkpoint.expect.value.trim()) {
      throw new Error('expected ' + JSON.stringify(checkpoint.expect.value.trim()) + ', got ' + JSON.stringify(output));
    }
    console.log('✓ ' + tutorial.id);
  } catch (error) {
    failures += 1;
    console.error('✗ ' + tutorial.id + ' checkpoint: ' + error.message);
  }
}
console.log(tutorials.length - failures + '/' + tutorials.length + ' lessons passed');
process.exitCode = failures ? 1 : 0;