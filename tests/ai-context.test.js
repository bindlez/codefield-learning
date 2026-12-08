import test from 'node:test';
import assert from 'node:assert/strict';
import {formatCoachContext, shareableCoachContext} from '../app/ai-context.js';
test('tutor receives selected code and structured test results, not object coercion', () => {
  const context = formatCoachContext({mode:'practice', language:'javascript', code:'return 0', selection:'0', output:{passed:0,cases:[{actual:0,expected:4}]}});
  assert.match(context, /Selected code \(focus on this\):\n0/);
  assert.match(context, /"actual": 0/);
  assert.doesNotMatch(context, /\[object Object\]/);
});
test('playground forwards the last actual run and challenge', () => {
  assert.match(formatCoachContext({lastRun:{result:{error:'bad call'}},challenge:'Count letters'}), /bad call/);
  assert.match(formatCoachContext({challenge:'Count letters'}), /Count letters/);
});
test('code sharing switch excludes source, selection and execution data', () => {
  const text = formatCoachContext({code:'private source',selection:'private selection',output:'private result',lastRun:{output:'private run'}},false);
  assert.doesNotMatch(text,/private/);
});
test('the shareable context omits source and execution fields when code sharing is off', () => {
  const shared = shareableCoachContext({
    mode: 'lesson', title: 'Maps', code: 'private source', selection: 'private selection',
    output: 'private result', lastRun: { output: 'private run' }
  }, false);
  assert.deepEqual(shared, { mode: 'lesson', title: 'Maps' });
  assert.equal(shareableCoachContext({ code: 'kept' }, true).code, 'kept');
});

test('large and cyclic results cannot break context collection', () => {
  const cyclic = {}; cyclic.self = cyclic;
  assert.doesNotThrow(()=>formatCoachContext({output:cyclic}));
  assert.ok(formatCoachContext({code:'x'.repeat(200000),output:'y'.repeat(200000)}).length < 23000);
});
