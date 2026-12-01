import {test} from 'node:test';
import assert from 'node:assert/strict';
import {goOperations,goOperationPreview,nextGoOperations,applyGoOperation,pythonLiteralPreview,pythonNextOperations} from '../app/go-explorer.js';
test('Go suggestions use the value as an argument and link to the function',()=>{
  const operation=goOperations('String','word').find(item=>item.label==='Split');
  assert.equal(operation.code,'strings.Split(word, ",")');
  assert.equal(operation.url,'https://pkg.go.dev/strings#Split');
  assert.ok(!goOperations('[]int','nums').some(item=>item.code.includes('strings.')));
});
test('builds nested calls using the result of a safe preview',()=>{
  const initial=goOperationPreview('word := "a,b"','word','split');
  const next=nextGoOperations(initial.after,'strings.Split(word, ",")').find(x=>x.label==='Length');
  assert.equal(next.code,'len(strings.Split(word, ","))');
  assert.equal(applyGoOperation(initial.after,next.preview),2);
  const python=pythonLiteralPreview('word = "hello world"','word','split');
  assert.equal(pythonNextOperations(python.after,'word.split()')[0].code,'len(word.split())');
  assert.equal(pythonLiteralPreview('word = "hi"\nword = value','word','upper'),null);
});
test('preview only uses an unchanged supported literal',()=>{
  assert.deepEqual(goOperationPreview('word := "hi"','word','upper').after,'HI');
  assert.deepEqual(goOperationPreview('nums := []int{1,2,3}','nums','reverse').after,[3,2,1]);
  assert.equal(goOperationPreview('word := "hi"\nword = other','word','upper'),null);
  assert.equal(goOperationPreview('word := "é"','word','length'),null);
});
