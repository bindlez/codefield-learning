import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ambientAssist, ambientChat, ambientStatus, ambientTaskForLabel } from '../app/ai-ambient.js';
import { chatResponse } from '../app/connection.js';

test('status and assist use the server endpoints and surface server errors', async t => {
  const calls = [];
  let assists = 0;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    if (url === '/api/ai/status') return Response.json({ ready: true, provider: 'ollama', model: 'qwen' });
    if (url === '/api/ai/assist') {
      assists += 1;
      if (assists === 1) return Response.json({ text: 'Use one smaller input.' });
      return Response.json({ error: 'No model is running.' }, { status: 503 });
    }
    return Response.json({ error: 'Unknown route.' }, { status: 404 });
  });
  assert.deepEqual(await ambientStatus(), { ready: true, provider: 'ollama', model: 'qwen' });
  assert.equal((await ambientAssist('hint', { question: 'stuck' })).text, 'Use one smaller input.');
  assert.equal(calls[0].url, '/api/ai/status');
  assert.equal(calls[1].init.method, 'POST');
  assert.deepEqual(JSON.parse(calls[1].init.body), {
    task: 'hint', question: 'stuck', context: null, history: [], level: 'guided', includeCode: true
  });
  await assert.rejects(() => ambientAssist('hint', { question: 'stuck' }), /No model is running/);
});

test('coach labels map to task-specific ambient prompts', () => {
  assert.equal(ambientTaskForLabel('Why is it failing?'), 'diagnose');
  assert.equal(ambientTaskForLabel('Review my code'), 'review');
  assert.equal(ambientTaskForLabel('Hint, not the answer'), 'hint');
  assert.equal(ambientTaskForLabel('Explain simpler'), 'explain');
  assert.equal(ambientTaskForLabel('Quiz me'), 'quiz');
  assert.equal(ambientTaskForLabel('Find a bug'), 'diagnose');
  assert.equal(ambientTaskForLabel('Find the missing edge case'), 'review');
  assert.equal(ambientTaskForLabel('Session recap'), 'recap');
  assert.equal(ambientTaskForLabel('Quick briefing'), 'brief');
  assert.equal(ambientTaskForLabel('Something else'), 'chat');
});

test('ambient chat separates system context from the latest question and history', async t => {
  let posted;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    posted = JSON.parse(init.body);
    return Response.json({ text: 'The update happens after the check.' });
  });
  const text = await ambientChat({
    label: 'Explain this failure',
    level: 'expert',
    ambientTask: 'diagnose',
    messages: [
      { role: 'system', content: 'Workspace context: failing test, expected 4.' },
      { role: 'user', content: 'Earlier question' },
      { role: 'assistant', content: 'Earlier answer' },
      { role: 'user', content: 'Why is it failing?' }
    ]
  });
  assert.equal(text, 'The update happens after the check.');
  assert.equal(posted.task, 'diagnose');
  assert.equal(posted.question, 'Why is it failing?');
  assert.match(posted.context, /expected 4/);
  assert.deepEqual(posted.history, [
    { role: 'user', content: 'Earlier question' },
    { role: 'assistant', content: 'Earlier answer' }
  ]);
  assert.equal(posted.level, 'expert');
});

test('the shared connection routes the ambient provider to the server task', async t => {
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, '/api/ai/assist');
    const body = JSON.parse(init.body);
    assert.equal(body.task, 'review');
    assert.match(body.question, /Review this/);
    return Response.json({ text: 'One small fix.' });
  });
  const response = await chatResponse({
    provider: 'ambient',
    ambientTask: 'review',
    messages: [{ role: 'user', content: 'Review this loop.' }]
  });
  assert.deepEqual(await response.json(), { text: 'One small fix.' });
});

test('ambient chat drops history when code sharing is off', async t => {
  let posted;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    posted = JSON.parse(init.body);
    return Response.json({ text: 'No code was sent.' });
  });
  await ambientChat({
    includeCode: false,
    messages: [
      { role: 'system', content: 'Mode: lesson' },
      { role: 'user', content: 'func main() { secret }' },
      { role: 'assistant', content: 'A secret-bearing earlier answer.' },
      { role: 'user', content: 'What should I check?' }
    ]
  });
  assert.equal(posted.includeCode, false);
  assert.deepEqual(posted.history, []);
  assert.equal(posted.question, 'What should I check?');
});

test('ambient chat sends structured evidence when the coach provides it', async t => {
  let posted;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    posted = JSON.parse(init.body);
    return Response.json({ text: 'Structured.' });
  });
  await ambientChat({
    includeCode: false,
    ambientContext: { mode: 'practice', language: 'go', code: 'private source' },
    messages: [{ role: 'user', content: 'One nudge' }]
  });
  assert.deepEqual(posted.context, { mode: 'practice', language: 'go', code: 'private source' });
  assert.equal(posted.includeCode, false);
});

test('ambient chat rejects an empty server answer', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ text: '   ' }));
  await assert.rejects(() => ambientChat({ messages: [{ role: 'user', content: 'hello' }] }), /no text/);
});
