import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  defineProblem,
  defineProblemSet,
  makeProblemPack,
  mergeProblemPacks,
  readProblemPack
} from '../app/problem-sdk.js';
const sample={id:'first-positive',title:'First positive',statement:'Find a positive number.',difficulty:'Easy',functionName:'firstPositive',params:[{name:'nums',type:'integer[]'}],returns:{type:'integer'},tags:['Array'],tests:[{args:[[0,2]],expected:2}]};
test('problem definitions validate structure and accept falsy expected results',()=>{
  assert.equal(defineProblem({...sample,tests:[{args:[[]],expected:0}]}).tests[0].expected,0);
  assert.throws(()=>defineProblem({...sample,tests:[{args:[],expected:0}]}),/one argument/);
  assert.throws(()=>defineProblemSet([sample,sample]),/Duplicate/);
});

test('optional language, examples, hints, starters, and solutions are normalized',()=>{
  const problem=defineProblem({
    ...sample,
    language:'ruby',
    starter:'def first_positive(nums)\nend',
    solution:'def first_positive(nums)\n  nums.find { |n| n.positive? }\nend',
    snippets:{ruby:'def first_positive(nums)\n  # TODO\nend'},
    solutions:{ruby:'def first_positive(nums)\n  nums.find(&:positive?)\nend'},
    examples:[{input:'nums = [0, 2]',output:'2'}],
    hints:['Ignore non-positive values.']
  });
  assert.equal(problem.language,'ruby');
  assert.equal(problem.snippets.ruby.includes('TODO'),true);
  assert.equal(problem.solutions.ruby.includes('positive?'),true);
  assert.equal(problem.examples[0].output,'2');
  assert.deepEqual(problem.hints,['Ignore non-positive values.']);
  assert.equal(problem.tests[0].args.length,1);
});

test('optional fields fail with readable errors instead of leaking malformed content',()=>{
  assert.throws(()=>defineProblem({...sample,params:[{name:'nums',type:'integer[]'},{name:'nums',type:'integer'}]}),/duplicated/);
  assert.throws(()=>defineProblem({...sample,snippets:{ruby:42}}),/snippets.ruby/);
  assert.throws(()=>defineProblem({...sample,examples:[{input:'missing output'}]}),/input and output/);
  assert.throws(()=>defineProblem({...sample,hints:['']}),/hints\[0\]/);
  assert.throws(()=>defineProblem({...sample,language:'Ruby'}),/language/);
});

test('problem packs round-trip through JSON, preserve metadata, and merge',()=>{
  const pack=makeProblemPack([sample],{title:'Warm-ups',description:'Small problems'});
  assert.equal(pack.format,'codefield-problem-pack');
  assert.equal(pack.title,'Warm-ups');
  const parsed=readProblemPack(JSON.stringify(pack));
  assert.equal(parsed.problems[0].id,sample.id);
  assert.equal(parsed.description,'Small problems');
  assert.throws(()=>readProblemPack('{bad json'),/not valid JSON/);
  assert.throws(()=>readProblemPack({format:'wrong',version:1}),/problem pack, version 1/);
  const merged=mergeProblemPacks([pack,makeProblemPack([{...sample,id:'second-problem'}])]);
  assert.deepEqual(merged.problems.map(item=>item.id),['first-positive','second-problem']);
  assert.throws(()=>mergeProblemPacks([pack,pack]),/Duplicate/);
});
