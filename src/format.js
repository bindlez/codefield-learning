import { codeMask, isCodeAt } from './lexical.js';

// A deliberately small argument shape. Anything more complex is left untouched.
const ARGUMENT = String.raw`(?!do\b|if\b|unless\b|while\b|until\b|then\b|else\b|elsif\b|end\b|begin\b|rescue\b|ensure\b|for\b|in\b|return\b|break\b|next\b|yield\b|super\b|and\b|or\b|not\b|class\b|module\b|def\b|case\b|when\b)(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*|-?\d+(?:\.\d+)?|\[[^\]\n]*\])`;
const space = '(?:[ \\t]+)';
// Only rewrite a call whose argument runs to the end of the statement. A bare
// call with more code after it (`print a + b`) parses differently once wrapped.
const argumentEnd = String.raw`(?=[ \t]*(?:[;{}]|#|\/\/|\r?$))`;
const escape = name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Only unambiguous single-argument calls are listed. Each rule must be
// idempotent: running the formatter twice has to produce the same line.
const dottedCalls = {
  ruby: ['include?', 'start_with?', 'end_with?', 'split', 'join', 'index', 'rindex', 'count', 'delete', 'take', 'drop', 'gsub', 'sub', 'match', 'scan', 'find', 'detect', 'fetch', 'dig', 'sum', 'min', 'max', 'sort', 'uniq', 'inject', 'reduce']
};
const plainCalls = {
  go: ['len', 'cap'],
  python: ['len', 'print', 'sorted', 'sum', 'min', 'max', 'abs', 'round', 'repr', 'str', 'int', 'float', 'list', 'tuple', 'set', 'any', 'all'],
  rust: ['Some', 'Ok', 'Err'],
  c: ['printf', 'puts', 'strlen'],
  crystal: ['puts', 'print']
};
const qualifiedCalls = {
  javascript: ['console.log', 'console.warn', 'console.error', 'console.info', 'JSON.parse', 'JSON.stringify', 'Math.abs', 'Math.round'],
  rust: ['String::from'],
  cpp: ['std::size'],
  csharp: ['Console.WriteLine', 'Console.Write', 'Math.Abs', 'Math.Max', 'Math.Min'],
  java: ['System.out.println', 'System.out.print', 'Math.abs', 'Math.max', 'Math.min'],
  elixir: ['IO.puts', 'IO.inspect']
};

function rewrite(text, pattern, nameOffset, make, language) {
  const mask = codeMask(text, language);
  let output = '';
  let cursor = 0;
  pattern.lastIndex = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    if (!isCodeAt(mask, match.index + nameOffset)) continue;
    output += text.slice(cursor, match.index) + make(match);
    cursor = match.index + match[0].length;
  }
  return cursor ? output + text.slice(cursor) : text;
}

// `name (value)` is never what the writer meant for a known call.
function tighten(text, language) {
  const names = [...(plainCalls[language] || []), ...(qualifiedCalls[language] || [])];
  for (const name of names) {
    const pattern = new RegExp(`\\b(${escape(name)})${space}\\(`, 'g');
    text = rewrite(text, pattern, 0, match => `${match[1]}(`, language);
  }
  return text;
}

/** Apply the language's simple rules to one line, preserving its indentation. */
export function formatLine(line, language = '') {
  if (typeof line !== 'string' || !line) return line;
  const indent = (line.match(/^[ \t]*/) || [''])[0];
  let text = line.slice(indent.length);
  if (!text || /^(?:\/\/|#|\/\*|--)/.test(text)) return line;
  text = tighten(text, language);
  for (const name of dottedCalls[language] || []) {
    const pattern = new RegExp(`\\.(${escape(name)})${space}(${ARGUMENT})${argumentEnd}`, 'g');
    text = rewrite(text, pattern, 1, match => `.${match[1]}(${match[2]})`, language);
  }
  for (const name of plainCalls[language] || []) {
    const pattern = new RegExp(`\\b(${escape(name)})${space}(${ARGUMENT})${argumentEnd}`, 'g');
    text = rewrite(text, pattern, 0, match => `${match[1]}(${match[2]})`, language);
  }
  for (const name of qualifiedCalls[language] || []) {
    const pattern = new RegExp(`\\b(${escape(name)})${space}(${ARGUMENT})${argumentEnd}`, 'g');
    text = rewrite(text, pattern, 0, match => `${match[1]}(${match[2]})`, language);
  }
  return indent + text;
}

// A line that begins inside a string or block comment is never reformatted.
function startsInCode(mask, start, line) {
  const first = line.search(/\S/);
  return first < 0 || isCodeAt(mask, start + first);
}

export function formatSource(source, language = '') {
  const text = String(source), mask = codeMask(text, language);
  let offset = 0;
  return text.split('\n').map(line => {
    const start = offset; offset += line.length + 1;
    return startsInCode(mask, start, line) ? formatLine(line, language) : line;
  }).join('\n');
}

/** The replacement range needed to format every line touched by a selection. */
export function formatRange(source, start = 0, end = source.length, language = '') {
  const from = source.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lastIndex = end > start ? end - 1 : end;
  const found = source.indexOf('\n', lastIndex);
  const to = found < 0 ? source.length : found;
  const mask = codeMask(source, language);
  let offset = from;
  return {
    from,
    to,
    text: source.slice(from, to).split('\n').map(line => {
      const start = offset; offset += line.length + 1;
      return startsInCode(mask, start, line) ? formatLine(line, language) : line;
    }).join('\n')
  };
}
