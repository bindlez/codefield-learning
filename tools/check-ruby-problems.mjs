#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { interpretedExample } from '../app/interpreted-examples.js';
import { compareValues } from '../app/judge.js';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node tools/check-ruby-problems.mjs app/content/ruby-mastery/problems-1.js');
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
const problems = module.problems || module.default?.problems || [];
let failures = 0;
for (const problem of problems) {
  try {
    const script = interpretedExample('ruby', problem.solution, {
      functionName: problem.functionName,
      params: problem.params,
      returns: problem.returns,
      tests: problem.tests
    }, { trace: false });
    const output = run(script);
    const rows = output.split(/\r?\n/).filter(line => line.startsWith('__CODEFIELD_CASE__')).map(line => JSON.parse(line.slice('__CODEFIELD_CASE__'.length)));
    if (rows.length !== problem.tests.length) throw new Error('returned ' + rows.length + ' of ' + problem.tests.length + ' cases\n' + output);
    rows.forEach((row, index) => {
      if (!compareValues(row, problem.tests[index].expected, problem.returns.type)) {
        throw new Error('case ' + (index + 1) + ': expected ' + JSON.stringify(problem.tests[index].expected) + ', got ' + JSON.stringify(row));
      }
    });
    console.log('✓ ' + problem.id);
  } catch (error) {
    failures += 1;
    console.error('✗ ' + problem.id + ': ' + error.message);
  }
}
console.log(problems.length - failures + '/' + problems.length + ' problems passed');
process.exitCode = failures ? 1 : 0;