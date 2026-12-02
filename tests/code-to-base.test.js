import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {generateAlgorithm, parseAlgorithm} from '../app/pseudocode.js';
import {twoSumPlan} from '../app/algorithm-examples.js';
import {convertCodeToBase, translatableLanguages} from '../app/code-to-base.js';

function runJavaScript(ast, call) {
  return JSON.parse(JSON.stringify(runInNewContext(generateAlgorithm(ast, 'javascript').lines.join('\n') + '\n' + call)));
}

test('converts every generated implementation back to the same base algorithm', () => {
  const base = parseAlgorithm(twoSumPlan);
  for (const language of translatableLanguages) {
    const generated = generateAlgorithm(base, language);
    const converted = convertCodeToBase(generated.lines.join('\n'), language);
    assert.deepEqual(converted.errors, [], language);
    assert.deepEqual(runJavaScript(converted.ast, 'two_sum([2, 7, 4], 9)'), [0, 1], language);
    assert.match(converted.source, /^FUNCTION two_sum\(nums, target\)/, language);
  }
});

test('preserves if/else behavior in base code and generated targets', () => {
  const source = `function classify(nums) {
  let total = 0;
  for (const number of nums) {
    if (number > 0) {
      total = total + number;
    } else {
      total = total - number;
    }
  }
  return total;
}`;
  const converted = convertCodeToBase(source, 'javascript');
  assert.deepEqual(converted.errors, []);
  assert.match(converted.source, /ELSE\n/);
  assert.equal(runJavaScript(converted.ast, 'classify([1, -2, 3, 4])'), 10);
  for (const language of translatableLanguages.filter(item => item !== 'javascript')) {
    assert.ok(generateAlgorithm(converted.ast, language).lines.some(line => /else|elsif|elif/.test(line)), language);
  }
});

test('preserves else-if chains across generated languages', () => {
  const source = `function classify(nums) {
  let total = 0;
  for (const number of nums) {
    if (number > 0) {
      total = total + number;
    } else if (number < 0) {
      total = total - number;
    } else {
      total = total + 10;
    }
  }
  return total;
}`;
  const converted = convertCodeToBase(source, 'javascript');
  assert.deepEqual(converted.errors, []);
  assert.match(converted.source, /ELSE IF number < 0/);
  assert.equal(runJavaScript(converted.ast, 'classify([1, -2, 0])'), 13);
  for (const language of translatableLanguages) {
    const output = generateAlgorithm(converted.ast, language).lines.join('\n');
    assert.match(output, /(?:else if|elif|elsif)/, language);
    assert.deepEqual(convertCodeToBase(output, language).errors, [], language);
  }
});

test('accepts brace-on-the-next-line formatting and separate closing braces', () => {
  const source = `function total(nums)
{
  let sum = 0;
  for (const number of nums)
  {
    if (number > 0)
    {
      sum = sum + number;
    }
  }
  return sum;
}`;
  const converted = convertCodeToBase(source, 'javascript');
  assert.deepEqual(converted.errors, []);
  assert.equal(runJavaScript(converted.ast, 'total([-3, 4, 2])'), 6);
});

test('ignores common language prelude lines', () => {
  const source = `#include <vector>
using namespace std;
int total(const vector<int>& nums) {
  int sum = 0;
  for (int number : nums) {
    if (number > 0) {
      sum = sum + number;
    }
  }
  return sum;
}`;
  const converted = convertCodeToBase(source, 'cpp');
  assert.deepEqual(converted.errors, []);
  assert.match(converted.source, /^FUNCTION total\(nums\)/);
});

test('accepts a map lookup followed by the active loop index even when the index is renamed', () => {
  const source = `function two_sum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const number = nums[i];
    const complement = target - number;
    if (seen.has(complement)) {
      return [seen.get(complement), i];
    }
    seen.set(number, i);
  }
  return [];
}`;
  const converted = convertCodeToBase(source, 'javascript');
  assert.deepEqual(converted.errors, []);
  assert.deepEqual(runJavaScript(converted.ast, 'two_sum([2, 7, 4], 9)'), [0, 1]);
});

test('rejects a reversed two-value map return', () => {
  const source = `function two_sum(nums, target) {
  const seen = new Map();
  for (let index = 0; index < nums.length; index++) {
    const number = nums[index];
    const complement = target - number;
    if (seen.has(complement)) {
      return [index, seen.get(complement)];
    }
    seen.set(number, index);
  }
  return [];
}`;
  const converted = convertCodeToBase(source, 'javascript');
  assert.ok(converted.errors.length);
  assert.match(converted.errors[0], /map lookup first/i);
});

test('rejects a two-value map return whose second value is not the active loop index', () => {
  const source = `function two_sum(nums, target) {
  const seen = new Map();
  for (let index = 0; index < nums.length; index++) {
    const number = nums[index];
    const complement = target - number;
    if (seen.has(complement)) {
      return [seen.get(complement), index + 1];
    }
    seen.set(number, index);
  }
  return [];
}`;
  const converted = convertCodeToBase(source, 'javascript');
  assert.ok(converted.errors.length);
  assert.match(converted.errors[0], /active loop index/i);
});

test('reports unsupported syntax instead of inventing a translation', () => {
  const converted = convertCodeToBase(`function count(nums) {
  let total = 0;
  while (nums.length) {
    total = total + 1;
  }
  return total;
}`, 'javascript');
  assert.ok(converted.errors.length);
  assert.match(converted.errors[0], /While loops are not supported/);
});
