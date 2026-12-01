import test from 'node:test';
import assert from 'node:assert/strict';
import {inferContext} from '../src/inference.js';
import {completionContext} from '../src/completion.js';
import {sharedCompletion} from '../app/shared-completion.js';
test('Ruby Hash.new retains hash methods when typing a dot',()=>{
  for(const declaration of ['seen = Hash.new','seen = Hash.new(0)']){
    const source=declaration+'\nseen.';
    const context=completionContext(source,source.length);
    assert.equal(inferContext(source,source.length,'ruby',context.receiver,context.chain)?.type,'Hash');
    assert.ok(sharedCompletion('ruby',source,source.length,context).some(item=>item.label==='keys'));
  }
});
test('unknown Ruby receiver still offers clearly labeled reference suggestions',()=>{
  const source='seen = fetch_value()\nseen.ke';
  const choices=sharedCompletion('ruby',source,source.length,completionContext(source,source.length));
  assert.ok(choices.some(item=>item.label==='keys' && item.detail.includes('unknown')));
});
