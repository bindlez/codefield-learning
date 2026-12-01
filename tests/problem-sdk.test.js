import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defineProblem, defineProblemSet} from '../app/problem-sdk.js';
const sample={id:'first-positive',title:'First positive',statement:'Find a positive number.',difficulty:'Easy',functionName:'firstPositive',params:[{name:'nums',type:'integer[]'}],returns:{type:'integer'},tags:['Array'],tests:[{args:[[0,2]],expected:2}]};
test('problem definitions validate structure and accept falsy expected results',()=>{
  assert.equal(defineProblem({...sample,tests:[{args:[[]],expected:0}]}).tests[0].expected,0);
  assert.throws(()=>defineProblem({...sample,tests:[{args:[],expected:0}]}),/one argument/);
  assert.throws(()=>defineProblemSet([sample,sample]),/Duplicate/);
});
