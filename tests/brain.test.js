import test from 'node:test';
import assert from 'node:assert/strict';
import {brainActions,proposalSource,changeSummary,applyReviewedProposal,brainRecovery} from '../app/brain-model.js';
test('Brain prioritizes the next step for failure, practice, lessons and reviewed changes',()=>{
  assert.equal(brainActions('playground','error')[0].id,'debug');
  assert.equal(brainActions('practice')[0].id,'hint');
  assert.equal(brainActions('lesson')[0].id,'checkpoint');
  assert.equal(brainActions('playground','applied')[0].id,'verify');
  assert.equal(new Set(brainActions().map(x=>x.id)).size,brainActions().length);
  assert.match(brainActions('practice')[0].prompt,/Do not give code/);
});
test('provider recovery distinguishes capacity, quota, credentials and network failures',()=>{
 assert.equal(brainRecovery('HTTP 503: high demand').action,'retry');
 assert.equal(brainRecovery('HTTP 429: quota').action,'connection');
 assert.equal(brainRecovery('HTTP 401: denied').action,'connection');
 assert.equal(brainRecovery('Could not reach Gemini').action,'retry');
 assert.match(brainRecovery('HTTP 503').tip,/expected and actual/);
});
test('reviewed selection edits preserve code outside the selected range',()=>{
  assert.equal(proposalSource('left OLD right',{start:5,end:8},'NEW','selection'),'left NEW right');
  assert.equal(proposalSource('abc',{start:1,end:1},'X','selection'),'aXbc');
  assert.equal(proposalSource('old file',{start:0,end:0},'new file','document'),'new file');
});
test('proposal rejects stale or malformed selection offsets',()=>{
  for(const range of [{start:-1,end:2},{start:3,end:1},{start:0,end:10},{start:0.5,end:1},null])assert.throws(()=>proposalSource('abc',range,'x','selection'));
});
test('review summary isolates unchanged prefix and suffix',()=>{
  assert.deepEqual(changeSummary('a\nb\nc','a\nx\ny\nc'),{removed:1,added:2});
  assert.deepEqual(changeSummary('same','same'),{removed:0,added:0});
});
test('reviewed changes reject source edits and target switches without mutating anything',()=>{
  let source='original',calls=[];
  const editor={getValue:()=>source,selectRange:(...range)=>calls.push(range),insert:text=>{calls.push(text);source=text}};
  assert.throws(()=>applyReviewedProposal(editor,{},'original','next'),/editor changed/);
  source='user typed';assert.throws(()=>applyReviewedProposal(editor,editor,'original','next'),/editor changed/);
  assert.deepEqual(calls,[]);
  source='original';assert.equal(applyReviewedProposal(editor,editor,source,'next'),true);
  assert.deepEqual(calls,[[0,8],'next']);
  assert.equal(applyReviewedProposal(editor,editor,'next','next'),false);
});
