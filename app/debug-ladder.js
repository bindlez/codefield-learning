// Free debugging guidance. Nothing in this module calls a model: it reads the
// compiler/runtime message the way a Rust compiler teaches you to, points at
// the exact source span, and walks the learner through a question before it
// offers a hint. It is deliberately DOM-free except for renderDebugLadder().

const KEYWORDS = new Set(('abstract alias and as assert async await begin break case catch class const continue crate def default defer del do else elsif end enum except export extends false final finally fn for from function global goto if impl import in instanceof interface is lambda let loop match module mut new nil none not null of or package pass private protected pub public raise readonly rescue return self static struct super switch then throw throws true try type typeof undefined unless until use var void volatile when where while with yield').split(' '));

const clean = value => String(value ?? '').replace(/\r\n?/g, '\n').trim();

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = row;
  }
  return previous[b.length];
}

function namesIn(code) {
  const found = new Map();
  for (const match of String(code || '').matchAll(/[A-Za-z_$][\w$]*/g)) {
    const name = match[0];
    if (KEYWORDS.has(name)) continue;
    const line = (code.slice(0, match.index).match(/\n/g) || []).length + 1;
    if (!found.has(name)) found.set(name, line);
  }
  return found;
}

function nearestName(name, code) {
  let best = null;
  for (const candidate of namesIn(code).keys()) {
    if (candidate === name) continue;
    const distance = levenshtein(name.toLowerCase(), candidate.toLowerCase());
    const limit = name.length <= 3 ? 1 : 2;
    if (distance <= limit && (!best || distance < best.distance)) best = { name: candidate, distance };
  }
  return best?.name || '';
}

function lineStart(code, line) {
  const lines = String(code || '').split('\n');
  let offset = 0;
  for (let index = 0; index < line - 1 && index < lines.length; index += 1) offset += lines[index].length + 1;
  return { lines, offset };
}

function locate(text, code, word) {
  // Python tracebacks list every frame, innermost last. The first `line N` may
  // be inside the interpreter itself (Pyodide's _base.py), so prefer the user
  // frame: <exec>/<string>/main, or the last frame when none is marked.
  const pythonFrames = [...text.matchAll(/File\s+["']([^"']+)["'],\s*line\s+(\d+)/g)];
  if (pythonFrames.length) {
    const user = pythonFrames.reverse().find(frame => /<exec>|<string>|main|user|REPL/i.test(frame[1])) || pythonFrames[0];
    const line = Number(user[2]);
    if (Number.isInteger(line) && line > 0) {
      let column = 1;
      if (word) {
        const { lines } = lineStart(code, line);
        const at = (lines[line - 1] || '').indexOf(word);
        if (at >= 0) column = at + 1;
      }
      return { line, column };
    }
  }
  const patterns = [];
  if (word) patterns.push(new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`));
  patterns.push(/:(\d+):(\d+)(?:\D|$)/, /\bline\s+(\d+)\b/i, /\bL(\d+)\b/, /\((\d+):(\d+)\)/, /:(\d+)\b/);
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (!match) continue;
    const line = Number(match[1]);
    if (!Number.isInteger(line) || line <= 0) continue;
    let column = Number(match[2]);
    if (!Number.isInteger(column) || column <= 0) column = 1;
    if (word) {
      const { lines } = lineStart(code, line);
      const source = lines[line - 1] || '';
      const at = source.indexOf(word);
      if (at >= 0) column = at + 1;
    }
    return { line, column };
  }
  // The message may name the value without a location. Point at the word in
  // the source rather than giving up on the frame entirely.
  if (word) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const lines = String(code || '').split('\n');
    for (let index = 0; index < lines.length; index += 1) {
      const at = lines[index].search(new RegExp(`\\b${escaped}\\b`));
      if (at >= 0) return { line: index + 1, column: at + 1 };
    }
  }
  return { line: null, column: null };
}

function frameFor(code, line, column, length = 1) {
  if (!line) return null;
  const lines = String(code || '').split('\n');
  if (!lines[line - 1]) return null;
  const start = Math.max(1, line - 1);
  const end = Math.min(lines.length, line + 1);
  const width = String(end).length;
  const rows = [];
  for (let index = start; index <= end; index += 1) {
    const gutter = String(index).padStart(width, ' ');
    rows.push({ line: index, gutter, source: lines[index - 1], active: index === line });
    if (index === line) {
      const caret = ' '.repeat(Math.max(0, column - 1)) + '^'.repeat(Math.max(1, length));
      rows.push({ gutter: ' '.repeat(width), caret: true, source: caret });
    }
  }
  return { rows, width };
}

function unbalanced(code) {
  const stack = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const text = String(code || '');
  let line = 1;
  let quote = '';
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '\n') { line += 1; quote = ''; continue; }
    if (quote) { if (char === quote && text[index - 1] !== '\\') quote = ''; continue; }
    if (char === '"' || char === "'" || char === '`') { quote = char; continue; }
    if (char === '/' && text[index + 1] === '/') { while (index < text.length && text[index] !== '\n') index += 1; line += 1; continue; }
    if (char === '#' && !/[A-Za-z0-9_$]/.test(text[index - 1] || '')) { while (index < text.length && text[index] !== '\n') index += 1; line += 1; continue; }
    if (char === '(' || char === '[' || char === '{') stack.push({ char, line });
    else if (pairs[char] && stack.length) {
      const top = stack[stack.length - 1];
      if (top.char === pairs[char]) stack.pop();
    }
  }
  if (stack.length) {
    const open = stack[stack.length - 1];
    return { char: open.char, line: open.line };
  }
  return null;
}

function unknownNameIn(text) {
  const patterns = [
    /cannot find (?:value|function|type|macro) [`'"]([\w$]+)[`'"]/i,
    /undefined (?:local variable or method|method|variable) [`']([\w$]+)[`']/i,
    /\b([\w$]+) is not defined\b/i,
    /name ['`]([\w$]+)['`] is not defined/i,
    /NameError.*?['`]([\w$]+)['`]/i,
    /undefined name ['`]([\w$]+)['`]/i
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match?.[1]) return match[1];
    if (pattern === patterns[0] && /cannot find (?:value|function|type)/i.test(text)) return '';
  }
  return '';
}

const CODES = {
  parse: 'CF001', build: 'CF002', unknown: 'CF010', index: 'CF011', type: 'CF020',
  runtime: 'CF030', mismatch: 'CF040', runaway: 'CF050'
};

/**
 * Turn a failure into a Rust-style report with a source frame, help, note and
 * a two-rung hint ladder. Pure: no DOM, safe to unit test.
 */
export function debugReport(input = {}) {
  const error = clean(input.error);
  const code = String(input.code ?? '');
  const language = String(input.language || 'ruby');
  const phase = input.phase || 'run';
  const hasMismatch = input.expected !== undefined && input.actual !== undefined;
  const name = unknownNameIn(error);
  const errorLines = error.split('\n').map(line => line.trim()).filter(Boolean);
  // A traceback's first line is just the header; the last line is the failure.
  const source = (/Traceback \(most recent call last\)/i.test(error) ? errorLines[errorLines.length - 1] : errorLines[0]) || 'The program stopped.';
  const report = {
    tone: 'error', code: 'CF030', tag: 'RUN STOPPED', title: 'The program stopped with an error',
    message: source, line: null, column: null, length: 1, frame: null,
    help: [], note: '', ask: '', hint: '', habit: 'Read the first line, find the span, inspect the value there. Change one thing.'
  };

  const assign = (kind, tag, title, help, note, ask, hint) => {
    report.code = CODES[kind] || CODES.runtime;
    report.tag = tag;
    report.title = title;
    if (help) report.help = [].concat(help).filter(Boolean);
    report.note = note || report.note;
    report.ask = ask || report.ask;
    report.hint = hint || report.hint;
  };

  if (hasMismatch && !error) {
    report.tone = 'warn';
    const difference = input.difference || null;
    const at = difference?.at || 'the returned value';
    const expected = input.expected;
    const actual = input.actual;
    const show = value => {
      if (value === undefined) return 'nothing';
      try { const text = JSON.stringify(value); return text === undefined ? String(value) : (text.length > 90 ? text.slice(0, 87) + '…' : text); } catch { return String(value); }
    };
    assign('mismatch', 'ONE EXAMPLE IS OFF', 'One example returns a different value',
      [`at ${at}: expected ${show(expected)}, returned ${show(actual)}.`],
      'The editor is not wrong yet. One example disagrees, so trace that input by hand before editing.',
      'For the first failing example, what did you expect each loop to leave behind?',
      'Write the expected value after each loop on paper, then find the first pass where your code drifts from it.');
    report.message = `expected ${show(expected)}, returned ${show(actual)}`;
    return report;
  }

  const located = locate(error, code, name);
  // Runtime type errors often name the expression but not a line. Find that
  // expression in the source so the frame still lands somewhere.
  if (!located.line) {
    const expression = error.match(/\b([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+)/)?.[1] || '';
    if (expression) {
      const lines = code.split('\n');
      const at = lines.findIndex(line => line.includes(expression));
      if (at >= 0) {
        located.line = at + 1;
        located.column = lines[at].indexOf(expression) + 1;
      }
    }
  }
  Object.assign(report, located);
  const length = name ? Math.max(1, name.length) : Math.max(1, Math.min(12, clean(error).split('\n')[0].length || 1));
  report.length = length;

  if (/SyntaxError|ParserError|unexpected token|expected .* (?:found|but)|unterminated|Unexpected end of|parse error|syntax error/i.test(error)) {
    const open = unbalanced(code);
    const help = open
      ? [`the \`${open.char}\` opened on line ${open.line} is never closed.`]
      : ['find the first quote, bracket or block that opens and never closes.'];
    assign('parse', 'STOPPED BEFORE RUNNING', 'The code could not be parsed',
      help,
      'A parser stops at the first structural problem. Fix only that one, then run again: later messages are often echoes of it.',
      'Read the line above the caret. What did you open that never closed?',
      open ? `Count the \`${open.char}\` characters from line ${open.line}. Add the matching \`${{ '(': ')', '[': ']', '{': '}' }[open.char]}\` or remove it.` : 'Balance the quotes and brackets on the marked line, then run again.');
    report.title = open ? `The \`${open.char}\` on line ${open.line} is never closed` : report.title;
    if (open) {
      report.line = open.line;
      const opener = (code.split('\n')[open.line - 1] || '').lastIndexOf(open.char);
      report.column = Math.max(1, opener + 1);
      report.length = 1;
    }
  } else if (name) {
    const suggestion = nearestName(name, code);
    assign('unknown', 'UNKNOWN NAME', `Cannot find \`${name}\` in this scope`,
      suggestion ? [`did you mean \`${suggestion}\`?`] : [`declare \`${name}\` before line ${located.line || 'the marked line'}, or check its spelling.`],
      'A name is resolved before the line runs. Defining it later in the file does not help this line.',
      `Before changing anything: which name did you mean on line ${located.line || 1}, and where is it created?`,
      suggestion ? `The nearest existing name is \`${suggestion}\`. Compare the spelling letter by letter, then check it is created before this line.` : `Search the file for \`${name}\`. If it is never created, decide what value it should hold and create it above this line.`);
  } else if (/IndexError|index out of range|out of bounds|undefined method .*\[\]|no implicit conversion of nil/i.test(error)) {
    assign('index', 'OUTSIDE THE COLLECTION', 'The index is outside the collection',
      ['check the last valid index: it is length - 1, not length.'],
      'An empty collection has no valid index at all. Test for empty before reading an item.',
      'What is the length of the collection on this line, and what is the index at the moment it fails?',
      'Print the length and the index just before the read. If they are equal, the loop runs one pass too many.');
  } else if (/TypeError|NoMethodError|NoneType|nil:NilClass|undefined method|no implicit conversion|cannot read propert|is not a function|has no attribute/i.test(error)) {
    assign('type', 'WRONG VALUE TYPE', 'This value does not support that operation',
      ['inspect the receiver immediately before this line; it may be nil, None or a different type.'],
      'A type error is about the value, not the spelling. The method exists; the value receiving it does not have it.',
      'What are the possible values of the receiver at this line, and what should happen for each?',
      'Add a guard for the empty case first, then handle the remaining type deliberately. Do not convert blindly.');
  } else if (/maximum call stack|stack overflow|StackOverflow|SystemStackError|infinite loop|recursion too deep/i.test(error)) {
    assign('runaway', 'RUNAWAY WORK', 'The work is repeating without a stop',
      ['check the loop counter and the recursive base case.'],
      'Every pass must move closer to the condition that ends the work. A pass that changes nothing ends nothing.',
      'Which value should change on every pass, and what eventually makes the condition false?',
      'Write the base case first. For a loop, print the counter once per pass and confirm it moves toward the exit.');
  } else if (phase === 'compile' || /error\[E\d+\]|cannot compile|compiler|build failed|rustc|cargo|go build/i.test(error)) {
    const rust = /error\[(E\d+)\]/i.exec(error)?.[1];
    assign('build', 'BUILD FAILED', 'The program did not build',
      ['fix the first compiler message only, then build again before reading the rest.'],
      'Compilers cascade: one bad line produces many later messages that disappear when the first is fixed.',
      'What is the first thing the compiler says, before the rest?',
      rust ? `Start with ${rust}. Ignore every message after it until this one is gone.` : 'Start with the first message. Ignore every message after it until this one is gone.');
    if (rust) report.code = rust;
  } else {
    assign('runtime', 'RUN STOPPED', 'The program stopped with an error',
      ['jump to the location and inspect the value used there before changing more code.'],
      'The first line of the message names the failure; the rest is context.',
      'What value did the failing line receive, and where did that value come from?',
      'Print the value immediately above the failing line, then follow it back to where it was created.');
    report.message = report.title;
  }

  if (!report.help.length) report.help = [`read the span on line ${report.line || 1} and name the value it uses.`];
  report.frame = frameFor(code, report.line, report.column, report.length);
  if (report.help) report.help = report.help.slice(0, 2);
  return report;
}

/** Small, quiet observations that do not need a run or a model. */
export function frictionFor({ code = '', language = 'ruby' } = {}) {
  const text = String(code || '');
  const lines = text.split('\n');
  const found = [];
  const add = (line, kind, message, hint) => { if (found.length < 3 && line > 0) found.push({ line, kind, message, hint }); };
  const declared = new Map();
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const declaration = /(?:^|\s)(?:let|const|var|local)\s+([A-Za-z_$][\w$]*)/.exec(line) || /^\s*([A-Za-z_$][\w$]*)\s*=\s*/.exec(line);
    if (declaration && !/^\s*[A-Z]/.test(line)) declared.set(declaration[1], index + 1);
  }
  for (const [name, line] of declared) {
    const uses = text.match(new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g'))?.length || 0;
    if (uses === 1) add(line, 'unused', `\`${name}\` is created but never used`, `Remove it, or use it: an unused name usually means the plan changed mid-way.`);
  }
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (/\bif\s*\([^=!<>~]*[^=!<>~]=[^=~]/.test(line)) add(index + 1, 'assign', 'A single `=` assigns inside this condition', 'Use `==` or `===` to compare. As written, the condition is the assigned value.');
    if (/\bwhile\s*\(\s*true\s*\)|\bwhile\s+true\b|\bwhile\s+True\s*:|\bloop\s+do\b/.test(line) && !/break|return|throw|raise/.test(lines.slice(index, index + 25).join('\n'))) add(index + 1, 'loop', 'This loop has no visible exit in the next 25 lines', 'Add the condition that ends the loop, or a `break` that is reachable.');
    if (/catch\s*\([^)]*\)\s*\{\s*\}|rescue\s*$/.test(line)) add(index + 1, 'swallow', 'This handler swallows the failure silently', 'Keep at least the message: an empty handler hides the clue you need.');
    if (line.length > 140) add(index + 1, 'long', `This line is ${line.length} characters`, 'Split it at a comma or operator. Long lines hide the value that is wrong.');
  }
  let depth = 0;
  for (let index = 0; index < lines.length; index += 1) {
    const opens = (lines[index].match(/[{(]/g) || []).length;
    depth += opens - (lines[index].match(/[})]/g) || []).length;
    if (depth >= 5) { add(index + 1, 'nesting', 'This block is nested five levels deep', 'Name one inner step as a function. Flat code is easier to trace.'); break; }
  }
  return found;
}

/**
 * Render the report as a Rust-style block plus a two-rung hint ladder. The AI
 * button is optional and always last: thinking comes before asking.
 */
export function renderDebugLadder(report, handlers = {}) {
  if (!report) return null;
  const section = document.createElement('section');
  section.className = `debug-ladder debug-ladder--${report.tone || 'error'}`;
  section.setAttribute('aria-label', `${report.code}: ${report.title}`);
  section.dataset.code = report.code;

  const head = document.createElement('div');
  head.className = 'dl-head';
  const code = document.createElement('span');
  code.className = 'dl-code';
  code.textContent = `error[${report.code}]`;
  const tag = document.createElement('span');
  tag.className = 'dl-tag';
  tag.textContent = report.tag;
  head.append(code, tag);

  if (report.title && report.title !== handlers.excludeTitle) {
    const title = document.createElement('h4');
    title.className = 'dl-title';
    title.textContent = report.title;
    section.append(head, title);
  } else section.append(head);

  if (report.frame) {
    const frame = document.createElement('pre');
    frame.className = 'dl-frame';
    const loc = document.createElement('span');
    loc.className = 'dl-loc';
    loc.textContent = `  --> line ${report.line}, column ${report.column}`;
    frame.append(loc, document.createTextNode('\n'));
    for (const row of report.frame.rows) {
      if (row.caret) frame.append(document.createTextNode(`${row.gutter} | ${row.source}\n`));
      else {
        const text = `${row.gutter} | ${row.source}\n`;
        if (row.active) {
          const line = document.createElement('span');
          line.className = 'dl-active';
          line.textContent = text;
          frame.append(line);
        } else frame.append(document.createTextNode(text));
      }
    }
    section.append(frame);
  } else if (report.message) {
    const message = document.createElement('p');
    message.className = 'dl-message';
    message.textContent = report.message;
    section.append(message);
  }

  for (const line of report.help || []) {
    const help = document.createElement('p');
    help.className = 'dl-help';
    const label = document.createElement('b');
    label.textContent = 'help:';
    help.append(label, document.createTextNode(' ' + line));
    section.append(help);
  }
  if (report.note) {
    const note = document.createElement('p');
    note.className = 'dl-note';
    const label = document.createElement('b');
    label.textContent = 'note:';
    note.append(label, document.createTextNode(' ' + report.note));
    section.append(note);
  }

  const ladder = document.createElement('div');
  ladder.className = 'dl-ladder';
  const ask = document.createElement('p');
  ask.className = 'dl-ask';
  const askLabel = document.createElement('b');
  askLabel.textContent = 'Before you edit:';
  ask.append(askLabel, document.createTextNode(' ' + (report.ask || 'What did you expect this line to do?')));
  const hint = document.createElement('p');
  hint.className = 'dl-hint';
  hint.tabIndex = -1;
  hint.hidden = true;
  hint.textContent = report.hint || '';
  const reveal = document.createElement('button');
  reveal.type = 'button';
  reveal.className = 'dl-reveal';
  reveal.textContent = 'I read it — nudge me';
  reveal.setAttribute('aria-expanded', 'false');
  reveal.onclick = () => {
    hint.hidden = false;
    reveal.hidden = true;
    reveal.setAttribute('aria-expanded', 'true');
    handlers.onReveal?.(report);
    hint.focus?.();
  };
  ladder.append(ask, reveal, hint);

  const actions = document.createElement('div');
  actions.className = 'dl-actions';
  if (handlers.onGoToLine && report.line) {
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'dl-go';
    go.textContent = `Go to line ${report.line}`;
    go.onclick = () => handlers.onGoToLine(report.line);
    actions.append(go);
  }
  if (handlers.onAskAi) {
    const ai = document.createElement('button');
    ai.type = 'button';
    ai.className = 'dl-ai';
    ai.textContent = 'Ask the Brain about this';
    ai.onclick = () => handlers.onAskAi(report);
    actions.append(ai);
  }
  if (actions.children.length) ladder.append(actions);
  section.append(ladder);

  const habit = document.createElement('p');
  habit.className = 'dl-habit';
  habit.textContent = `Habit: ${report.habit || 'read, locate, predict, then edit.'}`;
  section.append(habit);
  return section;
}
