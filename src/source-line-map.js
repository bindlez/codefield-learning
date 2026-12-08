// Wrappers and C trace instrumentation compile generated source. Compiler
// diagnostics point at that generated file, so map the generated coordinates
// back to the editor lines before any card, frame or strict note sees them.

const FILE_LINE = /((?:[A-Za-z]:)?[^\s:()"']+\.(?:rs|cpp|cxx|cc|c|h|hpp|go|java|cs|py|rb|js|mjs|ts|cr|ex|exs)):(\d+)(?::(\d+))?/g;

export function mapCompilerLine(line, offset) {
  const value = Number(line);
  if (!Number.isInteger(value) || value <= 0 || !offset) return line ?? null;
  if (value <= offset) return null;
  return value - offset;
}

export function mapCompilerText(text, offset) {
  if (!offset || typeof text !== 'string' || !text) return text;
  const shift = value => (value > offset ? value - offset : value);
  return text
    .replace(FILE_LINE, (match, file, line, column) => {
      const mapped = shift(Number(line));
      return mapped === Number(line)
        ? match
        : `${file}:${mapped}${column ? ':' + column : ''}`;
    })
    .replace(/\bline (\d+)\b/g, (match, line) => {
      const mapped = shift(Number(line));
      return mapped === Number(line) ? match : `line ${mapped}`;
    })
    // Rust, GCC and Go echo source snippets as ` 12 | ...`. Shift that
    // gutter too, otherwise the full compiler detail contradicts the frame.
    .replace(/^(\s*)(\d+)(\s*\|)/gm, (match, indent, line, pipe) => {
      const mapped = shift(Number(line));
      return mapped === Number(line) ? match : `${indent}${mapped}${pipe}`;
    });
}

/**
 * Shift a compile result back onto the source the learner can edit. Every
 * generated coordinate — diagnostics, error prose and error frames — uses the
 * same offset; no caller has to remember which fields are generated.
 */
export function mapCompilerResult(result, offset) {
  if (!offset || !result || typeof result !== 'object') return result;
  const diagnostics = Array.isArray(result.diagnostics)
    ? result.diagnostics.map(entry => entry && typeof entry === 'object'
      ? {...entry, line: mapCompilerLine(entry.line, offset)}
      : entry)
    : result.diagnostics;
  let errorInfo = result.errorInfo;
  if (errorInfo && typeof errorInfo === 'object') {
    const line = mapCompilerLine(errorInfo.line, offset);
    const frames = Array.isArray(errorInfo.frames)
      ? errorInfo.frames.map(entry => entry && typeof entry === 'object'
        ? {...entry, line: mapCompilerLine(entry.line, offset)}
        : entry)
      : errorInfo.frames;
    errorInfo = {...errorInfo, line, frames};
  }
  return {
    ...result,
    ...(Array.isArray(result.diagnostics) ? {diagnostics} : {}),
    ...(result.errorInfo ? {errorInfo} : {}),
    ...(typeof result.error === 'string' ? {error: mapCompilerText(result.error, offset)} : {}),
    ...(typeof result.stderr === 'string' ? {stderr: mapCompilerText(result.stderr, offset)} : {})
  };
}
