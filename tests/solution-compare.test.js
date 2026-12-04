import test from 'node:test';
import assert from 'node:assert/strict';

import {problems} from '../app/problems.js';
import {SOLUTION_COMPARE, compareFor, curatedCompare} from '../app/solution-compare-data.js';

test('every built-in problem has curated alternatives that parse', () => {
  assert.ok(problems.length >= 10);
  for (const problem of problems) {
    const slug = problem.slug || problem.id;
    const curated = curatedCompare(slug);
    assert.ok(curated, `missing compare data for ${slug}`);
    assert.ok(curated.prompt.length > 20, slug);
    assert.ok(curated.approaches.length >= 2, slug);
    const names = new Set();
    for (const approach of curated.approaches) {
      assert.ok(approach.name, slug);
      assert.equal(names.has(approach.name), false, `${slug} duplicate ${approach.name}`);
      names.add(approach.name);
      assert.match(approach.time, /O\(/);
      assert.match(approach.space, /O\(/);
      assert.ok(approach.invariant.length > 20, `${slug} invariant`);
      assert.doesNotThrow(() => new Function(approach.code), `${slug} ${approach.name}`);
    }
  }
});

test('the panel prefers curated content and marks its source', () => {
  const model = compareFor('two-sum', {
    referenceCode: 'function twoSum() { return []; }',
    currentCode: 'function twoSum() { return [1, 2]; }',
    saved: [{name: 'Old attempt', code: 'function twoSum() {}'}]
  });
  assert.equal(model.curated, true);
  assert.equal(model.approaches.length, 2);
  assert.equal(model.approaches.every(item => item.source === 'curated'), true);
});

test('imported problems fall back to saved approaches and the reference', () => {
  const model = compareFor('imported-problem', {
    language: 'python',
    referenceCode: 'def solve():\n    pass',
    saved: [
      {name: 'First', code: 'def solve():\n    return 1'},
      {name: 'Second', code: 'def solve():\n    return 2'}
    ]
  });
  assert.equal(model.curated, false);
  assert.equal(model.approaches.length, 3);
  assert.deepEqual(model.approaches.map(item => item.source), ['saved', 'saved', 'reference']);
  assert.equal(model.approaches[0].language, 'python');
  assert.match(model.prompt, /Compare the decision/);
});

test('a single current draft still gives something to compare', () => {
  const model = compareFor('imported-problem', {currentCode: 'console.log(1)', language: 'javascript'});
  assert.equal(model.approaches.length, 1);
  assert.equal(model.approaches[0].source, 'current');
  assert.match(model.prompt, /Save a second approach/);
});

test('no data returns an empty, honest model', () => {
  const model = compareFor('missing', {});
  assert.equal(model.approaches.length, 0);
  assert.equal(Object.keys(SOLUTION_COMPARE).length >= 10, true);
});
