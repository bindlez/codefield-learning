import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readBookHandoff, writeBookHandoff } from '../app/book-handoff.js';

function memoryStore() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    values
  };
}

test('a handoff is written once and read once from tokenized storage', () => {
  const local = memoryStore();
  const session = memoryStore();
  const written = writeBookHandoff({ language: 'ruby', code: 'puts "ok"' }, { local, session });
  assert.equal(written.target, '_blank');
  assert.ok(written.token);
  assert.equal(local.values.size, 1);
  assert.deepEqual(readBookHandoff(written.token, { local, session }), { language: 'ruby', code: 'puts "ok"' });
  assert.equal(readBookHandoff(written.token, { local, session }), null);
  assert.equal(local.values.size, 0);
});

test('blocked local storage falls back to a same-tab session handoff', () => {
  const blocked = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); }
  };
  const session = memoryStore();
  const written = writeBookHandoff({ code: 'x' }, { local: blocked, session });
  assert.equal(written.target, '_self');
  assert.equal(written.token, '');
  assert.deepEqual(readBookHandoff('', { local: blocked, session }), { code: 'x' });
  assert.equal(readBookHandoff('', { local: blocked, session }), null);
});

test('missing or malformed handoffs return null without leaking data', () => {
  const local = memoryStore();
  const session = memoryStore();
  local.setItem('codefield.book.handoff.token', '{bad json');
  assert.equal(readBookHandoff('token', { local, session }), null);
  assert.equal(readBookHandoff('missing', { local, session }), null);
  assert.equal(local.values.size, 0);
});

test('a missing token never falls back to a stale legacy handoff', () => {
  const local = memoryStore();
  const session = memoryStore();
  session.setItem('codefield.book.handoff', JSON.stringify({code: 'stale'}));
  assert.equal(readBookHandoff('expired-token', { local, session }), null);
  assert.deepEqual(readBookHandoff('', { local, session }), {code: 'stale'});
});