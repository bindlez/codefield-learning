import {displayErrorText} from './official-error.js';

// Rust's diagnostic is already the best explanation in the room. This module
// decides when Codefield should show that text unchanged instead of putting a
// second, synthetic explanation on top of it.

const RUST_COMPILER_TEXT = /(?:^|\n)(?:error(?:\[[A-Z]\d{4}\])?:|--> )/m;
function normalized(value) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/^\n+|\n+$/g, '');
}

/**
 * Return the compiler message Codefield should treat as the primary error
 * surface, or null when the normal guided card still belongs in front.
 *
 * This deliberately only matches Rust compiler diagnostics. A Rust panic is a
 * runtime message, not a compiler diagnostic, and keeps the existing guidance.
 */
export function rustCompilerBaseline(result, language = '') {
  if (!result || result.ok === true) return null;
  const lang = String(language || result.language || '').toLowerCase();
  if (lang !== 'rust') return null;
  // A runner can report a nonzero exit at run time and the program itself may
  // write `error:` to stderr. That is not a rustc diagnostic.
  const phase = String(result.phase || result.official?.phase || '').toLowerCase();
  if (phase === 'run') return null;

  const text = normalized(displayErrorText(result));
  if (!text || !RUST_COMPILER_TEXT.test(text)) return null;

  const lines = text.split('\n');
  const errorIndex = lines.findIndex(line => /^error(?:\[[A-Z]\d{4}\])?:/.test(line));
  // A failed run must contain an actual error line. A warning-only stream is
  // not a compiler failure, and its span must not become the error location.
  if (errorIndex < 0) return null;
  const headline = lines[errorIndex];
  const issues = Array.isArray(result.official?.issues) ? result.official.issues : [];
  const primary = issues.find(item => item && item.severity === 'error')
    || issues.find(item => item && item.message)
    || null;
  // The visible block is the source of truth. Start at the first error header
  // so an earlier warning's span cannot become the error location; structured
  // issues are only a fallback when the text has no span.
  const span = lines.slice(errorIndex).join('\n').match(/^\s*-->\s+(.+?):(\d+):(\d+)\s*$/m);
  const file = String(span?.[1] || primary?.file || '');
  const line = span ? Number(span[2]) : (Number.isInteger(primary?.line) ? primary.line : null);
  const column = span ? Number(span[3]) : (Number.isInteger(primary?.column) ? primary.column : null);
  const code = String(headline.match(/^error\[([A-Z]\d{4})\]/)?.[1] || primary?.code || '');
  const location = line
    ? (file ? `${file}:${line}${column ? `:${column}` : ''}` : `line ${line}${column ? `:${column}` : ''}`)
    : '';
  const tool = String(result.official?.tool || result.tool || 'rustc');
  const label = [tool, code, location].filter(Boolean).join(' · ');

  return Object.freeze({
    text,
    tool,
    headline: headline || text.split('\n')[0],
    code,
    file,
    line,
    column,
    location,
    label,
    reference: code ? `https://doc.rust-lang.org/error_codes/${code}.html` : ''
  });
}
