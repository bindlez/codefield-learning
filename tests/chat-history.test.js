import test from 'node:test';
import assert from 'node:assert/strict';
import {compactHistory, mergeSummary, summaryText} from '../app/chat-history.js';

const turn = (role, text) => ({role, content: text});

test('short conversations are kept whole and carry no summary', () => {
  const {messages, summary} = compactHistory([turn('user', 'hi'), turn('assistant', 'hello')], {keep: 4});
  assert.equal(messages.length, 2);
  assert.deepEqual(summary, {});
  assert.equal(summaryText(summary), '');
});

test('old turns fold into a running summary while the newest stay whole', () => {
  const history = Array.from({length: 30}, (_, index) => turn(index % 2 ? 'assistant' : 'user', `message ${index}`));
  const {messages, summary, summarized} = compactHistory(history, {keep: 10});
  assert.equal(messages.length, 10);
  assert.equal(messages[0].content, 'message 20');
  assert.equal(summarized.length, 20);
  assert.ok(Array.isArray(summary.topics) && summary.topics.length > 0);
  assert.match(summaryText(summary), /Earlier in this session/);
});

test('the summary is capped and keeps the most recent topics', () => {
  let summary = {};
  for (const text of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']) summary = mergeSummary(summary, turn('user', text));
  assert.equal(summary.topics.length, 6);
  assert.match(summary.topics.at(-1), /eight/);
  assert.doesNotMatch(summary.topics.join('\n'), /one$/m);
});

test('a summary carries over when the next page summarizes only its new turns', () => {
  const carried = mergeSummary({}, turn('user', 'playground experiment'));
  const later = [turn('user', 'first lesson'), turn('assistant', 'try a loop'), turn('user', 'it works')];
  const {summary} = compactHistory(later, {keep: 1, carried});
  assert.ok(summary.topics.some(topic => topic.includes('playground experiment')));
  assert.ok(summary.topics.some(topic => topic.includes('first lesson')));
});

test('storing only the kept turns means nothing is summarized twice', () => {
  const first = compactHistory(Array.from({length: 10}, (_, index) => turn('user', `a${index}`)), {keep: 4});
  const second = compactHistory([...first.messages, ...Array.from({length: 6}, (_, index) => turn('user', `b${index}`))], {keep: 4, carried: first.summary});
  // Compacted turns are not stored again, so a0-a5 are summarized exactly once.
  assert.equal(second.summarized.filter(message => /^a/i.test(message.content)).length, 4);
  assert.ok(second.summary.topics.every(topic => !/a[0-5]$/.test(topic)));
  assert.ok(second.summary.topics.some(topic => topic.includes('b1')));
});
