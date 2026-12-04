// Small, language-agnostic scanning used by editor decorations and formatting.
// It is deliberately lexical: it never evaluates code and never tries to parse it.
const lineComments = { python: '#', ruby: '#', crystal: '#', elixir: '#' };
const blockComments = new Set(['c', 'cpp', 'csharp', 'java', 'javascript', 'go', 'rust']);

const regexKeywords = new Set(['return', 'typeof', 'instanceof', 'case', 'in', 'of', 'yield', 'await', 'delete', 'void', 'throw', 'else', 'do', 'when', 'if', 'unless', 'while', 'until', 'and', 'or', 'not', 'then']);

function regexStart(source, index) {
  let before = index - 1;
  while (before >= 0 && /\s/.test(source[before])) before -= 1;
  if (before < 0) return true;
  if (source[before] === '>' && source[before - 1] === '=') return true;
  if ('=(:,[!&|?;{~'.includes(source[before])) return true;
  if (!/[A-Za-z_]/.test(source[before])) return false;
  let start = before;
  while (start > 0 && /[A-Za-z_]/.test(source[start - 1])) start -= 1;
  return regexKeywords.has(source.slice(start, before + 1));
}

function regexEnd(source, index) {
  let inClass = false;
  for (let i = index + 1; i < source.length; i++) {
    const char = source[i];
    if (char === '\n') return -1;
    if (char === '\\') { i += 1; continue; }
    if (char === '[') { inClass = true; continue; }
    if (char === ']') { inClass = false; continue; }
    if (char === '/' && !inClass) {
      let end = i + 1;
      while (end < source.length && /[a-z]/i.test(source[end])) end += 1;
      return end - 1;
    }
  }
  return -1;
}

function rustLifetime(source, index) {
  // 'a' is a character literal; 'a (no closing quote) is a lifetime.
  return !/^'(?:\\.|[^'\\])'/.test(source.slice(index, index + 4));
}

function heredocMarkers(source, index) {
  const openingEnd = source.indexOf('\n', index);
  const line = source.slice(index, openingEnd < 0 ? source.length : openingEnd);
  const markers = [];
  const pattern = /<<([~-]?)(?:(["'])([A-Za-z_]\w*)\2|([A-Za-z_]\w*))/g;
  for (const match of line.matchAll(pattern)) {
    const before = source[index + match.index - 1];
    if (before && /[\w$]/.test(before)) continue;
    markers.push({indented: Boolean(match[1]), marker: match[3] || match[4]});
  }
  return markers;
}

function heredocEnd(source, index, heredoc) {
  const openingEnd = source.indexOf('\n', index);
  if (openingEnd < 0) return -1;
  let cursor = openingEnd + 1;
  while (cursor <= source.length) {
    const lineEnd = source.indexOf('\n', cursor);
    const stop = lineEnd < 0 ? source.length : lineEnd;
    const line = source.slice(cursor, stop).replace(/\r$/, '');
    const candidate = heredoc.indented ? line.trim() : line.trimEnd();
    if (candidate === heredoc.marker) return stop - 1;
    if (lineEnd < 0) break;
    cursor = lineEnd + 1;
  }
  return -1;
}

function heredocEndForLine(source, index) {
  const markers = heredocMarkers(source, index);
  let end = -1;
  for (const marker of markers) end = Math.max(end, heredocEnd(source, index, marker));
  return end;
}

/** Return a mask where 1 marks a character that is code. */
export function codeMask(source, language = 'ruby') {
  const mask = new Uint8Array(source.length);
  const line = lineComments[language];
  const block = blockComments.has(language);
  let quote = '';
  let escaped = false;
  let inBlock = false;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (inBlock) {
      if (char === '*' && source[index + 1] === '/') { index += 1; inBlock = false; }
      continue;
    }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (char === '\\') { escaped = true; continue; }
      if (char === quote) quote = '';
      continue;
    }
    if ((language === 'ruby' || language === 'crystal') && char === '<' && source[index + 1] === '<') {
      const end = heredocEndForLine(source, index);
      if (end >= 0) {
        index = end;
        continue;
      }
      if (heredocMarkers(source, index).length) break;
    }
    if (language === 'python') {
      const triple = source.startsWith('"""', index) ? '"""' : source.startsWith("'''", index) ? "'''" : '';
      if (triple) {
        const close = source.indexOf(triple, index + 3);
        if (close < 0) break;
        index = close + 2;
        continue;
      }
    }
    if ((language === 'ruby' || language === 'crystal') && (index === 0 || source[index - 1] === '\n') && /^=begin\b/.test(source.slice(index, index + 7))) {
      const close = source.indexOf('=end', index);
      if (close < 0) break;
      const endLine = source.indexOf('\n', close);
      index = endLine < 0 ? source.length : endLine;
      continue;
    }
    if (char === '"' || char === '`' || (char === "'" && !(language === 'rust' && rustLifetime(source, index)))) {
      quote = char;
      continue;
    }
    if (block && char === '/' && source[index + 1] === '*') { inBlock = true; index += 1; continue; }
    if (block && char === '/' && source[index + 1] === '/') {
      while (index < source.length && source[index] !== '\n') index += 1;
      continue;
    }
    if ((language === 'javascript' || language === 'ruby') && char === '/' && regexStart(source, index)) {
      const end = regexEnd(source, index);
      if (end > index) { index = end; continue; }
    }
    if (line && char === line) {
      while (index < source.length && source[index] !== '\n') index += 1;
      continue;
    }
    mask[index] = 1;
  }
  return mask;
}

export function isCodeAt(mask, index) {
  return index >= 0 && index < mask.length && mask[index] === 1;
}
