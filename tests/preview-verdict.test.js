import {test} from 'node:test';
import assert from 'node:assert/strict';
import {previewVerdict} from '../src/preview-verdict.js';

test('verification compares actual output and preserves meaningful whitespace',()=>{
  const estimate={output:'21'};
  assert.equal(previewVerdict(estimate,{ok:true,output:'21\r\n'}),'confirmed');
  assert.equal(previewVerdict(estimate,{ok:true,output:' 21\n'}),'changed');
  assert.equal(previewVerdict(estimate,{ok:false,output:'21'}),'failed');
  assert.equal(previewVerdict(null,{ok:true,output:'21'}),'result');
});
