import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAlgorithm, sample} from '../app/pseudocode.js';
import {twoSumPlan} from '../app/algorithm-examples.js';
import {
  algorithmSignature,
  sampleArgs,
  parseRunArgs,
  buildRunSource,
  returnedValue
} from '../app/algorithm-run.js';

test('reads the function signature from pseudocode', () => {
  const ast = parseAlgorithm(sample);
  assert.deepEqual(algorithmSignature(ast), {name: 'total', params: ['nums']});
});

test('offers arguments that fit the signature', () => {
  assert.equal(sampleArgs(parseAlgorithm(sample)), '[[1, -2, 3, 4]]');
  assert.equal(sampleArgs(parseAlgorithm(twoSumPlan)), '[[2, 7, 11, 15], 9]');
  assert.equal(sampleArgs(null), '[]');
});

test('builds a runnable program with one call', () => {
  const ast = parseAlgorithm(sample);
  const source = buildRunSource(ast, [[1, -2, 3, 4]]);
  assert.match(source, /function total\(nums\)/);
  assert.match(source, /return sum/);
  assert.match(source, /total\(\.\.\.\[\[1,-2,3,4\]\]\)$/);
});

test('builds the two-sum plan', () => {
  const source = buildRunSource(parseAlgorithm(twoSumPlan), [[2, 7, 11, 15], 9]);
  assert.match(source, /function two_sum\(nums, target\)/);
  assert.match(source, /two_sum\(\.\.\.\[\[2,7,11,15\],9\]\)$/);
});

test('the generated program returns the expected values', () => {
  assert.equal((0, eval)(buildRunSource(parseAlgorithm(sample), [[1, -2, 3, 4]])), 8);
  assert.deepEqual((0, eval)(buildRunSource(parseAlgorithm(twoSumPlan), [[2, 7, 11, 15], 9])), [0, 1]);
});

test('run arguments must be a JSON array', () => {
  assert.deepEqual(parseRunArgs('[[1, 2, 3]]'), [[1, 2, 3]]);
  assert.throws(() => parseRunArgs('{"a":1}'), /JSON array/);
  assert.throws(() => parseRunArgs('not json'), /valid JSON/);
});

test('reads the returned value from multi-line runner output', () => {
  assert.equal(returnedValue('=> [\n  0,\n  1\n]'), '[0,1]');
  assert.equal(returnedValue('hello\n=> 6'), '6');
  assert.equal(returnedValue('=> undefined'), 'undefined');
  assert.equal(returnedValue('no return'), null);
});
