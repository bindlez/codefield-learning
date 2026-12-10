import { codeMask, isCodeAt } from './lexical.js';

const opening = '([{';
const closing = ')]}';
const closerFor = { '(': ')', '[': ']', '{': '}' };
const openerFor = { ')': '(', ']': '[', '}': '{' };
const keywords = new Set(['if', 'else', 'elif', 'elsif', 'for', 'while', 'until', 'return', 'function', 'const', 'let', 'var', 'def', 'end', 'do', 'then', 'class', 'import', 'from', 'true', 'false', 'null', 'None', 'nil', 'this', 'self', 'new', 'try', 'catch', 'finally', 'case', 'when', 'switch', 'break', 'continue', 'yield', 'async', 'await', 'String', 'Integer', 'Boolean', 'Array', 'Object']);

function bracketIndex(source, caret) {
  if (caret < source.length && (opening.includes(source[caret]) || closing.includes(source[caret]))) return caret;
  if (caret > 0 && (opening.includes(source[caret - 1]) || closing.includes(source[caret - 1]))) return caret - 1;
  return -1;
}

/**
 * Locate the bracket at (or immediately before) the caret and its partner.
 * Returns [{index}, {index}] for a pair, [{index, unmatched:true}] for a stray.
 */
export function matchingBrackets(source, caret = source.length, language = 'ruby') {
  const at = bracketIndex(source, caret);
  if (at < 0) return null;
  const mask = codeMask(source, language);
  if (!isCodeAt(mask, at)) return null;
  const char = source[at];
  if (opening.includes(char)) {
    let depth = 0;
    for (let index = at; index < source.length; index++) {
      if (!isCodeAt(mask, index)) continue;
      if (source[index] === char) depth += 1;
      else if (source[index] === closerFor[char] && --depth === 0) return [{ index: at }, { index }];
    }
    return [{ index: at, unmatched: true }];
  }
  let depth = 0;
  for (let index = at; index >= 0; index--) {
    if (!isCodeAt(mask, index)) continue;
    if (source[index] === char) depth += 1;
    else if (source[index] === openerFor[char] && --depth === 0) return [{ index }, { index: at }];
  }
  return [{ index: at, unmatched: true }];
}

/** The identifier under (or immediately before) the caret. */
export function wordAt(source, caret = source.length) {
  if (!source) return null;
  let at = caret;
  if (at >= source.length || !/[A-Za-z0-9_$]/.test(source[at])) at = caret - 1;
  if (at < 0 || !/[A-Za-z0-9_$]/.test(source[at])) return null;
  let start = at;
  let end = at + 1;
  while (start > 0 && /[A-Za-z0-9_$]/.test(source[start - 1])) start -= 1;
  while (end < source.length && /[A-Za-z0-9_$]/.test(source[end])) end += 1;
  const word = source.slice(start, end);
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(word) ? { word, start, end } : null;
}

/** Every code occurrence of the identifier under the caret, capped for large files. */
export function wordOccurrences(source, caret = source.length, language = 'ruby', limit = 120) {
  const found = wordAt(source, caret);
  if (!found || found.word.length < 2 || keywords.has(found.word)) return [];
  const mask = codeMask(source, language);
  const pattern = new RegExp(`\\b${found.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
  const ranges = [];
  for (const match of source.matchAll(pattern)) {
    if (ranges.length >= limit) break;
    if (isCodeAt(mask, match.index)) ranges.push({ start: match.index, end: match.index + found.word.length });
  }
  return ranges;
}

/**
 * Ranges for Ctrl+D. A collapsed caret uses the identifier under it; an
 * explicit identifier selection is kept exactly. Whitespace, punctuation and
 * language keywords deliberately produce no replace-all surface.
 */
export function similarWordRanges(source, start = 0, end = start, language = 'ruby', limit = 120) {
  if (typeof source !== 'string' || start < 0 || end < start || end > source.length) return [];
  const selected = end > start ? source.slice(start, end) : '';
  const candidate = selected
    ? (selected.length <= 80 && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(selected) ? selected : '')
    : wordAt(source, start)?.word || '';
  if (!candidate || candidate.length < 2 || keywords.has(candidate)) return [];
  const mask = codeMask(source, language);
  const pattern = new RegExp(`\\b${candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
  const ranges = [];
  for (const match of source.matchAll(pattern)) {
    if (ranges.length >= limit) break;
    if (isCodeAt(mask, match.index)) ranges.push({start: match.index, end: match.index + candidate.length});
  }
  return ranges;
}

/** Apply replacements to non-overlapping ranges in one pass. */
export function replaceAllRanges(source, ranges, replacement = '') {
  if (typeof source !== 'string' || !Array.isArray(ranges) || !ranges.length) {
    return {changed: false, text: source, count: 0, selectionStart: 0, selectionEnd: 0};
  }
  const text = String(replacement);
  const ordered = ranges
    .filter(range => range && Number.isInteger(range.start) && Number.isInteger(range.end) && range.start >= 0 && range.end >= range.start && range.end <= source.length)
    .sort((left, right) => left.start - right.start);
  let cursor = 0;
  let output = '';
  let count = 0;
  let firstStart = 0;
  for (const range of ordered) {
    if (range.start < cursor) continue;
    output += source.slice(cursor, range.start) + text;
    if (!count) firstStart = output.length - text.length;
    cursor = range.end;
    count += 1;
  }
  if (!count) return {changed: false, text: source, count: 0, selectionStart: 0, selectionEnd: 0};
  output += source.slice(cursor);
  return {
    changed: output !== source,
    text: output,
    count,
    selectionStart: firstStart,
    selectionEnd: firstStart + text.length
  };
}

/**
 * Select the word under the caret, or move the selection to the next exact
 * occurrence of the selected text. This mirrors the first step of VS Code's
 * Ctrl+D flow without pretending a textarea can hold multiple cursors.
 */
export function nextOccurrence(source, start = 0, end = start) {
  if (start !== end) {
    const query = source.slice(start, end);
    if (!query) return null;
    let found = source.indexOf(query, end);
    if (found < 0) found = source.indexOf(query, 0);
    return found < 0 ? null : {start: found, end: found + query.length};
  }
  const word = wordAt(source, start);
  return word ? {start: word.start, end: word.end} : null;
}
