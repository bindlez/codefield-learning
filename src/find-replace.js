import { replaceAllRanges } from './brackets.js';

const identifier = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function escapeLiteral(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : min));
}

/**
 * Find literal text in one pass. Whole-word mode only applies to identifiers,
 * so a query such as "a.b" keeps its literal meaning.
 */
export function findMatches(source, query, { matchCase = false, wholeWord = false, limit = 500 } = {}) {
  if (typeof source !== 'string' || typeof query !== 'string' || !query) return [];
  const max = Math.max(1, Math.floor(Number(limit) || 500));
  const expression = wholeWord && identifier.test(query)
    ? `\\b${escapeLiteral(query)}\\b`
    : escapeLiteral(query);
  const pattern = new RegExp(expression, matchCase ? 'g' : 'gi');
  const ranges = [];
  for (const match of source.matchAll(pattern)) {
    if (ranges.length >= max) break;
    ranges.push({ start: match.index, end: match.index + match[0].length });
  }
  return ranges;
}

/** The range index when the current selection is exactly one of the matches. */
export function matchIndexAt(ranges, start, end) {
  if (!Array.isArray(ranges) || start === end) return -1;
  return ranges.findIndex(range => range.start === start && range.end === end);
}

/**
 * The next match at or after the caret, or the previous one at or before it.
 * Both directions wrap, which is what Enter and Shift+Enter expect.
 */
export function nextMatch(ranges, caret = 0, direction = 1) {
  if (!Array.isArray(ranges) || !ranges.length) return null;
  const at = Math.max(0, Number(caret) || 0);
  if (direction < 0) {
    for (let index = ranges.length - 1; index >= 0; index -= 1) {
      if (ranges[index].end <= at) return ranges[index];
    }
    return ranges[ranges.length - 1];
  }
  return ranges.find(range => range.start >= at) || ranges[0];
}

/** Replace one exact range and return the new text and the new caret. */
export function replaceAt(source, start, end, replacement = '') {
  const text = String(source);
  const from = clamp(start, 0, text.length);
  const to = clamp(end, from, text.length);
  const value = String(replacement);
  return {
    changed: text.slice(from, to) !== value,
    text: text.slice(0, from) + value + text.slice(to),
    selectionStart: from,
    selectionEnd: from + value.length
  };
}

/** Replace every non-overlapping match in one pass. */
export function replaceMatches(source, ranges, replacement = '') {
  return replaceAllRanges(source, ranges, replacement);
}
