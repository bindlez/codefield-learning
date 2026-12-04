// Cross-device companion transport.
//
// The local server owns the pairing session and relays messages over SSE. The
// same module is used by the workspace host and by the companion page, so both
// sides speak exactly the same small message vocabulary as the popup bridge.

const BASE = '/api/display-sessions';

async function jsonRequest(path, options = {}) {
  try {
    const response = await fetch(path, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) {
      return {...data, ok: false, status: response.status, error: data.error || 'The display service did not answer.'};
    }
    return data;
  } catch {
    return {ok: false, status: 0, error: 'Could not reach the display service. Check that the local server is running.'};
  }
}

export function readPairing() {
  try {
    const params = new URLSearchParams(location.search);
    return {
      code: String(params.get('pair') || params.get('code') || '').toUpperCase().replace(/[^0-9A-Z]/g, ''),
      sessionId: String(params.get('session') || ''),
      token: location.hash.slice(1)
    };
  } catch {
    return {code: '', sessionId: '', token: ''};
  }
}

export async function createRemoteSession({state, config} = {}) {
  return jsonRequest(BASE, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({state, config})
  });
}

export async function joinRemoteSession(code) {
  return jsonRequest(`${BASE}/join`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({code})
  });
}

export async function bootstrapRemoteSession(sessionId, token) {
  const query = new URLSearchParams({token});
  return jsonRequest(`${BASE}/${encodeURIComponent(sessionId)}/bootstrap?${query}`);
}

// Browser fetches can finish out of order even when they are started in order.
// A serialized queue keeps keystrokes and state in the same order on both
// screens; an 8s abort prevents one stalled request from wedging the stream.
let sendChain = Promise.resolve();

export function sendRemoteMessage(sessionId, token, message, {keepalive = false} = {}) {
  const run = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      return await jsonRequest(`${BASE}/${encodeURIComponent(sessionId)}/message`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({token, message}),
        signal: controller.signal,
        keepalive
      });
    } finally {
      clearTimeout(timer);
    }
  };
  const task = sendChain.then(run);
  sendChain = task.catch(() => {});
  return task;
}

export async function closeRemoteSession(sessionId, token) {
  return jsonRequest(`${BASE}/${encodeURIComponent(sessionId)}/close`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({token}),
    keepalive: true
  });
}

export function connectRemoteEvents({sessionId, token, onMessage, onOpen, onError}) {
  const query = new URLSearchParams({token});
  const source = new EventSource(`${BASE}/${encodeURIComponent(sessionId)}/events?${query}`);
  source.onopen = () => {
    try { onOpen?.(); } catch {}
  };
  source.onmessage = event => {
    let data;
    try { data = JSON.parse(event.data); } catch { return; }
    if (!data || typeof data.type !== 'string') return;
    try { onMessage?.(data); } catch {}
  };
  source.onerror = () => {
    try { onError?.(); } catch {}
  };
  return source;
}
