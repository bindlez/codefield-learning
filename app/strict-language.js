// Opt-in strict review for every language in the workspace.
//
// The compiler/runtime remains the authority. This adapter turns the
// conservative Codefield smart-error rules into a small, stable, rustc-style
// diagnostic shape that the UI can render without parsing prose.
import { analyzeCode, normalizeSmartLanguage } from '../src/smart-errors.js';

export const STRICT_LANGUAGES = [
  'javascript', 'python', 'ruby', 'rust', 'go', 'c', 'cpp', 'csharp', 'java', 'crystal', 'elixir'
];

export const STRICT_FINDING_LIMIT = 8;

const LANGUAGE_SET = new Set(STRICT_LANGUAGES);
const SEVERITIES = new Set(['error', 'warning', 'note']);
const SEVERITY_NAMES = Object.freeze({ safety: 'error', strict: 'warning', style: 'note' });

function severityFor(value) {
  return SEVERITY_NAMES[value] || 'note';
}

function toFinding(item) {
  const severity = severityFor(item?.severity);
  return {
    code: item?.code || 'CF-S00',
    rule: item?.rule || '',
    severity,
    line: Number.isInteger(item?.line) && item.line > 0 ? item.line : 1,
    column: Number.isInteger(item?.column) && item.column > 0 ? item.column : 1,
    title: item?.title || item?.message || 'Strict review note',
    message: item?.message || item?.title || '',
    help: item?.fix || item?.help || '',
    learn: item?.learn || '',
    sourceLine: String(item?.sourceLine || '')
  };
}

function summarize(findings) {
  return {
    errors: findings.filter(item => item.severity === 'error').length,
    warnings: findings.filter(item => item.severity === 'warning').length,
    notes: findings.filter(item => item.severity === 'note').length
  };
}

/**
 * Analyze code with the opt-in strict review.
 *
 * @param {{code?: string, language?: string}} input
 * @returns {{
 *   language: string,
 *   findings: object[],
 *   summary: {errors: number, warnings: number, notes: number},
 *   total: number,
 *   truncated: boolean,
 *   limited: boolean,
 *   checkedLines: number
 * }}
 */
export function analyzeStrictLanguage({ code = '', language = '' } = {}) {
  const normalized = normalizeSmartLanguage(language);
  if (!LANGUAGE_SET.has(normalized)) {
    return {
      language: normalized,
      findings: [],
      summary: { errors: 0, warnings: 0, notes: 0 },
      total: 0,
      truncated: false,
      limited: false,
      checkedLines: 0
    };
  }

  const analyzed = analyzeCode({ code, language: normalized });
  const all = (analyzed.findings || []).map(toFinding);
  const findings = all.slice(0, STRICT_FINDING_LIMIT);
  const total = Math.max(all.length, Number(analyzed.total) || 0);

  return {
    language: normalized,
    findings,
    summary: summarize(findings),
    total,
    truncated: total > findings.length,
    limited: Boolean(analyzed.limited),
    checkedLines: Number(analyzed.checkedLines) || 0
  };
}

/**
 * Render one finding in the compact shape used by rustc and by our inline
 * review panel. Keep this deterministic so a finding can be copied or tested.
 */
export function formatStrictDiagnostic(finding = {}) {
  const severity = SEVERITIES.has(finding.severity) ? finding.severity : 'note';
  const code = finding.code || 'CF-S00';
  const title = finding.title || finding.message || 'Strict review note';
  const line = Number.isInteger(finding.line) && finding.line > 0 ? finding.line : 1;
  const column = Number.isInteger(finding.column) && finding.column > 0 ? finding.column : 1;
  const header = `${severity}[${code}]: ${title}`;
  const location = ` --> line ${line}:${column}`;
  const source = finding.sourceLine
    ? `${String(line).padStart(4)} | ${finding.sourceLine}`
    : '';
  const help = finding.help ? `  = help: ${finding.help}` : '';
  return [header, location, source, help].filter(Boolean).join('\n');
}
