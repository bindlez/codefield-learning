import { codeMask, isCodeAt } from './lexical.js';

// Openers that begin a block on the next line. The colon is excluded when it is
// part of `::` or a ternary, so a Rust path does not indent the next line.
const openers = /(?:\{|\[|\(|=>|->|\bdo(?:\s*\|[^|\n]*\|)?|\bthen|\bbegin|\belse|\belsif|\brescue|\bensure|\btry|\bfinally|\bcase|\bwhen|\bdefault|<-|(?<!:):)[ \t]*$/;
const closers = /^(?:\}|\)|\]|end\b)/;
// Ruby and Crystal open a block with a leading keyword instead of a trailing
// bracket, so `def greet` and `if ready` must indent the next line too.
const blockStarts = {
  ruby: /^\s*(?:def|class|module|if|unless|while|until|for|case|when|begin|rescue|ensure|elsif|else)\b/,
  crystal: /^\s*(?:def|class|module|struct|enum|lib|if|unless|while|until|for|case|when|begin|rescue|ensure|elsif|else|select|macro|annotation)\b/
};

/** The indentation unit already used by this document. */
export function indentUnit(value = '') {
  let width = Infinity;
  for (const line of String(value).split('\n')) {
    if (/^\t/.test(line)) return '\t';
    const match = line.match(/^( +)\S/);
    if (match) width = Math.min(width, match[1].length);
  }
  return width === Infinity ? '  ' : ' '.repeat(Math.min(width, 8));
}

function dedent(base, unit) {
  if (!base) return '';
  if (unit === '\t') return base.startsWith('\t') ? base.slice(1) : '';
  const spaces = (base.match(/ +$/) || [''])[0].length;
  return base.slice(0, Math.max(0, base.length - Math.min(spaces, unit.length)));
}

// The end of the line that is still code; strings and comments never open blocks.
function codeTail(line, language) {
  const mask = codeMask(line, language);
  let end = line.length;
  while (end > 0 && (line[end - 1] === ' ' || line[end - 1] === '\t' || mask[end - 1] === 0)) end -= 1;
  return line.slice(0, end);
}

/** Indentation for the line created by pressing Enter at `cursor`. */
const closerWords = new Set(['end', 'fi', 'done', 'esac', '}']);
const keywordClosers = new Set(['end', 'fi', 'done', 'esac']);
const keywordLanguages = new Set(['ruby', 'crystal', 'elixir', 'bash', 'shell']);
const braceLanguages = new Set(['javascript', 'ruby', 'crystal', 'elixir', 'rust', 'c', 'cpp', 'csharp', 'java', 'go']);

/**
 * Return the edit that moves a closing keyword back one indentation level.
 * This runs when the closer is typed, so the line itself aligns immediately;
 * nextLineIndent still handles the following line.
 */
export function closerLineEdit(value, cursor, language = '') {
  const lineStart = value.lastIndexOf('\n', Math.max(0, cursor - 1)) + 1;
  const lineEnd = value.indexOf('\n', cursor);
  const line = value.slice(lineStart, lineEnd < 0 ? value.length : lineEnd);
  const match = /^([ \t]+)(end|fi|done|esac|\})([ \t]*(?:#.*)?)$/.exec(line);
  if (!match || !closerWords.has(match[2])) return null;
  const closer = match[2];
  if (keywordClosers.has(closer) ? !keywordLanguages.has(language) : !braceLanguages.has(language)) return null;
  const base = match[1];
  const next = dedent(base, indentUnit(value));
  if (next === base) return null;
  return {
    from: lineStart,
    to: lineStart + base.length,
    text: next,
    caret: cursor - (base.length - next.length)
  };
}

export function nextLineIndent(value, cursor, language = '') {
  const lineStart = value.lastIndexOf('\n', Math.max(0, cursor - 1)) + 1;
  const beforeCursor = value.slice(lineStart, cursor);
  const base = (beforeCursor.match(/^[\t ]*/) || [''])[0];
  // The cursor is inside the indentation: keep what has been typed so far.
  if (!beforeCursor.trim()) return base;
  const lineEnd = value.indexOf('\n', cursor);
  const line = value.slice(lineStart, lineEnd < 0 ? value.length : lineEnd);
  const afterLine = value.slice(cursor, lineEnd < 0 ? value.length : lineEnd);
  // Lines inside a block comment or multiline string never open a block.
  const first = line.search(/\S/);
  if (first >= 0 && !isCodeAt(codeMask(value, language), lineStart + first)) return base;
  // Only the text before the caret can open a block; text after it stays put.
  const tail = codeTail(beforeCursor, language);
  if (!tail.trim()) return base;
  const unit = indentUnit(value);
  const trimmed = tail.trim();
  // A line that closes its block again (`if x then y end`, `{}`) opens nothing.
  const closedOnLine = /(?:\bend|\})\s*;?\s*$/.test(tail);
  const opens = !closedOnLine && (openers.test(tail) || !!blockStarts[language]?.test(tail));
  // `} else {` both closes and reopens: keep the base indent, then add a level.
  let indent = closers.test(trimmed) && !opens ? dedent(base, unit) : base;
  if (opens) indent += unit;
  // A closing bracket already on the next line stays at the block's base indent.
  if (/^[ \t]*[)\]}]/.test(afterLine) && opens) indent = base;
  return indent;
}
