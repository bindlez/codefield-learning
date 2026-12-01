import {test} from 'node:test';
import assert from 'node:assert/strict';
import {estimateProgram} from '../src/fast-estimate.js';

test('estimates a Go program and reports its intermediate values',()=>{
  const estimate=estimateProgram('go','package main\nimport "fmt"\nfunc main() {\nage := 20\nage = age + 1\np age\n}');
  assert.equal(estimate.output,'21');
  assert.deepEqual(estimate.steps,['age = 20','age = 21','output → 21']);
});
test('estimates simple Rust and C++ programs',()=>{
  assert.equal(estimateProgram('rust','fn main() {\nlet count = 3;\nprintln!("{}", count);\n}').output,'3');
  assert.equal(estimateProgram('cpp','#include <iostream>\nint main() {\nint count = 3;\nstd::cout << count << std::endl;\n}').output,'3');
});
test('declines programs that need real language semantics',()=>{
  for(const source of ['x := 3\nif x > 1 {\np x\n}','x := 2147483647\nx = x + 1\np x','x := getValue()\np x','x := 1\nx := 2\np x']){
    assert.equal(estimateProgram('go',source),null);
  }
});
