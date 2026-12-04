// Ruby exceptions already carry the information a learner needs: the class,
// the message and the backtrace locations. The worker sends that shape; this
// module turns it into one bounded, display-safe record with a plain-language
// next step. Keep it free of DOM access so it stays unit-testable.

export const RUBY_MESSAGE_LIMIT = 4_000;
export const RUBY_DETAIL_LIMIT = 12_000;
export const RUBY_BACKTRACE_LIMIT = 16;

const ANSI = /\u001b\[[0-9;]*m/g;

function boundedText(value, limit) {
  if (value === null || value === undefined) return '';
  let text = String(value).replace(ANSI, '').replace(/\r\n?/g, '\n').trim();
  if (text.length > limit) text = text.slice(0, limit) + '…';
  return text;
}

function positiveInteger(value) {
  return Number.isInteger(value) && value > 0 ? value : null;
}

function stripOwnerPrefix(message) {
  return message.replace(/^\(playground\):\d+:\s*/, '');
}

function stripClassName(message, className) {
  const suffix = ` (${className})`;
  return message.endsWith(suffix) ? message.slice(0, -suffix.length).trim() : message;
}

function syntaxMessage(detail, fallback) {
  // Ruby 3.4's parser message includes its own code frame:
  //   > 2 | y =
  //       |     ^ expected an expression after `=`
  // The caret notes are more direct than "syntax errors found".
  const notes = [...detail.matchAll(/\^\s+(.+)$/gm)]
    .map(match => match[1].trim())
    .filter(Boolean);
  const unique = [...new Set(notes)];
  if (unique.length) return unique.join(' · ');
  return fallback || 'Ruby could not parse this line.';
}

function syntaxColumn(detail) {
  const lines = detail.split('\n');
  for (const line of lines) {
    const pipe = line.indexOf('|');
    const caret = line.indexOf('^');
    if (pipe >= 0 && caret > pipe) return Math.max(1, caret - pipe - 1);
  }
  return null;
}

function framesFrom(raw) {
  if (!Array.isArray(raw)) return [];
  const frames = [];
  const seen = new Set();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const line = positiveInteger(entry.line);
    if (!line) continue;
    const label = boundedText(entry.label || entry.name, 160) || 'Ruby frame';
    const path = boundedText(entry.path, 120) || '(playground)';
    const key = line + ':' + label;
    if (seen.has(key)) continue;
    seen.add(key);
    frames.push({line, label, path});
    if (frames.length >= RUBY_BACKTRACE_LIMIT) break;
  }
  return frames;
}

export function rubyErrorKind(className, message = '') {
  const name = String(className || '');
  if (/SyntaxError|ParserError/.test(name)) return 'syntax';
  if (/NoMethodError/.test(name)) return 'no-method';
  if (/NameError/.test(name)) return /uninitialized constant|uninitialized class variable|uninitialized global/.test(message) ? 'constant' : 'name';
  if (/TypeError/.test(name)) return 'type';
  if (/ArgumentError/.test(name)) return 'argument';
  if (/ZeroDivisionError/.test(name)) return 'zero-division';
  if (/IndexError/.test(name)) return 'index';
  if (/KeyError/.test(name)) return 'key';
  if (/FrozenError/.test(name)) return 'frozen';
  if (/SystemStackError/.test(name)) return 'stack';
  if (/RangeError/.test(name)) return 'range';
  if (/LocalJumpError/.test(name)) return 'local-jump';
  if (/LoadError/.test(name)) return 'load';
  return 'runtime';
}

export function rubyErrorKindLabel(kind) {
  return ({
    syntax: 'SYNTAX',
    'no-method': 'METHOD',
    name: 'NAME',
    constant: 'CONSTANT',
    type: 'TYPE',
    argument: 'ARGUMENTS',
    'zero-division': 'DIVISION',
    index: 'INDEX',
    key: 'KEY',
    frozen: 'FROZEN',
    stack: 'RECURSION',
    range: 'RANGE',
    'local-jump': 'CONTROL FLOW',
    load: 'LOAD',
    runtime: 'RUNTIME'
  })[kind] || 'RUNTIME';
}

function quote(value) {
  return value ? '`' + value + '`' : 'the value';
}

function noMethodDetails(message) {
  const match = message.match(/undefined method [`']([^`']+)[`'] for (?:an instance of )?([^,\n]+)/i);
  if (!match) return {method: '', target: ''};
  return {
    method: match[1],
    target: match[2].trim().replace(/^an instance of /i, '')
  };
}

export function rubyErrorHint(error = {}) {
  const kind = error.kind || rubyErrorKind(error.className, error.message);
  const message = String(error.message || '');
  const line = positiveInteger(error.line);
  const where = line ? `line ${line}` : 'this line';

  if (kind === 'syntax') {
    if (/expected an expression after/i.test(message)) {
      return `Ruby expected a value after an operator on ${where}. Finish that expression, such as a number, string, variable or method call.`;
    }
    if (/unterminated string|unexpected end-of-input|unterminated/i.test(message) || /unexpected end-of-input/i.test(String(error.detail || ''))) {
      return `A quote, bracket or block is probably still open before ${where}. Close it and run again; the caret shows where Ruby stopped reading.`;
    }
    return `Ruby could not parse ${where}. Check that line for a missing value, quote, bracket or \`end\`; the caret shows where parsing stopped.`;
  }

  if (kind === 'no-method') {
    const {method, target} = noMethodDetails(message);
    if (/^nil(?::NilClass)?$/i.test(target)) {
      return `${quote(method || 'That method')} was called on nil. Trace the value back to ${where}; give it a default with \`||\`, or use safe navigation (\`&.\`) when nil is allowed.`;
    }
    if (/^main(?:$|:Object$)/i.test(target)) {
      return `Ruby has not defined ${quote(method)} at the top level. Check the spelling or define the method before ${where}.`;
    }
    if (target) {
      return `The receiver is ${target === 'String' ? 'a String' : 'a ' + target}, so ${quote(method)} is not available there. Check the receiver at ${where} and the spelling; the method explorer shows what ${target} supports.`;
    }
    return `A value at ${where} does not respond to that method. Check the receiver's type and the method name, then use the method explorer to see its real methods.`;
  }

  if (kind === 'constant') {
    const name = message.match(/uninitialized constant\s+([A-Z][\w:]*)/)?.[1];
    return `Ruby cannot find the constant ${quote(name || 'used here')}. Define it, fix its namespace, or \`require\` the library that provides it.`;
  }
  if (kind === 'name') {
    const name = message.match(/(?:local variable or method|undefined method)\s*[`']([^`']+)/)?.[1];
    return `Ruby has not seen ${quote(name || 'that name')} before ${where}. Define it first, check the spelling, or make sure the assignment runs before this line.`;
  }

  if (kind === 'type') {
    if (/nil into String|nil can't be coerced into String/i.test(message)) {
      return `A nil value is being used as a String at ${where}. Check the operands, then use \`.to_s\` or a default only if nil is valid there.`;
    }
    if (/String into Integer|String can't be coerced into Integer/i.test(message)) {
      return `An Integer is required at ${where}, often for an Array index or arithmetic. Use \`.to_i\` only when the string contains a number, and check whether you meant \`.length\` or \`.size\`.`;
    }
    if (/nil into Integer|nil can't be coerced into Integer/i.test(message)) {
      return `A nil value is being used in arithmetic at ${where}. Give it a numeric default or check that the assignment ran first.`;
    }
    return `A value at ${where} has the wrong type for this operation. Inspect it, then convert deliberately with \`.to_s\`, \`.to_i\` or \`.to_a\`.`;
  }

  if (kind === 'argument') {
    const counts = message.match(/given (\d+), expected ([^)]+)/i);
    if (counts) return `This method received ${counts[1]} argument${counts[1] === '1' ? '' : 's'} but expects ${counts[2]}. Compare the call at ${where} with the method definition or its documentation.`;
    return `A method at ${where} received arguments it could not use. Check the count and order against the method definition.`;
  }

  if (kind === 'zero-division') {
    return `The divisor is zero at ${where}. Check the value before dividing; for example, return early when the divisor is zero.`;
  }
  if (kind === 'index') {
    return `An index is outside the collection at ${where}. Check the index and the collection's length; \`.at\` returns nil instead of raising when you expect a possible miss.`;
  }
  if (kind === 'key') {
    return `A Hash lookup at ${where} used a key that is missing. If missing is valid, use \`fetch(key, default)\` or \`hash[key]\`; otherwise fix the key or build the entry first.`;
  }
  if (kind === 'frozen') {
    return `The object at ${where} is frozen and cannot be changed. Use \`.dup\` before mutating, or change the original object where it is created.`;
  }
  if (kind === 'stack') {
    return `Ruby ran out of stack at ${where}. Check that the recursion reaches its base case and that each call moves closer to it.`;
  }
  if (kind === 'range') {
    return `A value at ${where} is outside the range Ruby can use. Check the value before converting or indexing with it.`;
  }
  if (kind === 'local-jump') {
    return `A \`return\` or \`break\` is escaping the block or method that owns it. Check the control flow around ${where}.`;
  }
  if (kind === 'load') {
    return `Ruby could not load something this program needs. Check the \`require\` path and whether that library is available in the browser runtime.`;
  }

  return `Ruby raised at ${where}. Start with the class and message, then use Go to line and the innermost stack frame to find the value that caused it.`;
}

// Auto-run uses a clean VM, so a missing name there may exist in the persistent
// session. Keep the hint from telling the learner to define a value that Run
// can already see.
export function rubyPreviewHint(error = {}) {
  const base = error.hint || rubyErrorHint(error);
  const kind = error.kind || rubyErrorKind(error.className, error.message);
  if (kind !== 'name' && kind !== 'constant') return base;
  const message = String(error.message || '');
  const name = message.match(/(?:local variable or method|uninitialized constant)\s*[`']?([A-Za-z_][\w:!?=]*)/)?.[1] || '';
  const where = positiveInteger(error.line) ? `line ${error.line}` : 'this line';
  return `This is a fresh preview, so values from Run are not here. Press Run in session to test your current values; otherwise define ${quote(name || 'that name')} before ${where}.`;
}

export function normalizeRubyError(input) {
  let raw = input;
  if (typeof raw === 'string') {
    const line = raw.match(/^([A-Z][\w:]*(?:Error|Exception)):\s*(.*)$/);
    if (!line) return null;
    raw = {class: line[1], message: line[2]};
  }
  if (!raw || typeof raw !== 'object') return null;

  let className = boundedText(raw.class || raw.className, 120);
  let detail = boundedText(raw.detail || raw.message, RUBY_DETAIL_LIMIT);
  if (!detail) return null;
  if (!className) {
    className = detail.match(/\(([A-Z][\w:]*(?:Error|Exception))\)\s*$/)?.[1] || 'RubyError';
  }

  let message = boundedText(raw.message || detail.split('\n').find(Boolean), RUBY_MESSAGE_LIMIT);
  message = stripOwnerPrefix(message);
  message = stripClassName(message, className);
  if (message.includes('\n')) {
    message = className === 'SyntaxError'
      ? syntaxMessage(detail, stripOwnerPrefix(message.split('\n').find(Boolean) || ''))
      : stripOwnerPrefix(message.split('\n').find(Boolean) || '');
  }
  if (className === 'SyntaxError' && /syntax errors? found/i.test(message)) {
    message = syntaxMessage(detail, message);
  }
  if (!message) message = className;

  const frames = framesFrom(raw.frames || raw.backtrace);
  let line = positiveInteger(raw.line) || frames[0]?.line || null;
  if (!line) line = Number(detail.match(/^\(playground\):(\d+):/m)?.[1]) || null;
  const kind = rubyErrorKind(className, message);
  const column = positiveInteger(raw.column) || (kind === 'syntax' ? syntaxColumn(detail) : null);
  const hint = rubyErrorHint({className, message, detail, line, kind});
  return {className, message, detail, line, column, kind, hint, frames};
}

export function rubyErrorSummary(error) {
  if (!error) return '';
  return `${error.className || 'RubyError'}: ${error.message || ''}`.trim();
}
