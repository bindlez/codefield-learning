import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {rubyValueHistory} from '../app/ruby-value-history.js';

test('Ruby Playground observes both sliding windows and append results independently of stdout', async () => {
  const {DefaultRubyVM} = createRequire(import.meta.url)('@ruby/wasm-wasi/dist/browser');
  const bytes = await readFile(new URL('./node_modules/@ruby/4.0-wasm-wasi/dist/ruby+stdlib.wasm', import.meta.url));
  const {vm} = await DefaultRubyVM(await WebAssembly.compile(bytes));
  vm.eval("require 'json'; require 'stringio'; require 'set'");
  vm.eval(rubyValueHistory);
  for (const print of [false, true]) {
    const program = [
      'z = "hello"', 'nums = [1,2,3]', 'justarr = []', 'nums.each_cons(2) do |n|',
      (print ? 'p ' : '') + 'justarr << n', 'end', (print ? 'p ' : '') + 'z',
    ].join('\n');
    const data = JSON.parse(vm.eval(`history = CodefieldValueHistory.new
      $stdout = StringIO.new
      environment = Object.new.instance_eval { binding }
      result = history.run(environment) { eval(${JSON.stringify(program)}, environment, '(playground)') }
      [result, $stdout.string, history.entries].to_json`).toString());
    const values = name => data[2].filter(item => item.name === name).map(item => item.value);
    assert.equal(data[0], 'hello');
    assert.equal(data[1], print ? '[[1, 2]]\n[[1, 2], [2, 3]]\n"hello"\n' : '');
    assert.deepEqual(values('n'), ['[1, 2]', '[2, 3]']);
    assert.deepEqual(values('justarr').filter(v => v !== 'nil'), ['[]', '[[1, 2]]', '[[1, 2], [2, 3]]']);
  }
});
