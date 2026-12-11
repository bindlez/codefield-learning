import {compilerBaseline} from '../src/compiler-baseline.js';

const clean = (value, limit = 180) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);

function firstIssue(result) {
  // normalizeDiagnostics() keeps the short display fields and intentionally
  // drops compiler codes. The official copy keeps them, so merge both and
  // prefer the record that can label the error (for example CS1525).
  const issues = [
    ...(Array.isArray(result?.diagnostics) ? result.diagnostics : []),
    ...(Array.isArray(result?.official?.issues) ? result.official.issues : [])
  ];
  return issues.find(issue => issue && issue.code && issue.severity !== 'warning')
    || issues.find(issue => issue && issue.severity !== 'warning')
    || issues[0]
    || null;
}

function helpFrom(text) {
  return clean(String(text || '').match(/^\s*help:\s*(.+)$/im)?.[1] || '');
}

function simplifyHeadline(value) {
  return clean(String(value || '')
    .replace(/^.*?\berror(?:\[[^\]]+\]|[A-Z]+\d+)?:\s*/i, '')
    .replace(/^error:\s*/i, ''));
}

/**
 * A compact, polite summary of a compiler failure. This is deliberately
 * derived from the same normalized diagnostics and compiler baseline as the
 * full output: it never invents a second parser or a competing message.
 */
export function compilerToastModel(result, language = '') {
  if (!result || result.ok || result.rubyError) return null;
  const lang = language || result.language || '';
  const baseline = compilerBaseline(result, lang);
  const issue = firstIssue(result);
  const phase = String(result.phase || result.official?.phase || '').toLowerCase();
  const compilerTool = /^(?:rustc|gcc|g\+\+|clang\+?|cc|dotnet|javac|go|crystal)$/i.test(String(result.tool || result.official?.tool || ''));
  const compiled = !/run|runtime/.test(phase) && (Boolean(baseline)
    || /compile|compiler|build/.test(phase)
    || compilerTool);
  // A bare "Compilation failed" has no diagnostic to teach from. Keep the
  // generic sentence out of the toast instead of dressing it up as an error.
  if (!compiled || (!baseline && !issue?.message)) return null;
  const raw = baseline?.headline || issue?.message || result.error || result.stderr;
  const title = simplifyHeadline(raw);
  if (!title) return null;
  const line = Number.isInteger(baseline?.line) ? baseline.line : (Number.isInteger(issue?.line) ? issue.line : null);
  const code = clean(baseline?.code || issue?.code, 24).toUpperCase();
  const tool = clean(baseline?.tool || issue?.tool || result.tool || lang, 30);
  const help = clean(issue?.help || baseline?.help || helpFrom(baseline?.text || result.stderr || result.error), 150);
  const detail = [line ? `line ${line}` : '', code || '', help ? 'Fix: ' + help : ''].filter(Boolean).join(' · ');
  return {title, detail, help, line, column: baseline?.column || issue?.column || null, code, tool, language: lang, raw: baseline?.text || '', count: Array.isArray(result.diagnostics) ? result.diagnostics.length : (result.official?.issues?.length || 1)};
}