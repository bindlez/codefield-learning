// The main Run path is a small state machine:
//
//   queue -> starting -> running -> result | timeout | failure | canceled
//
// Every result is normalized before it reaches history or the UI, and every
// asynchronous callback carries a run id. A late worker message from a previous
// run can therefore never re-enable the button or overwrite a newer result.

import {normalizeRubyError} from './ruby-error.js';

export const RUN_OUTPUT_LIMIT = 200_000;

function text(value, limit = RUN_OUTPUT_LIMIT) {
  if (value === null || value === undefined) return '';
  const source = String(value);
  if (source.length <= limit) return source;
  return source.slice(0, limit) + '\n… output truncated at ' + limit.toLocaleString('en-US') + ' characters.';
}

function errorText(error) {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (typeof error.message === 'string') {
    return [error.name, error.message].filter(Boolean).join(': ');
  }
  try { return String(error); } catch { return 'The program failed.'; }
}

export const DIAGNOSTIC_LIMIT = 20;
const DIAGNOSTIC_TEXT_LIMIT = 400;
const DIAGNOSTIC_FILE_LIMIT = 200;
const DIAGNOSTIC_SEVERITY_LIMIT = 20;

function shortText(value, limit) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length <= limit ? trimmed : trimmed.slice(0, limit) + '…';
}

function positiveInteger(value) {
  return Number.isInteger(value) && value > 0 ? value : null;
}

/**
 * Keep a bounded, display-safe subset of a compiler's structured diagnostics.
 * A malformed entry is dropped rather than passed to the output renderer.
 */
export function normalizeDiagnostics(list) {
  if (!Array.isArray(list)) return [];
  const kept = [];
  for (const entry of list) {
    if (kept.length >= DIAGNOSTIC_LIMIT) break;
    if (!entry || typeof entry !== 'object') continue;
    const message = shortText(entry.message, DIAGNOSTIC_TEXT_LIMIT);
    if (!message) continue;
    kept.push({
      severity: shortText(entry.severity, DIAGNOSTIC_SEVERITY_LIMIT).toLowerCase() || 'error',
      message,
      file: shortText(entry.file, DIAGNOSTIC_FILE_LIMIT),
      line: positiveInteger(entry.line),
      column: positiveInteger(entry.column),
      help: shortText(entry.help, DIAGNOSTIC_TEXT_LIMIT)
    });
  }
  return kept;
}

/**
 * The compact block the run output shows for a failed compile:
 * `main.rs:2:20  error: cannot find value \`missing\` in this scope`
 * followed by the compiler's help line when it gave one.
 */
export function formatDiagnostics(list) {
  if (!Array.isArray(list) || !list.length) return '';
  return list.map(entry => {
    const where = entry.file
      ? entry.file + (entry.line ? ':' + entry.line + (entry.column ? ':' + entry.column : '') : '')
      : (entry.line ? 'line ' + entry.line : '');
    const heading = [where, entry.severity ? entry.severity + ':' : ''].filter(Boolean).join('  ');
    const line = [heading, entry.message].filter(Boolean).join(' ');
    return entry.help ? line + '\n  help: ' + entry.help : line;
  }).join('\n');
}

/**
 * Turn any worker payload into the one result shape the Playground UI reads.
 * A malformed or partial message becomes an honest failed run instead of
 * reaching `undefined` methods or leaving the Run button stuck.
 */
export function normalizeRunResult(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const bounded = (value, alreadyLimited) => {
    const result = text(value);
    if (!alreadyLimited || result.includes('output truncated')) return result;
    return result + '\n… output truncated.';
  };
  const output = bounded(source.output, source.outputLimited === true);
  const stderr = bounded(source.stderr, source.errorLimited === true);
  const failure = errorText(source.error);
  const ok = source.ok === true && !failure;
  const value = source.value === undefined || source.value === null ? '' : String(source.value);
  const type = typeof source.type === 'string' ? source.type : '';
  const methods = Array.isArray(source.methods)
    ? source.methods.filter(method => typeof method === 'string').slice(0, 400)
    : [];
  const observations = Array.isArray(source.observations)
    ? source.observations.filter(entry => entry && typeof entry === 'object').slice(0, 480)
    : null;
  const diagnostics = normalizeDiagnostics(source.diagnostics);
  const result = {
    ok,
    output,
    stderr,
    value,
    type,
    methods,
    ...(source.outputLimited === true ? {outputLimited: true} : {}),
    ...(source.errorLimited === true ? {errorLimited: true} : {}),
    ...(observations ? {observations, observationsLimited: source.observationsLimited === true} : {}),
    ...(diagnostics.length ? {diagnostics} : {}),
    ...(source.cached === true ? {cached: true} : {})
  };
  if (ok) return result;
  const rubyError = normalizeRubyError(source.errorInfo);
  return {
    ...result,
    error: failure || 'The runtime did not return a result.',
    ...(rubyError ? {rubyError} : {})
  };
}

/**
 * One in-flight run only. `begin()` returns a fresh id, `end(id)` only clears
 * the run when it is still current, and `cancel()` invalidates every callback
 * that was waiting on the previous id.
 */
export function createRunGuard() {
  let current = 0;
  let active = false;
  return {
    begin() {
      if (active) return null;
      active = true;
      current += 1;
      return current;
    },
    is(id) {
      return active && id === current;
    },
    end(id) {
      if (!active || id !== current) return false;
      active = false;
      current += 1;
      return true;
    },
    cancel() {
      active = false;
      current += 1;
    },
    get running() {
      return active;
    },
    get id() {
      return active ? current : null;
    }
  };
}
