// Browser client for the local compiler provider.
//
// The static app works without this module's server. A failed probe or a
// missing toolchain returns null so the caller can use the existing remote
// provider without showing a second error.

const CAPABILITIES_PATH = '/api/execution/capabilities';
const RUN_PATH = '/api/execution/run';
const CAPABILITY_TTL = 60_000;
const CAPABILITY_FAILURE_TTL = 10_000;
const CAPABILITY_TIMEOUT = 1200;
const LOCAL_LANGUAGES = new Set(['rust', 'c', 'cpp', 'go']);

let cachedProviders = null;
let cachedAt = 0;
let cachedFailed = false;
let pendingProviders = null;

function cancelled() {
  return { ok: false, error: 'Cancelled.', output: '', stderr: '' };
}

async function fetchWithTimeout(url, options = {}, timeout = CAPABILITY_TIMEOUT) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abort);
  }
}

/**
 * A failed probe is cached only briefly. Starting the local server after the
 * page has loaded should work on the next run, not after a full minute.
 */
export async function localExecutionProviders({ signal } = {}) {
  const ttl = cachedFailed ? CAPABILITY_FAILURE_TTL : CAPABILITY_TTL;
  if (cachedProviders && Date.now() - cachedAt < ttl) return cachedProviders;
  if (pendingProviders) return pendingProviders;
  pendingProviders = (async () => {
    try {
      const response = await fetchWithTimeout(CAPABILITIES_PATH, {
        headers: { Accept: 'application/json' },
        signal
      });
      if (!response.ok) throw new Error('Local execution is unavailable.');
      const data = await response.json();
      if (!Array.isArray(data?.providers)) throw new Error('Local execution returned an invalid capability list.');
      cachedProviders = data.providers.filter(provider => provider && typeof provider.language === 'string');
      cachedAt = Date.now();
      cachedFailed = false;
      return cachedProviders;
    } catch {
      cachedProviders = [];
      cachedAt = Date.now();
      cachedFailed = true;
      return cachedProviders;
    } finally {
      pendingProviders = null;
    }
  })();
  return pendingProviders;
}

function runMetadata(data) {
  if (!data || typeof data !== 'object') return {};
  return {
    ...(typeof data.cached === 'boolean' ? { cached: data.cached } : {}),
    ...(Number.isFinite(data.compileMs) ? { compileMs: data.compileMs } : {})
  };
}

function normalized(data) {
  const stderr = String(data?.stderr || '').trim();
  const output = String(data?.output || '');
  const diagnostics = Array.isArray(data?.diagnostics) ? data.diagnostics : [];
  const metadata = runMetadata(data);
  if (data?.ok !== true) {
    return {
      ok: false,
      output,
      stderr: '',
      error: stderr || String(data?.error || 'Local execution failed.'),
      diagnostics,
      provider: 'local',
      phase: data?.phase || '',
      ...metadata,
      ...(data?.errorLimited ? { errorLimited: true } : {})
    };
  }
  return {
    ok: true,
    output,
    stderr,
    error: '',
    value: 'Program finished',
    diagnostics,
    provider: 'local',
    phase: data?.phase || 'run',
    ...metadata,
    ...(data?.outputLimited ? { outputLimited: true } : {})
  };
}

/**
 * Run through the local server when this browser is talking to the local
 * Codefield server and the requested compiler is installed. Returns null when
 * the caller should use its existing provider instead: a static build with no
 * server, an old server without the route, or a toolchain that is missing.
 */
export async function runLocalProgram(language, code, { signal } = {}) {
  if (!LOCAL_LANGUAGES.has(language)) return null;
  const providers = await localExecutionProviders({ signal });
  if (signal?.aborted) return cancelled();
  if (!providers.some(provider => provider.language === language)) return null;

  let response;
  try {
    response = await fetch(RUN_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ language, code }),
      signal
    });
  } catch {
    return signal?.aborted ? cancelled() : null;
  }

  if ([403, 404, 405, 501].includes(response.status)) return null;
  if (response.status >= 500) return null;

  let data;
  try {
    data = await response.json();
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  if (data.unavailable) return null;
  if (!response.ok) {
    return {
      ok: false,
      output: '',
      stderr: '',
      error: String(data.error || 'Local execution failed.'),
      diagnostics: Array.isArray(data.diagnostics) ? data.diagnostics : [],
      ...runMetadata(data)
    };
  }
  // A response the client cannot read is treated like a missing route, so the
  // remote provider still gets a chance to run the program.
  if (typeof data.ok !== 'boolean') return null;
  return normalized(data);
}
