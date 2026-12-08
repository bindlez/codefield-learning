import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { Readable } from 'node:stream';
import { handleApi } from '../server/api.js';
import { resetAmbientForTests } from '../server/ai-orchestrator.js';

function request(method = 'GET', body = null) {
  const stream = Readable.from(body == null ? [] : [Buffer.from(JSON.stringify(body))]);
  stream.method = method;
  stream.headers = {};
  stream.socket = { remoteAddress: '127.0.0.1' };
  return stream;
}

function response() {
  return {
    destroyed: false,
    writableEnded: false,
    status: 0,
    headers: {},
    body: '',
    listeners: new Map(),
    writeHead(status, headers = {}) { this.status = status; this.headers = headers; },
    end(chunk) { if (chunk) this.body += chunk; this.writableEnded = true; },
    on(event, callback) { this.listeners.set(event, callback); },
    off(event, callback) { if (this.listeners.get(event) === callback) this.listeners.delete(event); }
  };
}

async function call(method, path, body = null) {
  const res = response();
  await handleApi(request(method, body), res, new URL(path, 'http://127.0.0.1'));
  return { status: res.status, headers: res.headers, data: res.body ? JSON.parse(res.body) : null };
}

test('the ambient routes are reachable through the API handler', async t => {
  const fake = createServer((req, res) => {
    if (req.url === '/v1/models') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: [{ id: 'route-coder' }] }));
      return;
    }
    if (req.url === '/v1/chat/completions') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.end(['data: {"choices":[{"delta":{"content":"Routed answer."}}]}', '', 'data: [DONE]', ''].join(String.fromCharCode(10)));
      return;
    }
    res.writeHead(404).end();
  });
  fake.listen(0, '127.0.0.1');
  await once(fake, 'listening');
  const previous = {
    provider: process.env.CODEFIELD_AI_PROVIDER,
    base: process.env.CODEFIELD_AI_BASE_URL,
    model: process.env.CODEFIELD_AI_MODEL
  };
  process.env.CODEFIELD_AI_PROVIDER = 'custom';
  process.env.CODEFIELD_AI_BASE_URL = `http://127.0.0.1:${fake.address().port}/v1`;
  process.env.CODEFIELD_AI_MODEL = 'route-coder';
  resetAmbientForTests();
  t.after(() => {
    fake.close();
    for (const [key, value] of [
      ['CODEFIELD_AI_PROVIDER', previous.provider],
      ['CODEFIELD_AI_BASE_URL', previous.base],
      ['CODEFIELD_AI_MODEL', previous.model]
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    resetAmbientForTests();
  });

  const status = await call('GET', '/api/ai/status');
  assert.equal(status.status, 200);
  assert.equal(status.data.ready, true);
  assert.equal(status.data.provider, 'custom');
  assert.doesNotMatch(JSON.stringify(status.data), /apiKey|Bearer/);

  const assist = await call('POST', '/api/ai/assist', { task: 'hint', question: 'One nudge, please.' });
  assert.equal(assist.status, 200, JSON.stringify(assist.data));
  assert.equal(assist.data.text, 'Routed answer.');
  assert.equal(assist.data.cached, false);

  const invalid = await call('POST', '/api/ai/assist', { task: 'not-a-task', question: 'x' });
  assert.equal(invalid.status, 400);
  assert.match(invalid.data.error, /Unknown ambient task/);

  const noCode = await call('POST', '/api/ai/assist', {
    task: 'hint', question: 'x', context: 'SECRET_CODE', includeCode: false
  });
  assert.equal(noCode.status, 400);
  assert.match(noCode.data.error, /structured context/);

  const cached = await call('POST', '/api/ai/assist', { task: 'hint', question: 'One nudge, please.' });
  assert.equal(cached.data.cached, true);
});
