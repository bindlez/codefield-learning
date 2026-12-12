import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {handleApi} from '../server/api.js';
import {resetAccountStoreForTests} from '../server/account.js';
import {
  draftsFromItems,
  emptySyncState,
  mergeServerItems,
  pendingCount,
  pendingItems,
  readSyncState,
  reconcileServerItems,
  saveLocalItem,
  seedDraft,
  seedVersions,
  versionsFromItems,
  VERSIONS_KEY,
  writeSyncState
} from '../app/account-sync-core.js';

function request(method, body = null, {cookie = '', address = '127.0.0.1'} = {}) {
  const stream = Readable.from(body == null ? [] : [Buffer.from(JSON.stringify(body))]);
  stream.method = method;
  stream.headers = cookie ? {cookie} : {};
  stream.socket = {remoteAddress: address};
  return stream;
}

function response() {
  return {
    destroyed: false,
    writableEnded: false,
    status: 0,
    headers: {},
    body: '',
    writeHead(status, headers = {}) {
      this.status = status;
      Object.assign(this.headers, headers);
    },
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    end(chunk) {
      if (chunk) this.body += chunk;
      this.writableEnded = true;
    }
  };
}

async function call(method, path, body = null, options = {}) {
  const res = response();
  await handleApi(request(method, body, options), res, new URL(path, 'http://127.0.0.1'));
  let data = null;
  try { data = res.body ? JSON.parse(res.body) : null; } catch {}
  return {status: res.status, headers: res.headers, data};
}

function sessionCookie(headers) {
  return String(headers['set-cookie'] || '').split(';')[0];
}

test('local-first queue preserves newer per-item edits through pull, push and offline state', () => {
  const state = emptySyncState();
  saveLocalItem(state, 'playground.draft.ruby', 'first', 100);
  saveLocalItem(state, 'playground.draft.ruby', 'second', 99);
  assert.equal(pendingCount(state), 1);
  assert.equal(pendingItems(state)[0].value, 'second');
  assert.ok(pendingItems(state)[0].updatedAt > 100);

  assert.ok(saveLocalItem(state, 'playground.draft.python', 'print(1)', 150));
  const storage = new Map();
  writeSyncState({setItem: (key, value) => storage.set(key, value), getItem: key => storage.get(key) || null}, state);
  const restored = readSyncState({getItem: key => storage.get(key) || null});
  assert.equal(pendingCount(restored), 2);

  const appliedOlder = mergeServerItems(restored, [
    {key: 'playground.draft.ruby', value: 'server older', updatedAt: 100}
  ]);
  assert.equal(appliedOlder.length, 0);
  assert.equal(restored.items['playground.draft.ruby'].value, 'second');

  const appliedNewer = mergeServerItems(restored, [
    {key: 'playground.draft.ruby', value: 'server newer', updatedAt: 500},
    {key: 'playground.versions', value: '[]', updatedAt: 500}
  ]);
  assert.deepEqual(appliedNewer.sort(), ['playground.draft.ruby', 'playground.versions']);
  assert.equal(restored.items['playground.draft.ruby'].value, 'server newer');
  assert.equal(restored.queue.includes('playground.draft.ruby'), false);
  assert.equal(restored.queue.includes('playground.draft.python'), true);
});

test('push reconciliation never drops a local edit that is newer than the response', () => {
  const state = emptySyncState();
  saveLocalItem(state, 'playground.draft.ruby', 'local', 300);
  const applied = reconcileServerItems(state, [
    {key: 'playground.draft.ruby', value: 'old server', updatedAt: 200}
  ]);
  assert.equal(applied.length, 0);
  assert.equal(state.items['playground.draft.ruby'].value, 'local');
  assert.equal(pendingCount(state), 1);

  reconcileServerItems(state, [
    {key: 'playground.draft.ruby', value: 'accepted', updatedAt: 301}
  ]);
  assert.equal(state.items['playground.draft.ruby'].value, 'accepted');
  assert.equal(pendingCount(state), 0);
});

test('seed, draft and version item helpers keep the sync boundary small', () => {
  const state = emptySyncState();
  const versions = [{id: 'v1', name: 'First', language: 'ruby', code: 'puts 1', createdAt: '2026-01-01T00:00:00.000Z'}];
  assert.equal(seedVersions(state, versions), true);
  assert.equal(seedVersions(state, versions), false);
  assert.equal(pendingCount(state), 1);
  assert.deepEqual(versionsFromItems(state.items), versions);
  saveLocalItem(state, 'playground.draft.ruby', 'puts 2', 100);
  assert.deepEqual(draftsFromItems(state.items), {ruby: 'puts 2'});
  assert.equal(Object.keys(state.items).length, 2);

  const seededDraft = emptySyncState();
  assert.equal(seedDraft(seededDraft, 'ruby', 'starter', 'starter'), false);
  assert.equal(seedDraft(seededDraft, 'ruby', 'puts 3', 'starter'), true);
  assert.equal(seedDraft(seededDraft, 'ruby', 'puts 3', 'starter'), false);
  assert.equal(seedDraft(seededDraft, 'ruby', 'puts 4', 'starter'), true);
  assert.deepEqual(draftsFromItems(seededDraft.items), {ruby: 'puts 4'});
});

test('first account connection merges version histories instead of losing either side', () => {
  const state = emptySyncState();
  state.pendingBaseline = true;
  const local = [{
    id: 'local-version', name: 'Local', language: 'ruby', code: 'puts :local',
    createdAt: '2026-01-02T00:00:00.000Z'
  }];
  const remote = [{
    id: 'remote-version', name: 'Remote', language: 'ruby', code: 'puts :remote',
    createdAt: '2026-01-01T00:00:00.000Z'
  }];
  assert.equal(seedVersions(state, local), true);
  const applied = mergeServerItems(state, [{
    key: VERSIONS_KEY, value: JSON.stringify(remote), updatedAt: 1
  }], 500);
  assert.equal(applied.includes(VERSIONS_KEY), true);
  assert.deepEqual(
    versionsFromItems(state.items).map(version => version.id).sort(),
    ['local-version', 'remote-version']
  );
  assert.equal(state.queue.includes(VERSIONS_KEY), true);
  assert.ok(state.items[VERSIONS_KEY].updatedAt > 1);

  state.pendingBaseline = false;
  mergeServerItems(state, [{
    key: VERSIONS_KEY, value: JSON.stringify([remote[0]]), updatedAt: 9999
  }], 10_000);
  assert.deepEqual(versionsFromItems(state.items).map(version => version.id), ['remote-version']);
  assert.equal(state.queue.includes(VERSIONS_KEY), false);
});

test('the account API signs in, syncs per item, isolates accounts and signs out', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'codefield-account-'));
  const previous = {
    dir: process.env.CODEFIELD_ACCOUNT_DIR,
    dev: process.env.CODEFIELD_SIGNIN_DEV,
    webhook: process.env.CODEFIELD_SIGNIN_WEBHOOK,
    allowHttp: process.env.CODEFIELD_SIGNIN_WEBHOOK_ALLOW_HTTP
  };
  process.env.CODEFIELD_ACCOUNT_DIR = directory;
  process.env.CODEFIELD_SIGNIN_DEV = '1';
  delete process.env.CODEFIELD_SIGNIN_WEBHOOK;
  delete process.env.CODEFIELD_SIGNIN_WEBHOOK_ALLOW_HTTP;
  resetAccountStoreForTests();
  t.after(async () => {
    resetAccountStoreForTests();
    for (const [key, value] of [
      ['CODEFIELD_ACCOUNT_DIR', previous.dir],
      ['CODEFIELD_SIGNIN_DEV', previous.dev],
      ['CODEFIELD_SIGNIN_WEBHOOK', previous.webhook],
      ['CODEFIELD_SIGNIN_WEBHOOK_ALLOW_HTTP', previous.allowHttp]
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(directory, {recursive: true, force: true});
  });

  const anonymous = await call('GET', '/api/account');
  assert.equal(anonymous.status, 200);
  assert.equal(anonymous.data.account, null);
  assert.equal((await call('GET', '/api/sync')).status, 401);

  const start = await call('POST', '/api/account/code', {email: 'Learner@Example.com'});
  assert.equal(start.status, 200, JSON.stringify(start.data));
  assert.equal(start.data.delivery, 'console');
  assert.match(start.data.devCode, /^\d{6}$/);

  const wrong = start.data.devCode === '000000' ? '111111' : '000000';
  assert.equal((await call('POST', '/api/account/session', {email: 'learner@example.com', code: wrong})).status, 400);

  const verified = await call('POST', '/api/account/session', {email: 'learner@example.com', code: start.data.devCode});
  assert.equal(verified.status, 200, JSON.stringify(verified.data));
  assert.equal(verified.data.account.email, 'learner@example.com');
  const cookie = sessionCookie(verified.headers);
  const accountId = verified.data.account.id;
  assert.match(String(verified.headers['set-cookie']), /HttpOnly/);
  assert.match(String(verified.headers['set-cookie']), /SameSite=Lax/);
  assert.match(cookie, /^codefield_session=/);

  const me = await call('GET', '/api/account', null, {cookie});
  assert.equal(me.data.account.email, 'learner@example.com');

  const firstPush = await call('POST', '/api/sync', {
    accountId,
    items: [{key: 'playground.draft.ruby', value: 'puts 1', updatedAt: 1000}]
  }, {cookie});
  assert.equal(firstPush.status, 200, JSON.stringify(firstPush.data));
  assert.equal(firstPush.data.accountId, accountId);
  assert.deepEqual(firstPush.data.accepted, ['playground.draft.ruby']);
  assert.equal(firstPush.data.items[0].value, 'puts 1');

  const missingContext = await call('POST', '/api/sync', {items: []}, {cookie});
  assert.equal(missingContext.status, 400);

  const olderPush = await call('POST', '/api/sync', {
    accountId,
    items: [{key: 'playground.draft.ruby', value: 'older', updatedAt: 999}]
  }, {cookie});
  assert.equal(olderPush.status, 200);
  assert.deepEqual(olderPush.data.accepted, []);
  assert.equal(olderPush.data.items[0].value, 'puts 1');

  const newerPush = await call('POST', '/api/sync', {
    accountId,
    items: [
      {key: 'playground.draft.ruby', value: 'puts 2', updatedAt: 1001},
      {key: 'playground.draft.python', value: 'print(2)', updatedAt: 1002}
    ]
  }, {cookie});
  assert.equal(newerPush.data.accepted.length, 2);
  const pulled = await call('GET', `/api/sync?accountId=${encodeURIComponent(accountId)}`, null, {cookie});
  assert.equal(pulled.data.accountId, accountId);
  assert.equal(pulled.data.items.length, 2);
  assert.equal(pulled.data.items.find(item => item.key === 'playground.draft.ruby').value, 'puts 2');

  const secondStart = await call('POST', '/api/account/code', {email: 'other@example.com'});
  assert.equal(secondStart.status, 200, JSON.stringify(secondStart.data));
  const secondVerified = await call('POST', '/api/account/session', {email: 'other@example.com', code: secondStart.data.devCode});
  assert.equal(secondVerified.status, 200);
  const secondCookie = sessionCookie(secondVerified.headers);
  const secondAccountId = secondVerified.data.account.id;
  const otherPull = await call('GET', `/api/sync?accountId=${encodeURIComponent(secondAccountId)}`, null, {cookie: secondCookie});
  assert.equal(otherPull.data.accountId, secondAccountId);
  assert.deepEqual(otherPull.data.items, []);

  const crossPull = await call('GET', `/api/sync?accountId=${encodeURIComponent(accountId)}`, null, {cookie: secondCookie});
  assert.equal(crossPull.status, 409);
  const crossPush = await call('POST', '/api/sync', {
    accountId,
    items: [{key: 'playground.draft.ruby', value: 'not mine', updatedAt: 2000}]
  }, {cookie: secondCookie});
  assert.equal(crossPush.status, 409);
  const otherAfterCrossPush = await call('GET', `/api/sync?accountId=${encodeURIComponent(secondAccountId)}`, null, {cookie: secondCookie});
  assert.deepEqual(otherAfterCrossPush.data.items, []);

  const signedOut = await call('DELETE', '/api/account/session', null, {cookie});
  assert.equal(signedOut.status, 200);
  assert.match(String(signedOut.headers['set-cookie']), /Max-Age=0/);
  assert.equal((await call('GET', `/api/sync?accountId=${encodeURIComponent(accountId)}`, null, {cookie})).status, 401);
  assert.equal((await call('GET', '/api/account', null, {cookie})).data.account, null);
});

test('email delivery uses a configured webhook and never returns the code in the response', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'codefield-email-'));
  const previous = {
    dir: process.env.CODEFIELD_ACCOUNT_DIR,
    dev: process.env.CODEFIELD_SIGNIN_DEV,
    webhook: process.env.CODEFIELD_SIGNIN_WEBHOOK,
    allowHttp: process.env.CODEFIELD_SIGNIN_WEBHOOK_ALLOW_HTTP
  };
  let delivered = null;
  const receiver = createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      delivered = JSON.parse(body);
      res.writeHead(204).end();
    });
  });
  receiver.listen(0, '127.0.0.1');
  await once(receiver, 'listening');
  const port = receiver.address().port;
  process.env.CODEFIELD_ACCOUNT_DIR = directory;
  delete process.env.CODEFIELD_SIGNIN_DEV;
  process.env.CODEFIELD_SIGNIN_WEBHOOK = `http://127.0.0.1:${port}/deliver`;
  process.env.CODEFIELD_SIGNIN_WEBHOOK_ALLOW_HTTP = '1';
  resetAccountStoreForTests();
  t.after(async () => {
    receiver.close();
    resetAccountStoreForTests();
    for (const [key, value] of [
      ['CODEFIELD_ACCOUNT_DIR', previous.dir],
      ['CODEFIELD_SIGNIN_DEV', previous.dev],
      ['CODEFIELD_SIGNIN_WEBHOOK', previous.webhook],
      ['CODEFIELD_SIGNIN_WEBHOOK_ALLOW_HTTP', previous.allowHttp]
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(directory, {recursive: true, force: true});
  });

  const start = await call('POST', '/api/account/code', {email: 'webhook@example.com'});
  assert.equal(start.status, 200, JSON.stringify(start.data));
  assert.equal(start.data.delivery, 'email');
  assert.equal(Object.hasOwn(start.data, 'devCode'), false);
  assert.equal(delivered.to, 'webhook@example.com');
  assert.match(delivered.text, /Your Codefield sign-in code is \d{6}\./);
  const code = delivered.text.match(/\b\d{6}\b/)?.[0];
  assert.match(code, /^\d{6}$/);

  const verified = await call('POST', '/api/account/session', {email: 'webhook@example.com', code});
  assert.equal(verified.status, 200, JSON.stringify(verified.data));
});
