// The "big brother" layer beside a standard compiler/runtime error. It never
// contradicts or replaces the language's message: it adds the local strict
// observations that matter at the same place, then points at the full review.

import {analyzeCode, smartSeverityLabel, strictFindingsNear} from '../src/smart-errors.js';

export function strictErrorFindingsFor({code = '', language = '', line = null, within = 2, limit = 2} = {}) {
  if (String(language || '').toLowerCase() !== 'rust') return [];
  // A linker/toolchain failure has no source span. Do not invent one by
  // showing unrelated findings from elsewhere in the file.
  if (!Number.isInteger(line) || line < 1) return [];
  const result = analyzeCode({code, language: 'rust'});
  // Beside a standard error, only notes near the span are relevant. Do not
  // turn an unrelated warning elsewhere in the file into a second diagnosis.
  return strictFindingsNear(result.findings, line, {within, limit, fallback: false});
}

function item(finding, handlers) {
  const row = document.createElement('li');
  row.className = 'strict-error-item';
  row.dataset.severity = finding.severity || 'style';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'strict-error-finding';
  const code = document.createElement('span');
  code.className = 'strict-error-code';
  code.textContent = finding.code;
  const line = document.createElement('span');
  line.className = 'strict-error-line';
  line.textContent = 'line ' + finding.line;
  const title = document.createElement('span');
  title.className = 'strict-error-title';
  title.textContent = finding.title || finding.message || 'Strict review note';
  button.append(code, line, title);
  if (handlers.onGoToLine) {
    button.onclick = () => handlers.onGoToLine(finding.line);
  } else {
    button.disabled = true;
  }
  row.append(button);
  return row;
}

export function renderStrictErrorLayer(findings, handlers = {}) {
  if (!Array.isArray(findings) || !findings.length) return null;
  const section = document.createElement('section');
  section.className = 'strict-error-layer';
  section.setAttribute('aria-label', 'Codefield strict review');

  const head = document.createElement('div');
  head.className = 'strict-error-head';
  const kicker = document.createElement('span');
  kicker.className = 'strict-error-kicker';
  kicker.textContent = 'BIG BROTHER';
  const label = document.createElement('span');
  label.className = 'strict-error-label';
  label.textContent = 'Strict review also sees';
  head.append(kicker, label);

  const note = document.createElement('p');
  note.className = 'strict-error-note';
  note.textContent = 'The Rust message is the authority. These checks are extra habits to inspect before you run again.';

  const list = document.createElement('ul');
  list.className = 'strict-error-list';
  for (const finding of findings) list.append(item(finding, handlers));

  const foot = document.createElement('div');
  foot.className = 'strict-error-foot';
  const severity = findings.some(finding => finding.severity === 'safety')
    ? 'safety'
    : findings.some(finding => finding.severity === 'strict') ? 'strict' : 'style';
  const badge = document.createElement('span');
  badge.className = 'strict-error-severity';
  badge.dataset.severity = severity;
  badge.textContent = smartSeverityLabel(severity);
  foot.append(badge);
  if (handlers.onOpen) {
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'strict-error-open';
    open.textContent = 'Open strict review';
    open.onclick = handlers.onOpen;
    foot.append(open);
  }

  section.append(head, note, list, foot);
  return section;
}
