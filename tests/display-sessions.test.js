import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {
  bootstrapDisplaySession,
  closeDisplaySession,
  connectDisplaySession,
  createDisplaySession,
  findDisplaySession,
  joinDisplaySession,
  sendDisplayMessage
} from '../server/display-sessions.js';

function request({host = '192.168.1.20:8766', address = '192.168.1.20', displayAddresses} = {}) {
  return {headers: {host}, socket: {remoteAddress: address, localPort: 8766}, displayAddresses};
}

class MockResponse extends EventEmitter {
  constructor() {
    super();
    this.status = 0;
    this.headers = {};
    this.chunks = [];
    this.writableEnded = false;
    this.destroyed = false;
  }
  writeHead(status, headers = {}) {
    this.status = status;
    this.headers = headers;
    return this;
  }
  write(chunk) {
    this.chunks.push(String(chunk));
    return true;
  }
  end() {
    this.writableEnded = true;
    this.emit('close');
  }
  events() {
    return this.chunks
      .join('')
      .split('\n\n')
      .filter(Boolean)
      .map(block => block.replace(/^data: /, ''))
      .filter(block => !block.startsWith(':'))
      .map(block => JSON.parse(block));
  }
}

function subscribe(session, token) {
  const req = new EventEmitter();
  req.headers = {};
  req.socket = {remoteAddress: '192.168.1.21'};
  const res = new MockResponse();
  connectDisplaySession(req, res, findDisplaySession(session.id), token);
  return res;
}

test('a LAN session pairs with a code, QR and a guest token', async () => {
  const session = await createDisplaySession(request(), {
    state: {type: 'codefield-state', language: 'javascript', code: 'let n = 1;'},
    config: {surface: 'code', theme: 'dark'}
  });
  assert.equal(session.ok, true);
  assert.equal(session.lanReady, true);
  assert.match(session.code, /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
  assert.match(session.joinUrl, new RegExp(`^http://192\\.168\\.1\\.20:8766/app/floating\\.html\\?pair=${session.code}$`));
  assert.match(session.qr, /^<svg/);
  assert.match(session.qr, /<svg/);

  const joined = joinDisplaySession(request({address: '192.168.1.21'}), {code: ` ${session.code.toLowerCase()} `});
  assert.equal(joined.ok, true);
  assert.equal(joined.sessionId, session.id);
  assert.equal(joined.guestToken.length > 20, true);
  assert.notEqual(joined.guestToken, session.hostToken);

  const boot = bootstrapDisplaySession(findDisplaySession(session.id), joined.guestToken);
  assert.equal(boot.ok, true);
  assert.equal(boot.role, 'guest');
  assert.equal(boot.state.code, 'let n = 1;');
  assert.equal(boot.config.surface, 'code');
});

test('messages are role-limited and relayed to the other screen', async () => {
  const session = await createDisplaySession(request(), {state: {type: 'codefield-state', language: 'javascript', code: 'start'}});
  const joined = joinDisplaySession(request({address: '192.168.1.22'}), {code: session.code});
  const hostStream = subscribe(session, session.hostToken);
  const guestStream = subscribe(session, joined.guestToken);

  const internal = findDisplaySession(session.id);
  assert.equal(sendDisplayMessage(internal, joined.guestToken, {type: 'codefield-edit', language: 'javascript', code: 'const x = 2;'}).ok, true);
  assert.equal(hostStream.events().at(-1).code, 'const x = 2;');
  assert.equal(bootstrapDisplaySession(internal, joined.guestToken).state.code, 'const x = 2;');
  assert.equal(sendDisplayMessage(internal, joined.guestToken, {type: 'codefield-state', code: 'nope'}).ok, false);
  assert.equal(sendDisplayMessage(internal, 'bad-token', {type: 'codefield-edit'}).ok, false);
  assert.equal(sendDisplayMessage(internal, session.hostToken, {type: 'codefield-state', language: 'python', code: 'x = 2'}).ok, true);
  assert.equal(guestStream.events().at(-1).language, 'python');
  assert.equal(bootstrapDisplaySession(internal, joined.guestToken).state.language, 'python');
  assert.equal(sendDisplayMessage(internal, session.hostToken, {type: 'not-a-message'}).status, 400);
});

test('bootstrap rejects a token that is not part of the session', async () => {
  const session = await createDisplaySession(request(), {});
  const result = bootstrapDisplaySession(findDisplaySession(session.id), 'not-a-real-token');
  assert.equal(result.ok, false);
  assert.equal(result.status, 403);
});

test('a guest joining while the host is away is told to start its reconnect window', async () => {
  const session = await createDisplaySession(request(), {state: {type: 'codefield-state', code: 'old'}});
  const joined = joinDisplaySession(request({address: '192.168.1.25'}), {code: session.code});
  const guestStream = subscribe(session, joined.guestToken);
  const events = guestStream.events();
  assert.equal(events[0].type, 'codefield-session');
  assert.ok(events.some(event => event.type === 'codefield-host-gone'));
  assert.equal(bootstrapDisplaySession(findDisplaySession(session.id), joined.guestToken).hostOnline, false);

  subscribe(session, session.hostToken);
  assert.equal(bootstrapDisplaySession(findDisplaySession(session.id), joined.guestToken).hostOnline, true);
  closeDisplaySession(findDisplaySession(session.id));
});

test('closing a session notifies both streams and removes the code', async () => {
  const session = await createDisplaySession(request(), {});
  const hostStream = subscribe(session, session.hostToken);
  const guestStream = subscribe(session, joinDisplaySession(request({address: '192.168.1.23'}), {code: session.code}).guestToken);
  closeDisplaySession(findDisplaySession(session.id));
  assert.equal(hostStream.events().at(-1).type, 'codefield-session-closed');
  assert.equal(guestStream.events().at(-1).type, 'codefield-session-closed');
  assert.equal(findDisplaySession(session.id), null);
  assert.equal(joinDisplaySession(request({address: '192.168.1.24'}), {code: session.code}).ok, false);
});

test('a loopback session explains how to turn on LAN mode instead of publishing a dead link', async () => {
  const previous = process.env.CODEFIELD_LAN;
  const previousBound = process.env.CODEFIELD_BOUND_ADDRESS;
  delete process.env.CODEFIELD_LAN;
  delete process.env.CODEFIELD_BOUND_ADDRESS;
  try {
    const session = await createDisplaySession(request({host: '127.0.0.1:8766', address: '127.0.0.1'}), {});
    assert.equal(session.lanReady, false);
    assert.equal(session.joinUrl, null);
    assert.equal(session.qr, null);
    assert.match(session.hint, /start:lan/);
  } finally {
    if (previous === undefined) delete process.env.CODEFIELD_LAN;
    else process.env.CODEFIELD_LAN = previous;
    if (previousBound === undefined) delete process.env.CODEFIELD_BOUND_ADDRESS;
    else process.env.CODEFIELD_BOUND_ADDRESS = previousBound;
  }
});

test('an IPv6 loopback request is rebuilt around a reachable IPv4 address', async () => {
  const previous = process.env.CODEFIELD_LAN;
  const previousBound = process.env.CODEFIELD_BOUND_ADDRESS;
  process.env.CODEFIELD_LAN = '1';
  delete process.env.CODEFIELD_BOUND_ADDRESS;
  try {
    const session = await createDisplaySession(request({
      host: '[::1]:8766',
      address: '::1',
      displayAddresses: ['10.9.8.7']
    }), {});
    assert.equal(session.lanReady, true);
    assert.match(session.joinUrl, /^http:\/\/10\.9\.8\.7:8766\/app\/floating\.html\?pair=/);
    assert.doesNotMatch(session.joinUrl, /::1/);
  } finally {
    if (previous === undefined) delete process.env.CODEFIELD_LAN;
    else process.env.CODEFIELD_LAN = previous;
    if (previousBound === undefined) delete process.env.CODEFIELD_BOUND_ADDRESS;
    else process.env.CODEFIELD_BOUND_ADDRESS = previousBound;
  }
});

test('LAN mode without a reachable IPv4 address does not advertise a dead link', async () => {
  const previous = process.env.CODEFIELD_LAN;
  const previousBound = process.env.CODEFIELD_BOUND_ADDRESS;
  process.env.CODEFIELD_LAN = '1';
  delete process.env.CODEFIELD_BOUND_ADDRESS;
  try {
    const session = await createDisplaySession(request({
      host: '127.0.0.1:8766',
      address: '127.0.0.1',
      displayAddresses: []
    }), {});
    assert.equal(session.lanReady, false);
    assert.equal(session.joinUrl, null);
    assert.equal(session.qr, null);
    assert.match(session.hint, /reachable IPv4/);
  } finally {
    if (previous === undefined) delete process.env.CODEFIELD_LAN;
    else process.env.CODEFIELD_LAN = previous;
    if (previousBound === undefined) delete process.env.CODEFIELD_BOUND_ADDRESS;
    else process.env.CODEFIELD_BOUND_ADDRESS = previousBound;
  }
});

test('a launcher that forces loopback does not advertise an unreachable LAN link', async () => {
  const previous = process.env.CODEFIELD_BOUND_ADDRESS;
  process.env.CODEFIELD_BOUND_ADDRESS = '127.0.0.1';
  try {
    const session = await createDisplaySession(request({host: '192.168.1.20:8766', address: '192.168.1.20'}), {});
    assert.equal(session.lanReady, false);
    assert.equal(session.joinUrl, null);
    assert.equal(session.qr, null);
  } finally {
    if (previous === undefined) delete process.env.CODEFIELD_BOUND_ADDRESS;
    else process.env.CODEFIELD_BOUND_ADDRESS = previous;
  }
});
