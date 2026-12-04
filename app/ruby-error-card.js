// Rich, compact presentation for a normalized Ruby exception. The same card
// is used by the run history and the live result rail so a failed run looks
// and reads the same wherever the learner notices it first.

import {rubyErrorKindLabel, rubyErrorSummary, rubyPreviewHint} from './ruby-error.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function lineText(source, line) {
  if (!Number.isInteger(line) || line < 1) return '';
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
  return lines[line - 1] ?? '';
}

function tokenFor(error, sourceLine) {
  const message = String(error.message || '');
  let token = message.match(/undefined method [`']([^`']+)[`']/)?.[1]
    || message.match(/(?:local variable or method|uninitialized constant)\s+[`']?([A-Za-z_][\w:!?=]*)/)?.[1]
    || '';
  if (!token) return {token: '', at: -1};
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp('(?:^|[^A-Za-z0-9_$])(' + escaped + ')(?:$|[^A-Za-z0-9_$!?=])');
  const match = pattern.exec(sourceLine);
  if (!match) return {token, at: -1};
  return {token, at: match.index + match[0].indexOf(token)};
}

function appendHighlighted(parent, sourceLine, token, at) {
  if (at < 0 || !token) {
    parent.textContent = sourceLine || ' ';
    return;
  }
  parent.append(document.createTextNode(sourceLine.slice(0, at)));
  parent.append(element('mark', 'ruby-error-token', token));
  parent.append(document.createTextNode(sourceLine.slice(at + token.length)));
}

function copyText(error, sourceLine, {preview = false, hint = error.hint} = {}) {
  const lines = [rubyErrorSummary(error)];
  if (error.line) lines.push('Line ' + error.line);
  if (sourceLine) lines.push(sourceLine);
  if (preview) lines.push('', 'Fresh preview: auto-run started a new Ruby session; values from Run were not present.');
  if (hint) lines.push('', 'What to check: ' + hint);
  if (error.frames?.length) {
    lines.push('', 'Stack trace:');
    for (const frame of error.frames) lines.push('  ' + frame.line + ':in ' + frame.label);
  }
  return lines.join('\n');
}

async function copyError(button, text) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Copy unavailable';
  }
  setTimeout(() => { if (button.isConnected) button.textContent = label; }, 1800);
}

function frameList(error, onGoToLine) {
  const details = element('details', 'ruby-error-trace');
  const summary = element('summary', 'ruby-error-trace-summary');
  summary.append(document.createTextNode('Stack trace'));
  summary.append(element('small', '', error.frames.length + (error.frames.length === 1 ? ' frame' : ' frames')));
  details.append(summary);

  const list = element('ol', 'ruby-error-frames');
  error.frames.forEach((frame, index) => {
    const item = element('li', index === 0 ? 'is-primary' : '');
    const button = element('button', 'ruby-error-frame');
    button.type = 'button';
    button.title = 'Go to line ' + frame.line;
    button.append(element('span', 'ruby-error-frame-line', String(frame.line)));
    button.append(element('code', 'ruby-error-frame-label', frame.label));
    if (onGoToLine) button.onclick = () => onGoToLine(frame.line);
    item.append(button);
    list.append(item);
  });
  details.append(list);
  return details;
}

export function renderRubyErrorCard(error, options = {}) {
  if (!error) return null;
  const {source = '', compact = false, onGoToLine = null, preview = false, onRun = null} = options;
  const sourceLine = lineText(source, error.line);
  const token = tokenFor(error, sourceLine);
  const hintText = preview ? rubyPreviewHint(error) : error.hint;
  const column = Number.isInteger(error.column) && error.column > 0 ? error.column : null;
  const highlightedAt = token.at >= 0 ? token.at : (column ? column - 1 : -1);

  const card = element('article', 'ruby-error-card' + (compact ? ' is-compact' : ''));
  card.dataset.kind = error.kind || 'runtime';
  card.dataset.summary = rubyErrorSummary(error);
  card.dataset.line = error.line ? String(error.line) : '';
  card.dataset.preview = preview ? 'true' : 'false';
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', `${error.className || 'Ruby error'}${error.line ? ' on line ' + error.line : ''}`);

  const head = element('div', 'ruby-error-head');
  const kicker = element('span', 'ruby-error-kicker');
  kicker.append(element('i', 'ruby-error-dot'));
  kicker.append(document.createTextNode('RUBY ' + rubyErrorKindLabel(error.kind)));
  const location = element('span', 'ruby-error-location', error.line ? 'LINE ' + error.line : 'NO LINE');
  head.append(kicker, location);
  card.append(head);

  const title = element('div', 'ruby-error-title');
  title.append(element('strong', 'ruby-error-class', error.className || 'RubyError'));
  title.append(element('p', 'ruby-error-message', error.message || 'Ruby stopped.'));
  card.append(title);

  if (preview) {
    const note = element('p', 'ruby-error-preview-note');
    note.append(element('strong', '', 'FRESH PREVIEW'));
    note.append(document.createTextNode(' Auto-run starts a new Ruby session; values created by Run are not present.'));
    card.append(note);
  }

  if (sourceLine || error.line) {
    const code = element('div', 'ruby-error-code');
    code.setAttribute('aria-label', error.line ? 'Source at line ' + error.line : 'Source');
    code.append(element('span', 'ruby-error-gutter', error.line ? String(error.line) : '·'));
    const codeLine = element('code', 'ruby-error-source');
    appendHighlighted(codeLine, sourceLine, token.token, highlightedAt);
    code.append(codeLine);
    if (sourceLine) {
      const markerText = highlightedAt >= 0
        ? ' '.repeat(highlightedAt) + '^'.repeat(Math.max(1, token.token.length))
        : '';
      if (markerText) code.append(element('span', 'ruby-error-gutter'), element('code', 'ruby-error-caret', markerText));
    }
    card.append(code);
  }

  if (hintText) {
    const hint = element('div', 'ruby-error-hint');
    hint.append(element('span', 'ruby-error-hint-label', 'WHAT TO CHECK'));
    hint.append(element('p', '', hintText));
    card.append(hint);
  }

  const actions = element('div', 'ruby-error-actions');
  if (onGoToLine && error.line) {
    const go = element('button', 'ruby-error-go', 'Go to line ' + error.line);
    go.type = 'button';
    go.onclick = () => onGoToLine(error.line);
    actions.append(go);
  }
  if (preview && onRun) {
    const run = element('button', 'ruby-error-run', 'Run in session');
    run.type = 'button';
    run.onclick = onRun;
    actions.append(run);
  }
  const copy = element('button', 'ruby-error-copy', 'Copy error');
  copy.type = 'button';
  copy.onclick = () => copyError(copy, copyText(error, sourceLine, {preview, hint: hintText}));
  actions.append(copy);
  card.append(actions);

  if (error.detail && error.detail !== error.message) {
    const detail = element('details', 'ruby-error-detail');
    detail.append(element('summary', '', 'Full error details'));
    const pre = element('pre', '', error.detail);
    detail.append(pre);
    card.append(detail);
  }

  if (!compact && error.frames?.length) card.append(frameList(error, onGoToLine));
  else if (error.frames?.length > 1) {
    // The live rail stays compact, but never hides where else the failure came
    // from. The first frame is the line already shown above.
    const trace = element('p', 'ruby-error-trace-line');
    trace.append(element('span', '', 'CALLED FROM'));
    trace.append(element('code', '', error.frames.slice(1, 3).map(frame => frame.line + ':in ' + frame.label).join(' · ')));
    card.append(trace);
  }

  return card;
}
