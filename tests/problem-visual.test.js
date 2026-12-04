import test from 'node:test';
import assert from 'node:assert/strict';
import {
  splitParams,
  parseExampleInput,
  parseExampleOutput,
  classify,
  sumPairIndices,
  pairTarget,
  pairAllowed,
  answerIndices,
  walkParam
} from '../app/problem-visual.js';

const paramsOf = input => parseExampleInput(input);

test('example inputs split on top-level commas only', () => {
  assert.deepEqual(splitParams('nums = [2,7,11,15], target = 9'), ['nums = [2,7,11,15]', 'target = 9']);
  assert.deepEqual(splitParams('grid = [[1,2],[3,4]], word = "ab,cd"'), ['grid = [[1,2],[3,4]]', 'word = "ab,cd"']);
  assert.deepEqual(splitParams('s = "a,b", n = 2'), ['s = "a,b"', 'n = 2']);
});

test('example params carry names, values and kinds', () => {
  const params = paramsOf('nums = [2,7,11,15], target = 9');
  assert.equal(params.length, 2);
  assert.equal(params[0].name, 'nums');
  assert.deepEqual(params[0].value, [2, 7, 11, 15]);
  assert.equal(classify(params[0].value), 'array');
  assert.equal(params[1].name, 'target');
  assert.equal(params[1].value, 9);
  assert.equal(classify(params[1].value), 'scalar');
});

test('single-quoted strings, booleans and matrices still parse', () => {
  const params = paramsOf("s = 'abc', ok = True");
  assert.equal(params[0].value, 'abc');
  assert.equal(params[1].value, true);
  const grid = paramsOf('grid = [[1,1],[0,1]]')[0].value;
  assert.equal(classify(grid), 'matrix');
});

test('a pair sum is only claimed when the example really is a pair sum', () => {
  assert.deepEqual(sumPairIndices([2, 7, 11, 15], 9), [0, 1]);
  assert.equal(sumPairIndices([3, 6, 7, 11], 8), null);
});

test('thresholds and lengths never become a target', () => {
  const koko = paramsOf('piles = [3,6,7,11], h = 8');
  assert.equal(pairTarget(koko), null);
  const merge = paramsOf('nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3');
  assert.equal(pairTarget(merge), null);
  const twoSum = paramsOf('nums = [2,7,11,15], target = 9');
  assert.deepEqual(pairTarget(twoSum), { name: 'nums', numbers: [2, 7, 11, 15], target: 9, targetName: 'target', paramIndex: 0 });
});

test('a numeric parameter with no reachable pair stays quiet', () => {
  assert.equal(pairTarget(paramsOf('nums = [1,2,3], target = 100')), null);
});

test('the pair checker is only offered by pair questions', () => {
  assert.equal(pairAllowed({ title: 'Two Sum', tags: [{ name: 'Array' }, { name: 'Hash Table' }] }), true);
  assert.equal(pairAllowed({ title: 'Minimum Size Subarray Sum', tags: [{ name: 'Sliding Window' }] }), false);
  assert.equal(pairAllowed({ title: 'Minimum Size Subarray Sum', tags: [] }), false);
  assert.equal(pairAllowed({ title: 'Longest Substring Without Repeating Characters', tags: [] }), false);
  assert.equal(pairAllowed({ title: 'Maximum Subarray', tags: [] }), false);
  assert.equal(pairAllowed({ title: 'Number of Islands', tags: [{ name: 'Prefix Sum' }] }), false);
  assert.equal(pairAllowed({ title: 'Trapping Rain Water', tags: [] }), true);
});

test('published answers only mark real index pairs', () => {
  const nums = [1, 2, 3, 4];
  assert.equal(answerIndices([1, 3, 6, 10], nums, undefined), null);
  assert.equal(answerIndices([0, 0], nums, undefined), null);
  assert.equal(answerIndices([0, 9], nums, undefined), null);
  assert.equal(answerIndices([1, 2], [2, 7, 11, 15], 9), null);
  assert.deepEqual(answerIndices([1, 0], [2, 7, 11, 15], 9), [0, 1]);
  assert.deepEqual(answerIndices('[0,1]', [2, 7, 11, 15], 9), [0, 1]);
});

test('the walkthrough only ever walks one array', () => {
  const params = paramsOf('nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3');
  const walk = walkParam(params);
  assert.equal(walk.name, 'nums1');
  assert.equal(walk.index, 0);
  assert.deepEqual(walk.values, [1, 2, 3, 0, 0, 0]);
  assert.equal(walkParam(paramsOf('s = "abc"')), null);
});

test('outputs stay typed', () => {
  assert.deepEqual(parseExampleOutput('[0,1]'), [0, 1]);
  assert.equal(parseExampleOutput('true'), true);
  assert.equal(parseExampleOutput('"abc"'), 'abc');
});
