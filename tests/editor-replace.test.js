import test from 'node:test';
import assert from 'node:assert/strict';
import { findMatches, matchIndexAt, nextMatch, replaceAt, replaceMatches } from '../src/find-replace.js';
import { nextOccurrence } from '../src/brackets.js';

test('findMatches finds literal text, ignores case by default and respects limit', () => {
  assert.deepEqual(findMatches('Count count COUNT', 'count'), [
    { start: 0, end: 5 },
    { start: 6, end: 11 },
    { start: 12, end: 17 }
  ]);
  assert.deepEqual(findMatches('Count count COUNT', 'count', { matchCase: true }), [
    { start: 6, end: 11 }
  ]);
  assert.equal(findMatches('count count count', 'count', { limit: 2 }).length, 2);
  assert.deepEqual(findMatches('anything', ''), []);
  assert.deepEqual(findMatches('', 'count'), []);
});

test('findMatches treats punctuation literally and supports whole words', () => {
  assert.deepEqual(findMatches('a.b axb a.b', 'a.b'), [
    { start: 0, end: 3 },
    { start: 8, end: 11 }
  ]);
  assert.deepEqual(findMatches('count counter recount count', 'count', { wholeWord: true }), [
    { start: 0, end: 5 },
    { start: 22, end: 27 }
  ]);
  assert.deepEqual(findMatches('(x)', '(x)', { wholeWord: true }), [{ start: 0, end: 3 }]);
});

test('nextMatch walks forward and backward with wraparound', () => {
  const ranges = [{ start: 0, end: 5 }, { start: 8, end: 13 }, { start: 16, end: 21 }];
  assert.deepEqual(nextMatch(ranges, 0), ranges[0]);
  assert.deepEqual(nextMatch(ranges, 5), ranges[1]);
  assert.deepEqual(nextMatch(ranges, 13), ranges[2]);
  assert.deepEqual(nextMatch(ranges, 21), ranges[0]);
  assert.deepEqual(nextMatch(ranges, 8, -1), ranges[0]);
  assert.deepEqual(nextMatch(ranges, 0, -1), ranges[2]);
  assert.equal(nextMatch([], 0), null);
});

test('matchIndexAt only accepts the exact selected match', () => {
  const ranges = [{ start: 0, end: 5 }, { start: 8, end: 13 }];
  assert.equal(matchIndexAt(ranges, 0, 5), 0);
  assert.equal(matchIndexAt(ranges, 8, 13), 1);
  assert.equal(matchIndexAt(ranges, 1, 5), -1);
  assert.equal(matchIndexAt(ranges, 0, 0), -1);
});

test('replaceAt replaces one range and returns the new caret', () => {
  const result = replaceAt('count = count', 8, 13, 'total');
  assert.equal(result.changed, true);
  assert.equal(result.text, 'count = total');
  assert.equal(result.text.slice(result.selectionStart, result.selectionEnd), 'total');
  assert.equal(replaceAt('same', 0, 4, 'same').changed, false);
});

test('replaceMatches replaces every match once', () => {
  const source = 'count = count + counter';
  const ranges = findMatches(source, 'count', { wholeWord: true });
  const result = replaceMatches(source, ranges, 'total');
  assert.equal(result.changed, true);
  assert.equal(result.count, 2);
  assert.equal(result.text, 'total = total + counter');
  assert.equal(result.text.slice(result.selectionStart, result.selectionEnd), 'total');
});

test('Ctrl+D selects the word, then each next occurrence, then wraps', () => {
  const source = 'count = count + count';
  const first = nextOccurrence(source, 0);
  assert.deepEqual(first, { start: 0, end: 5 });
  const second = nextOccurrence(source, first.start, first.end);
  assert.deepEqual(second, { start: 8, end: 13 });
  const third = nextOccurrence(source, second.start, second.end);
  assert.deepEqual(third, { start: 16, end: 21 });
  assert.deepEqual(nextOccurrence(source, third.start, third.end), first);
  assert.equal(nextOccurrence('   ', 1), null);
});
