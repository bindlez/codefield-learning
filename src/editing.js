// Pure text operations behind the editor's duplicate/indent keys. They return the
// replacement range so the caller can apply it with the browser's undo history.
const lineStartAt = (source, index) => source.lastIndexOf('\n', Math.max(0, index - 1)) + 1;
const lineEndAt = (source, index) => {
  const end = source.indexOf('\n', Math.max(0, index));
  return end < 0 ? source.length : end;
};

/** Duplicate the line(s) touched by the selection. */
export function duplicateLines(source, start = 0, end = start) {
  const from = lineStartAt(source, start);
  const to = lineEndAt(source, Math.max(start, end));
  const lastLine = to === source.length;
  const block = source.slice(from, to);
  const insertion = lastLine ? '\n' + block : block + '\n';
  const at = lastLine ? to : to + 1;
  return {
    changed: true,
    at,
    insertion,
    selectionStart: from + insertion.length,
    selectionEnd: from + insertion.length + block.length
  };
}

/** Insert a new line below the caret's line, keeping its indentation. */
export function insertLineBelow(source, start = 0) {
  const from = lineStartAt(source, start);
  const to = lineEndAt(source, start);
  const line = source.slice(from, to);
  const indent = (line.match(/^[\t ]*/) || [''])[0];
  const insertion = '\n' + indent;
  const at = to;
  return {
    changed: true,
    from: at,
    to: at,
    text: insertion,
    selectionStart: at + insertion.length,
    selectionEnd: at + insertion.length
  };
}

/** Prefix the selected lines with one indentation unit. */
export function indentLines(source, start, end = start, unit = '  ') {
  if (start === end) return { changed: false };
  const from = lineStartAt(source, start);
  const to = lineEndAt(source, Math.max(start, end - 1));
  const lines = source.slice(from, to).split('\n');
  return {
    changed: true,
    from,
    to,
    text: lines.map(line => unit + line).join('\n'),
    selectionStart: start + unit.length,
    selectionEnd: end + unit.length * lines.length
  };
}

/** Remove up to one indentation unit from the selected lines. */
export function outdentLines(source, start, end = start, unit = '  ') {
  if (start === end) return { changed: false };
  const from = lineStartAt(source, start);
  const to = lineEndAt(source, Math.max(start, end - 1));
  const lines = source.slice(from, to).split('\n');
  let removedFirst = 0;
  let removedTotal = 0;
  const text = lines.map((line, index) => {
    let removed = 0;
    if (line.startsWith('\t')) removed = 1;
    else {
      const spaces = (line.match(/^ +/) || [''])[0].length;
      removed = Math.min(spaces, Math.max(1, unit.length));
    }
    if (index === 0) removedFirst = Math.min(removed, Math.max(0, start - from));
    removedTotal += removed;
    return line.slice(removed);
  }).join('\n');
  if (text === source.slice(from, to)) return { changed: false };
  return {
    changed: true,
    from,
    to,
    text,
    selectionStart: Math.max(from, start - removedFirst),
    selectionEnd: Math.max(from, end - removedTotal)
  };
}
