import test from 'node:test';
import assert from 'node:assert/strict';

import {BUG_HUNTS, findBugHunt} from '../app/bug-hunts.js';
import {
  buildBugHarness,
  diagnosisMatch,
  displayBugValue,
  evaluateBugPack,
  parseBugResults,
  sameValue
} from '../app/bug-hunt-model.js';

test('the Python window pack includes a case that exposes the stale set', () => {
  const pack = BUG_HUNTS.find(item => item.id === 'py-stale-window');
  assert.ok(pack);
  assert.ok(pack.tests.some(item => item.expected > 4), 'the pack needs a case longer than the initial unique run');
});

test('every shipped pack has a runnable function, cases and a reference diagnosis', () => {
  assert.ok(BUG_HUNTS.length >= 5);
  const ids = new Set();
  for (const pack of BUG_HUNTS) {
    assert.match(pack.id, /^[a-z0-9-]+$/);
    assert.equal(ids.has(pack.id), false);
    ids.add(pack.id);
    assert.ok(['javascript', 'python', 'ruby'].includes(pack.language), pack.id);
    assert.ok(pack.starter.includes(pack.functionName), pack.id);
    assert.ok(pack.fixed.includes(pack.functionName), pack.id);
    assert.ok(pack.tests.length >= 3, pack.id);
    assert.ok(pack.hints.length >= 2, pack.id);
    assert.ok(pack.diagnosis.length > 40, pack.id);
    assert.ok(pack.diagnosisTerms.length >= 3, pack.id);
    for (const item of pack.tests) {
      assert.equal(Array.isArray(item.args), true, pack.id);
      assert.ok(item.name, pack.id);
      assert.notEqual(item.expected, undefined, pack.id);
    }
  }
  assert.equal(findBugHunt(BUG_HUNTS[2].id).id, BUG_HUNTS[2].id);
  assert.equal(findBugHunt('missing-pack').id, BUG_HUNTS[0].id);
});

test('harnesses carry the cases and a sentinel for each supported runtime', () => {
  const js = BUG_HUNTS.find(pack => pack.language === 'javascript');
  const py = BUG_HUNTS.find(pack => pack.language === 'python');
  const rb = BUG_HUNTS.find(pack => pack.language === 'ruby');
  const jsCode = buildBugHarness(js, 'function x() {}');
  assert.match(jsCode, /__CF_BUG__/);
  assert.match(jsCode, new RegExp(js.functionName));
  assert.match(jsCode, /three values/);
  const pyCode = buildBugHarness(py, 'def x():\n    pass');
  assert.match(pyCode, /__CF_BUG__/);
  assert.match(pyCode, /import json as __cf_bug_json/);
  const rbCode = buildBugHarness(rb, 'def x\nend');
  assert.match(rbCode, /__CF_BUG__/);
  assert.match(rbCode, /require 'json'/);
});

test('parses encoded values and pairs them with expectations', () => {
  const pack = {
    language: 'javascript',
    functionName: 'double',
    tests: [
      {name: 'two', args: [2], expected: 4},
      {name: 'list', args: [[1, 2]], expected: [2, 4]}
    ]
  };
  const rows = parseBugResults(`noise\n__CF_BUG__${JSON.stringify([
    {name: 'two', actual: {__type: 'json', text: '4'}, error: ''},
    {name: 'list', actual: {__type: 'json', text: '[2,4]'}, error: ''}
  ])}`);
  assert.deepEqual(rows.map(row => row.actual), [4, [2, 4]]);
  const evaluation = evaluateBugPack(pack, rows);
  assert.equal(evaluation.passed, true);
  assert.equal(evaluation.passedCount, 2);
  assert.equal(sameValue({a: 1, b: [2]}, {b: [2], a: 1}), true);
});

test('a failed case is reported with its actual value and error', () => {
  const pack = {
    language: 'javascript',
    functionName: 'double',
    tests: [{name: 'two', args: [2], expected: 4}]
  };
  const evaluation = evaluateBugPack(pack, [{name: 'two', actual: 5, error: ''}]);
  assert.equal(evaluation.passed, false);
  assert.equal(evaluation.results[0].passed, false);
  assert.equal(evaluation.results[0].actual, 5);
  const failed = evaluateBugPack(pack, [{name: 'two', actual: undefined, error: 'boom'}]);
  assert.equal(failed.passed, false);
  assert.match(failed.results[0].error, /boom/);
});

test('diagnosis matching names the ideas without pretending to grade prose', () => {
  const pack = BUG_HUNTS.find(item => item.id === 'js-off-by-one-sum');
  const reference = diagnosisMatch(pack, pack.diagnosis);
  assert.equal(reference.matched, true);
  assert.ok(reference.matchedTerms.length >= 2);
  const paraphrase = diagnosisMatch(pack, 'The loop bound is off by one and reads past the end of the array.');
  assert.equal(paraphrase.matched, true);
  const vague = diagnosisMatch(pack, 'It does not work.');
  assert.equal(vague.matched, false);
  assert.equal(vague.matchedTerms.length, 0);
});

test('non-finite numbers stay readable instead of collapsing to null', () => {
  assert.equal(displayBugValue(NaN), 'NaN');
  assert.equal(displayBugValue(Infinity), 'Infinity');
  assert.equal(displayBugValue(-Infinity), '-Infinity');
  assert.equal(displayBugValue(undefined), 'undefined');
  assert.equal(displayBugValue([2, 4]), '[2,4]');
  const js = buildBugHarness({language: 'javascript', functionName: 'sum', tests: []}, 'function sum() {}');
  assert.match(js, /Number\.isFinite/);
  const py = buildBugHarness({language: 'python', functionName: 'sum', tests: []}, 'def sum():\n    pass');
  assert.match(py, /float\('inf'\)/);
});

test('missing sentinel output returns null instead of a false pass', () => {
  assert.equal(parseBugResults('just a normal log'), null);
  assert.equal(parseBugResults('__CF_BUG__not-json'), null);
});
