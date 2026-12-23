// Shared execution contract for Codefield runners. Backends return raw results;
// this adapter normalizes status, limits, cancellation and superseded work.
export const DEFAULT_LIMITS = Object.freeze({timeoutMs: 45000, maxOutputChars: 100000});

export const EXECUTION_BACKENDS = Object.freeze({
  javascript: Object.freeze({execution: 'local', destination: 'Browser worker'}),
  ruby: Object.freeze({execution: 'local', destination: 'Browser worker'}),
  python: Object.freeze({execution: 'local', destination: 'Browser worker'}),
  rust: Object.freeze({execution: 'remote', destination: 'Rust Playground'}),
  cpp: Object.freeze({execution: 'remote', destination: 'Compiler Explorer'}),
  csharp: Object.freeze({execution: 'remote', destination: 'Compiler Explorer'}),
  java: Object.freeze({execution: 'remote', destination: 'Compiler Explorer'}),
  crystal: Object.freeze({execution: 'remote', destination: 'Compiler Explorer'})
});

export function backendInfo(language, limits = {}) {
  const backend = EXECUTION_BACKENDS[language];
  if (!backend) return null;
  return {
    language,
    execution: backend.execution,
    destination: backend.destination,
    timeoutMs: limits.timeoutMs ?? DEFAULT_LIMITS.timeoutMs,
    maxOutputChars: limits.maxOutputChars ?? DEFAULT_LIMITS.maxOutputChars
  };
}

export function createExecutionAdapter({
  language,
  execute,
  timeoutMs = DEFAULT_LIMITS.timeoutMs,
  maxOutputChars = DEFAULT_LIMITS.maxOutputChars,
  now = Date.now
} = {}) {
  const info = backendInfo(language, {timeoutMs, maxOutputChars});
  if (!info) throw new Error('Unsupported language: ' + language);
  if (typeof execute !== 'function') throw new TypeError('Execution adapter needs an execute(request, {signal}) backend.');
  if (!(Number.isFinite(timeoutMs) && timeoutMs > 0) || !(Number.isFinite(maxOutputChars) && maxOutputChars > 0)) {
    throw new RangeError('timeoutMs and maxOutputChars must be positive numbers.');
  }
  let sequence = 0;
  let current = null;
  const base = requestId => ({requestId, language, execution: info.execution, destination: info.destination});
  const terminal = (requestId, started, status, error) => ({
    ...base(requestId), status, ok: false, output: '', error, stage: null, truncated: false,
    durationMs: Math.max(0, now() - started)
  });
  const limit = text => {
    const value = typeof text === 'string' ? text : text == null ? '' : String(text);
    return {text: value.slice(0, maxOutputChars), cut: value.length > maxOutputChars};
  };
  function normalize(raw, requestId, started) {
    const ok = raw?.ok === true;
    const stage = raw?.stage === 'compile' ? 'compile' : 'run';
    const output = limit(raw?.output);
    const error = limit(raw?.error ?? raw?.stderr ?? '');
    return {
      ...base(requestId),
      status: ok ? 'success' : stage === 'compile' ? 'compile-error' : 'runtime-error',
      ok,
      output: output.text,
      error: error.text || (ok ? '' : 'Execution failed.'),
      stage,
      truncated: output.cut || error.cut,
      durationMs: Math.max(0, now() - started)
    };
  }
  function settle(entry, result) {
    if (entry.done) return;
    entry.done = true;
    clearTimeout(entry.timer);
    if (entry.external && entry.onAbort) entry.external.removeEventListener('abort', entry.onAbort);
    if (current === entry) current = null;
    if (result.status === 'stale') entry.controller.abort();
    entry.resolve(result);
  }
  function run(request = {}, options = {}) {
    const started = now();
    const requestId = ++sequence;
    if (typeof request?.code !== 'string' || (request.language && request.language !== language)) {
      return Promise.reject(new TypeError(`Execution request for ${language} needs code as a string.`));
    }
    if (current) settle(current, terminal(current.id, current.started, 'stale', 'Superseded by a newer request.'));
    const controller = new AbortController();
    const external = options.signal;
    const payload = {language, code: request.code, requestId, ...(request.source ? {source: request.source} : {})};
    return new Promise(resolve => {
      const entry = {id: requestId, started, controller, external, onAbort: null, timer: null, done: false, resolve};
      current = entry;
      const finish = result => settle(entry, result);
      if (external?.aborted) {
        controller.abort();
        finish(terminal(requestId, started, 'cancelled', 'Execution cancelled.'));
        return;
      }
      entry.timer = setTimeout(() => {
        controller.abort();
        finish(terminal(requestId, started, 'timeout', `Execution timed out after ${timeoutMs} ms.`));
      }, timeoutMs);
      if (external) {
        entry.onAbort = () => {
          controller.abort();
          finish(terminal(requestId, started, 'cancelled', 'Execution cancelled.'));
        };
        external.addEventListener('abort', entry.onAbort, {once: true});
      }
      Promise.resolve()
        .then(() => {
          if (controller.signal.aborted) return undefined;
          return execute(payload, {signal: controller.signal});
        })
        .then(raw => finish(normalize(raw, requestId, started)))
        .catch(error => finish(terminal(requestId, started, 'runtime-error', error?.message || String(error))));
    });
  }
  function cancel() {
    if (!current) return false;
    const entry = current;
    entry.controller.abort();
    settle(entry, terminal(entry.id, entry.started, 'cancelled', 'Execution cancelled.'));
    return true;
  }
  return {info, run, cancel};
}
