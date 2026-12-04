import { networkInterfaces } from 'node:os';
import { randomBytes } from 'node:crypto';

// A short-lived relay for a second screen that is not the same browser window.
// Whichever workspace page is active is the host; a phone (or another computer)
// opens the guest page, pairs with a code or link, and exchanges the same
// messages the popup bridge already understands. Code and state never leave the
// local network.

const SESSION_TTL = 6 * 60 * 60 * 1000;
const HOST_OFFLINE_CLOSE = 30 * 60 * 1000;
const MAX_SESSIONS = 80;
const JOIN_WINDOW = 60 * 1000;
const JOIN_LIMIT = 18;
const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_LENGTH = 6;
const sessions = new Map();
const codes = new Map();
const joinAttempts = new Map();
let qrEncoderPromise = null;

const HOST_MESSAGES = new Set([
  'codefield-state',
  'codefield-display-config',
  'codefield-display-detached',
  'codefield-session-closed'
]);
const GUEST_MESSAGES = new Set([
  'codefield-ready',
  'codefield-request-state',
  'codefield-edit',
  'codefield-display-preference',
  'codefield-guest-leaving'
]);

function isLoopbackHostname(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '[::1]';
}

const VIRTUAL_INTERFACE = /vEthernet|WSL|Hyper-V|VirtualBox|VMware|Virtual|Docker|Tailscale|ZeroTier|Hamachi|Loopback|Bluetooth|NPcap|TAP|TUN/i;

function lanScore(name, address) {
  if (VIRTUAL_INTERFACE.test(name)) return -1;
  let score = 0;
  if (/wi-?fi|wlan|wireless/i.test(name)) score += 4;
  else if (/ethernet|eth|en\d/i.test(name)) score += 3;
  if (/^192\.168\./.test(address)) score += 2;
  else if (/^10\./.test(address)) score += 2;
  else if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) score += 1;
  return score;
}

export function lanAddresses() {
  const found = [];
  for (const [name, network] of Object.entries(networkInterfaces())) {
    for (const address of network || []) {
      if (address.family !== 'IPv4' || address.internal) continue;
      found.push({name, address: address.address, score: lanScore(name, address.address)});
    }
  }
  return found
    .filter(item => item.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map(({name, address}) => ({name, address}));
}

function hostnameFromHeader(host) {
  const value = String(host || '').trim();
  if (value.startsWith('[')) {
    const end = value.indexOf(']');
    return end > 1 ? value.slice(1, end).toLowerCase() : '';
  }
  return value.split(':')[0].toLowerCase();
}

function requestOrigin(req) {
  const host = String(req.headers.host || '').trim();
  if (!host) return null;
  const hostname = hostnameFromHeader(host);
  if (!isLoopbackHostname(hostname)) return `http://${host}`;
  // A browser on this computer can only tell us its loopback origin. Point the
  // companion at a real LAN address instead, and suppress the link entirely
  // when this machine has no reachable IPv4 address to offer.
  const candidates = Array.isArray(req.displayAddresses) ? req.displayAddresses : lanAddresses();
  const first = candidates[0];
  const ip = typeof first === 'string' ? first : first?.address;
  return ip ? `http://${ip}:${req.socket.localPort}` : null;
}

function lanReadyFor(req) {
  const bound = process.env.CODEFIELD_BOUND_ADDRESS || '';
  if (bound && isLoopbackHostname(bound)) return false;
  const host = String(req.headers.host || '');
  return !isLoopbackHostname(hostnameFromHeader(host)) || process.env.CODEFIELD_LAN === '1';
}

function loadQrEncoder() {
  qrEncoderPromise ||= import('qrcode').then(module => module.default || module);
  return qrEncoderPromise;
}

function newCode() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    let code = '';
    for (let index = 0; index < CODE_LENGTH; index += 1) {
      code += CODE_ALPHABET[randomBytes(1)[0] % CODE_ALPHABET.length];
    }
    if (!codes.has(code)) return code;
  }
  throw new Error('Could not allocate a pairing code.');
}

function randomToken() {
  return randomBytes(24).toString('base64url');
}

function writeEvent(res, event) {
  if (res.writableEnded || res.destroyed) return;
  try {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  } catch {}
}

function broadcast(session, role, event) {
  const clients = role === 'host' ? session.hostClients : session.guestClients;
  for (const res of [...clients]) writeEvent(res, event);
}

function cleanupSession(session) {
  session.closed = true;
  clearTimeout(session.hostOfflineTimer);
  clearTimeout(session.hostOfflineCloseTimer);
  for (const res of [...session.hostClients, ...session.guestClients]) {
    try { res.end(); } catch {}
  }
  session.hostClients.clear();
  session.guestClients.clear();
  sessions.delete(session.id);
  codes.delete(session.code);
}

function sweep() {
  const now = Date.now();
  for (const session of [...sessions.values()]) {
    if (session.closed || now - session.createdAt > SESSION_TTL) {
      broadcast(session, 'guest', {type: 'codefield-session-closed'});
      broadcast(session, 'host', {type: 'codefield-session-closed'});
      cleanupSession(session);
    }
  }
  for (const [ip, entry] of joinAttempts) {
    if (now - entry.startedAt > JOIN_WINDOW) joinAttempts.delete(ip);
  }
}
setInterval(sweep, 60_000).unref();

function allowJoin(req) {
  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  let entry = joinAttempts.get(ip);
  if (!entry || now - entry.startedAt > JOIN_WINDOW) {
    entry = {startedAt: now, count: 0};
    joinAttempts.set(ip, entry);
  }
  entry.count += 1;
  return entry.count <= JOIN_LIMIT;
}

function findSession(id) {
  const session = sessions.get(String(id || ''));
  if (!session || session.closed) return null;
  return session;
}

function roleFor(session, token) {
  if (!token) return '';
  if (token === session.hostToken) return 'host';
  if (token === session.guestToken) return 'guest';
  return '';
}

function sessionInfo(session, joinUrl, lanReady, qr) {
  return {
    id: session.id,
    code: session.code,
    joinUrl,
    qr,
    lanReady,
    hostOnline: session.hostClients.size > 0,
    guestOnline: session.guestClients.size > 0,
    expiresAt: session.createdAt + SESSION_TTL
  };
}

export async function createDisplaySession(req, body = {}) {
  if (sessions.size >= MAX_SESSIONS) sweep();
  if (sessions.size >= MAX_SESSIONS) {
    return {ok: false, status: 429, error: 'Too many active display pairings. Stop an old pairing and try again.'};
  }
  const code = newCode();
  const session = {
    id: randomBytes(9).toString('hex'),
    code,
    hostToken: randomToken(),
    guestToken: randomToken(),
    hostClients: new Set(),
    guestClients: new Set(),
    state: body.state && typeof body.state === 'object' ? body.state : null,
    config: body.config && typeof body.config === 'object' ? body.config : null,
    createdAt: Date.now(),
    closed: false
  };
  sessions.set(session.id, session);
  codes.set(code, session);
  const lanConfigured = lanReadyFor(req);
  const origin = lanConfigured ? requestOrigin(req) : null;
  const lanReady = Boolean(origin);
  const joinUrl = origin ? `${origin}/app/floating.html?pair=${code}` : null;
  let qr = null;
  if (joinUrl) {
    try {
      const encoder = await loadQrEncoder();
      qr = await encoder.toString(joinUrl, {
        type: 'svg',
        margin: 1,
        width: 240,
        errorCorrectionLevel: 'M',
        color: {dark: '#0b171d', light: '#ffffff'}
      });
    } catch {}
  }
  return {
    ok: true,
    hostToken: session.hostToken,
    ...sessionInfo(session, joinUrl, lanReady, qr),
    hint: lanReady
      ? 'Open the link or scan the code on the other device. Both devices must be on the same network.'
      : lanConfigured
        ? 'LAN mode is on, but Codefield could not find a reachable IPv4 address for this network. Connect Wi-Fi or Ethernet, then pair again.'
        : 'LAN mode is off or the server is bound to this computer only. Restart it with npm run start:lan from a normal terminal, then pair again.'
  };
}

export function joinDisplaySession(req, body = {}) {
  if (!allowJoin(req)) return {ok: false, status: 429, error: 'Too many pairing attempts. Wait a minute and try again.'};
  const code = String(body.code || '').trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
  const session = codes.get(code);
  if (!session || session.closed) {
    return {ok: false, status: 404, error: 'That pairing code is not active. Check the code on the other device.'};
  }
  return {
    ok: true,
    sessionId: session.id,
    guestToken: session.guestToken,
    code: session.code,
    expiresAt: session.createdAt + SESSION_TTL
  };
}

export function bootstrapDisplaySession(session, token) {
  const role = roleFor(session, token);
  if (!role) return {ok: false, status: 403, error: 'This display link is not valid.'};
  return {
    ok: true,
    role,
    state: session.state,
    config: session.config,
    hostOnline: session.hostClients.size > 0,
    guestOnline: session.guestClients.size > 0
  };
}

export function sendDisplayMessage(session, token, message) {
  const role = roleFor(session, token);
  if (!role) return {ok: false, status: 403, error: 'This display link is not valid.'};
  if (!message || typeof message !== 'object' || typeof message.type !== 'string') {
    return {ok: false, status: 400, error: 'Invalid display message.'};
  }
  const allowed = role === 'host' ? HOST_MESSAGES : GUEST_MESSAGES;
  if (!allowed.has(message.type)) {
    return {ok: false, status: 400, error: 'Unsupported display message.'};
  }
  if (role === 'host') {
    if (message.type === 'codefield-state') session.state = message;
    if (message.type === 'codefield-display-config') session.config = message.config;
    broadcast(session, 'guest', message);
  } else {
    // Keep the latest guest edit recoverable even if the host tab is asleep or
    // briefly offline when the guest reloads.
    if (message.type === 'codefield-edit' && session.state && typeof message.code === 'string') {
      session.state = {
        ...session.state,
        code: message.code,
        ...(typeof message.language === 'string' ? {language: message.language} : {})
      };
    }
    if (message.type === 'codefield-display-preference' && session.config && typeof message.surface === 'string') {
      session.config = {...session.config, surface: message.surface};
    }
    broadcast(session, 'host', message);
  }
  return {ok: true};
}

export function closeDisplaySession(session) {
  broadcast(session, 'guest', {type: 'codefield-session-closed'});
  broadcast(session, 'host', {type: 'codefield-session-closed'});
  cleanupSession(session);
  return {ok: true};
}

export function connectDisplaySession(req, res, session, token) {
  const role = roleFor(session, token);
  if (!role) {
    res.writeHead(403, {'Content-Type': 'text/plain; charset=utf-8'}).end('This display link is not valid.');
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  writeEvent(res, {type: 'codefield-session', role, id: session.id, code: session.code});
  const clients = role === 'host' ? session.hostClients : session.guestClients;
  clients.add(res);
  if (role === 'host') {
    clearTimeout(session.hostOfflineTimer);
    clearTimeout(session.hostOfflineCloseTimer);
    session.hostOfflineTimer = 0;
    session.hostOfflineCloseTimer = 0;
    if (session.guestClients.size) broadcast(session, 'host', {type: 'codefield-guest-joined'});
  } else {
    clearTimeout(session.guestOfflineTimer);
    session.guestOfflineTimer = 0;
    broadcast(session, 'host', {type: 'codefield-guest-joined'});
    // A guest that arrives while the host is away must start its bounded
    // reconnect window immediately; waiting for a later host-gone event would
    // leave it waiting forever when the host tab is already closed.
    if (session.hostClients.size === 0) writeEvent(res, {type: 'codefield-host-gone'});
  }
  const ping = setInterval(() => {
    if (res.writableEnded || res.destroyed) return;
    try { res.write(': ping\n\n'); } catch {}
  }, 15_000);
  ping.unref?.();
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearInterval(ping);
    clients.delete(res);
    if (role === 'host' && clients.size === 0 && !session.closed) {
      session.hostOfflineTimer = setTimeout(() => {
        if (clients.size === 0 && !session.closed) broadcast(session, 'guest', {type: 'codefield-host-gone'});
      }, 1400);
      session.hostOfflineTimer.unref?.();
      // A closed host tab must not leave a valid code and a waiting companion
      // for the full six-hour TTL. Reloads and short navigation reconnect well
      // before this window; abandoned sessions are released afterward.
      session.hostOfflineCloseTimer = setTimeout(() => {
        if (clients.size === 0 && !session.closed) closeDisplaySession(session);
      }, HOST_OFFLINE_CLOSE);
      session.hostOfflineCloseTimer.unref?.();
    }
    if (role === 'guest' && clients.size === 0 && !session.closed) {
      session.guestOfflineTimer = setTimeout(() => {
        if (clients.size === 0 && !session.closed) broadcast(session, 'host', {type: 'codefield-guest-left'});
      }, 1400);
      session.guestOfflineTimer.unref?.();
    }
  };
  res.on('close', cleanup);
}

export function findDisplaySession(id) {
  return findSession(id);
}
