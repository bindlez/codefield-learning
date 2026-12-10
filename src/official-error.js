import {mapCompilerLine, mapCompilerResult, mapCompilerText} from './source-line-map.js';

const ISSUE_LIMIT = 20;
export const SHARE_TEXT_LIMIT = 4_000;

const TOOL_BY_LANGUAGE = Object.freeze({
  rust: 'rustc',
  c: 'gcc',
  cpp: 'g++',
  go: 'go',
  java: 'javac',
  csharp: 'dotnet',
  python: 'CPython',
  javascript: 'Node',
  ruby: 'Ruby',
  crystal: 'crystal',
  elixir: 'Elixir'
});

function text(value) {
  return typeof value === 'string' ? value : '';
}

function newlines(value) {
  return text(value).replace(/\r\n?/g, '\n');
}

function trimmed(value) {
  return text(value).trim();
}

/**
 * Return the tool's own failure text. Prefer stderr because several runners put
 * a short generic sentence in `error` while the compiler's words are in stderr.
 * The text is kept verbatim apart from newline normalization; normalization into
 * the page's bounded fields happens later, in normalizeRunResult.
 */
function officialText(result) {
  if (!result || typeof result !== 'object') return '';
  if (text(result.officialRaw)) return result.officialRaw;
  const stderr = newlines(result.stderr);
  if (stderr) return stderr;
  const error = newlines(result.error);
  return error || '';
}

function structuredInfo(result) {
  if (result?.errorInfo && typeof result.errorInfo === 'object') return result.errorInfo;
  if (result?.error && typeof result.error === 'object') {
    const error = result.error;
    return {
      className: text(error.className) || text(error.class) || text(error.name),
      message: text(error.message),
      detail: text(error.detail),
      line: Number.isInteger(error.line) ? error.line : null,
      column: Number.isInteger(error.column) ? error.column : null
    };
  }
  return null;
}

function issue(severity, message, file = '', line = null, column = null, help = '', code = '') {
  const normal = severity === 'fatal error' ? 'error' : severity;
  return {
    severity: normal === 'warning' || normal === 'note' ? normal : 'error',
    code: text(code),
    message: trimmed(message),
    file: trimmed(file),
    line: Number.isInteger(line) ? line : null,
    column: Number.isInteger(column) ? column : null,
    help: trimmed(help)
  };
}

function push(found, item) {
  if (!item.message || found.length >= ISSUE_LIMIT) return;
  found.push(item);
}

function hintAfter(lines, start, span = 14) {
  let help = '';
  for (let index = start + 1; index < Math.min(start + span, lines.length); index += 1) {
    const hint = lines[index].match(/^\s*(?:=\s*)?(?:help|note):\s*(.+)$/);
    if (hint) help = [help, hint[1]].filter(Boolean).join(' ');
    if (/^\s*$/.test(lines[index]) && help) break;
  }
  return help;
}

/**
 * Parse the official text into stable, small issue records. A parser is only an
 * assist: the unparsed official text remains available in officialRaw.
 */
export function parseOfficial(language, raw = '') {
  const lines = newlines(raw).split('\n');
  const found = [];

  if (language === 'rust') {
    for (let index = 0; index < lines.length; index += 1) {
      const header = lines[index].match(/^(error|warning)(?:\[([A-Z]\d{4})\])?:\s*(.+)$/);
      if (!header || /^aborting due to/i.test(header[3])) continue;
      let file = '';
      let line = null;
      let column = null;
      for (let look = index + 1; look < Math.min(index + 14, lines.length); look += 1) {
        const location = lines[look].match(/^\s*-->\s+(.+?):(\d+):(\d+)\s*$/);
        if (!location) continue;
        file = location[1];
        line = Number(location[2]);
        column = Number(location[3]);
        break;
      }
      push(found, issue(header[1], header[3], file, line, column, hintAfter(lines, index), header[2] || ''));
    }
    if (found.length) return found;
  }

  if (language === 'c' || language === 'cpp') {
    const pattern = /^(.*?):(\d+):(\d+):\s*(fatal error|error|warning|note):\s*(.+)$/;
    for (let index = 0; index < lines.length; index += 1) {
      const match = lines[index].match(pattern);
      if (match) push(found, issue(match[4], match[5], match[1], Number(match[2]), Number(match[3]), hintAfter(lines, index)));
    }
    if (found.length) return found;
  }

  if (language === 'go') {
    const pattern = /^(.*?\.go):(\d+):(\d+):\s*(.+)$/;
    for (const line of lines) {
      const match = line.match(pattern);
      if (match) push(found, issue('error', match[4], match[1], Number(match[2]), Number(match[3])));
    }
    if (found.length) return found;
  }

  if (language === 'java') {
    // Godbolt runs Java from a virtual `<source>` file, while javac locally
    // reports `Main.java`. Both use the same `file:line: error: message` shape.
    const pattern = /^(.*?):(\d+):\s*(error|warning):\s*(.+)$/;
    for (const line of lines) {
      const match = line.match(pattern);
      if (match) push(found, issue(match[3], match[4], match[1], Number(match[2])));
    }
    if (found.length) return found;
  }

  if (language === 'csharp') {
    const pattern = /^(.*?)\((\d+),(\d+)\):\s*(error|warning)\s+(CS\d+):\s*(.+)$/;
    for (const line of lines) {
      const match = line.match(pattern);
      if (match) push(found, issue(match[4], match[6], match[1], Number(match[2]), Number(match[3]), '', match[5]));
    }
    if (found.length) return found;
  }

  if (language === 'python') {
    let file = '';
    let line = null;
    for (const row of lines) {
      const frame = row.match(/^\s*File\s+["'](.+?)["'],\s+line\s+(\d+)/);
      if (!frame) continue;
      file = frame[1];
      line = Number(frame[2]);
    }
    let message = '';
    for (const row of lines) {
      const error = row.match(/^([A-Za-z_][\w.]*(?:Error|Exception|Interrupt|Exit)):\s*(.*)$/);
      if (error) message = [error[1], error[2]].filter(Boolean).join(': ');
    }
    if (!message) {
      const last = [...lines].reverse().find(row => trimmed(row));
      if (last && !/^\s*(File\s+|Traceback\b)/.test(last)) message = trimmed(last);
    }
    if (message) push(found, issue('error', message, file, line));
    if (found.length) return found;
  }

  if (language === 'javascript') {
    const headline = lines.find(row => /^[\w$.]*(?:Error|Exception)(?:\s*\[[^\]]+\])?:\s*/.test(row));
    let file = '';
    let line = null;
    let column = null;
    const stackLine = lines.find(row => /^\s*at\s+/.test(row) && /(?:\(|at\s)([^()\s]+):(\d+):(\d+)\)?$/.test(row));
    if (stackLine) {
      const match = stackLine.match(/(?:\(|at\s)([^()\s]+):(\d+):(\d+)\)?$/);
      if (match) {
        file = match[1];
        line = Number(match[2]);
        column = Number(match[3]);
      }
    }
    if (headline) push(found, issue('error', headline.replace(/^\s+/, ''), file, line, column));
    if (found.length) return found;
  }

  if (language === 'ruby') {
    for (const row of lines) {
      const frame = row.match(/^(.*?):(\d+):in\s+.*?:\s*(.+?)\s+\(([^)]+)\)\s*$/);
      if (frame) {
        push(found, issue('error', [frame[4], frame[3]].filter(Boolean).join(': '), frame[1], Number(frame[2])));
        continue;
      }
      const headline = row.match(/^([A-Za-z_:]+(?:Error|Exception)):\s*(.+)$/);
      if (headline) push(found, issue('error', [headline[1], headline[2]].filter(Boolean).join(': ')));
    }
    if (found.length) return found;
  }

  if (language === 'crystal') {
    // Crystal's compiler prints a two-line diagnostic:
    //   In example.cr:1:5
    //   Error: unexpected token: EOF
    // The location line has no message of its own, so pair it with the next
    // Error line instead of treating the column as the message.
    for (let index = 0; index < lines.length; index += 1) {
      const header = lines[index].match(/^\s*In\s+(.+?):(\d+):(\d+)\s*$/);
      if (!header) continue;
      let message = '';
      for (let look = index + 1; look < Math.min(index + 14, lines.length); look += 1) {
        const error = lines[look].match(/^\s*Error:\s*(.+)$/);
        if (error) { message = error[1]; break; }
      }
      if (message) push(found, issue('error', message, header[1], Number(header[2]), Number(header[3])));
    }
    if (found.length) return found;
    const pattern = /^(.*?):(\d+):(\d+):?\s*(?:error:\s*)?(.+)$/i;
    for (const line of lines) {
      const match = line.match(pattern);
      if (match && /\.[A-Za-z0-9]+$/.test(match[1])) push(found, issue('error', match[4], match[1], Number(match[2]), Number(match[3])));
    }
    if (found.length) return found;
  }

  for (const line of lines) {
    const match = line.match(/^(.*?):(\d+)(?::(\d+))?:\s*(?:(fatal error|error|warning|note):\s*)?(.+)$/);
    if (!match || !/\.[A-Za-z0-9]+$/.test(match[1])) continue;
    push(found, issue(match[4] || 'error', match[5], match[1], Number(match[2]), match[3] ? Number(match[3]) : null));
  }
  return found;
}

export function displayErrorText(result) {
  return text(result?.officialMapped) || text(result?.officialRaw) || text(result?.stderr) || text(result?.error);
}

export function firstActionableIssue(issues) {
  if (!Array.isArray(issues)) return null;
  return issues.find(item => item && item.severity === 'error')
    || issues.find(item => item && item.severity !== 'warning' && item.severity !== 'note')
    || issues[0]
    || null;
}

/**
 * Build the record Phase 1 keeps alongside the old error fields. `officialRaw`
 * is the tool's text, `officialMapped` is the same text after the wrapper's
 * generated-line adjustment, and issues carry the mapped coordinates.
 */
export function extractOfficial({language = '', result = {}, offset = 0} = {}) {
  const meta = result && typeof result.official === 'object' ? result.official : {};
  const sourceOffset = Number.isInteger(offset) && offset > 0
    ? offset
    : (Number.isInteger(meta.offset) && meta.offset > 0 ? meta.offset : 0);
  const officialRaw = officialText(result);
  const suppliedMapped = text(result?.officialMapped);
  const officialMapped = suppliedMapped || (sourceOffset && officialRaw ? mapCompilerText(officialRaw, sourceOffset) : '');
  const issues = parseOfficial(language, officialRaw).map(item => {
    if (!sourceOffset || !Number.isInteger(item.line)) return item;
    return {...item, line: mapCompilerLine(item.line, sourceOffset)};
  });
  const info = structuredInfo(result);
  if (info && Number.isInteger(info.line)) {
    const firstWithoutLine = issues.find(item => item.line === null);
    if (firstWithoutLine) firstWithoutLine.line = sourceOffset ? mapCompilerLine(info.line, sourceOffset) : info.line;
  }
  if (!issues.length && info) {
    const name = text(info.className) || text(info.class);
    const message = text(info.message);
    if (name || message) {
      const sourceLine = Number.isInteger(info.line) ? info.line : null;
      issues.push(issue(
        'error',
        [name, message].filter(Boolean).join(': '),
        '',
        sourceLine === null ? null : (sourceOffset ? mapCompilerLine(sourceLine, sourceOffset) : sourceLine),
        Number.isInteger(info.column) ? info.column : null
      ));
    }
  }
  return {
    tool: text(result?.tool) || text(meta.tool) || TOOL_BY_LANGUAGE[language] || '',
    phase: text(result?.phase) || text(meta.phase),
    officialRaw,
    officialMapped,
    offset: sourceOffset,
    exitCode: Number.isInteger(result?.exitCode) ? result.exitCode : (Number.isInteger(meta.exitCode) ? meta.exitCode : null),
    truncated: result?.errorLimited === true || meta.truncated === true,
    issues
  };
}

/**
 * Remove tool-rendered source excerpts before text leaves the page. Headers,
 * locations, messages, help and stack frames stay. If the input is only source
 * excerpts, return an empty string rather than pretending it is shareable.
 */
function cappedShareText(value) {
  if (value.length <= SHARE_TEXT_LIMIT) return value;
  const marker = `\n… official text truncated at ${SHARE_TEXT_LIMIT.toLocaleString('en-US')} characters.`;
  return value.slice(0, Math.max(0, SHARE_TEXT_LIMIT - marker.length)) + marker;
}

export function shareableOfficialText(raw, includeCode = false) {
  if (includeCode === true) return cappedShareText(text(raw));
  if (!raw) return '';
  const lines = newlines(raw).split('\n');
  const kept = [];
  let afterFileFrame = false;
  let afterJavaHeader = false;
  for (const line of lines) {
    if (afterJavaHeader) {
      afterJavaHeader = false;
      if (/^\s{2,}\S/.test(line) && !/^\s{2,}(?:symbol|location|required|found|reason):/.test(line)) continue;
    }
    if (/^\s*>?\s*\d+\s*[|│]/.test(line) || /^\s*>?\s*[|│]/.test(line) || /^\s*[~^]+\s*$/.test(line)) {
      afterFileFrame = false;
      continue;
    }
    if (/^\s*File\s+["'].+?["'],\s+line\s+\d+/.test(line)) {
      kept.push(line);
      afterFileFrame = true;
      continue;
    }
    if (afterFileFrame && /^\s{2,}\S/.test(line)) {
      afterFileFrame = false;
      continue;
    }
    if (/\.java:\d+:\s*(?:error|warning):/.test(line) || /\.cs\(\d+,\d+\):\s*(?:error|warning)/.test(line)) {
      kept.push(line);
      afterJavaHeader = true;
      continue;
    }
    afterFileFrame = false;
    kept.push(line);
  }
  return trimmed(kept.join('\n')) ? cappedShareText(kept.join('\n').trim()) : '';
}

/**
 * Apply the source-line wrapper mapping while preserving both the raw and the
 * mapped official text. This is the mapping-boundary helper used by the
 * compiler paths; normalizeRunResult carries the result to the page.
 */
export function mapResultWithOfficial(result, offset = 0, language = '') {
  if (!result || typeof result !== 'object') return result;
  const official = extractOfficial({language, result, offset});
  const mapped = mapCompilerResult(result, offset);
  if (!official.officialRaw && !official.issues.length) return mapped;
  return {
    ...mapped,
    officialRaw: official.officialRaw,
    officialMapped: official.officialMapped,
    official: {
      tool: official.tool,
      phase: official.phase,
      offset: official.offset,
      exitCode: official.exitCode,
      truncated: official.truncated,
      issues: official.issues
    }
  };
}
