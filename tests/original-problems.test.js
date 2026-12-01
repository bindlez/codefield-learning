import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {originalProblems} from '../app/original-problems.js';
import {testsFromProblem} from '../app/judge.js';
test('original challenge references satisfy their cases and expose runnable contracts',()=>{
 assert.equal(originalProblems.length,27);
 for(const p of originalProblems){
  const fn=vm.runInNewContext('('+p.solution+')');
  for(const t of p.tests)assert.deepEqual(JSON.parse(JSON.stringify(fn(...structuredClone(t.args)))),t.expected,p.id);
  assert.equal(testsFromProblem(p).tests.length,p.tests.length,p.id);
 }
});
