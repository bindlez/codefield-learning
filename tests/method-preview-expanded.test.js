import test from 'node:test';
import assert from 'node:assert/strict';
import {methodPreview,previewKnownValue} from '../src/method-preview.js';
test('string array literals support join, tally and prefix length previews',()=>{
  const source='parts = ["a","b","a"]\nparts.';
  assert.equal(methodPreview({source,language:'ruby',receiver:'parts',method:'join'}).after,'aba');
  assert.deepEqual({...methodPreview({source,language:'ruby',receiver:'parts',method:'tally'}).after},{a:2,b:1});
  assert.equal(methodPreview({source,language:'python',receiver:'parts',method:'__len__'}).after,3);
});
test('known-value previews avoid incorrect cross-language semantics',()=>{
  assert.equal(previewKnownValue('  hi  ','strip','python').after,'hi');
  assert.deepEqual(previewKnownValue('one two','split','python').after,['one','two']);
  assert.equal(previewKnownValue(['b','a'],'reverse','python').available,false);
  assert.equal(previewKnownValue('é','upper','python').available,false);
});
