// Authoring helpers for the two Rustlings-derived paths.
// The Content SDK owns validation; these helpers keep the lesson data readable.

export const p = text => ({ type: 'prose', text });

export const rust = (source, caption = '', options = {}) => ({
  type: 'code',
  language: 'rust',
  code: source,
  caption,
  ...options
});

export const broken = (source, caption = '') => rust(source, caption, {
  runnable: false,
  label: 'Does not compile'
});

export const note = (title, text, tone = 'tip') => ({ type: 'callout', title, text, tone });

export const quiz = (question, options, answer, explain) => ({ type: 'quiz', question, options, answer, explain });

export const retrieval = (prompt, answer, hint = 'Say the rule in one sentence, then trace one tiny example by hand before revealing the answer.') => ({
  type: 'retrieval',
  prompt,
  answer,
  hint
});

// Upstream hints can be several paragraphs. The Content SDK caps one hint at
// 200 characters, so split long prose at word boundaries while preserving the
// whole hint across consecutive nudge entries.
export function hintChunks(text, max = 200) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const chunks = [];
  let current = '';
  for (const word of words) {
    if (!current) current = word;
    else if (current.length + 1 + word.length <= max) current += ' ' + word;
    else { chunks.push(current); current = word; }
  }
  if (current) chunks.push(current);
  return chunks.flatMap(chunk => chunk.length <= max ? [chunk] : chunk.match(new RegExp(`.{1,${max}}`, 'g')) || []);
}

const escapeHtml = text => String(text).replace(/[&<>]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character]);
const inlineCode = step => escapeHtml(step).replace(/`([^`]+)`/g, '<code>$1</code>');

export const drill = (steps, title = 'Practice ladder') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${inlineCode(step)}</li>`).join('') + '</ol>'
});

export const mission = (steps, title = 'Studio session') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${escapeHtml(step)}</li>`).join('') + '</ol>'
});

export const bookMap = (sections, noteText = '') => ({
  type: 'callout',
  tone: 'note',
  title: 'Book map',
  text: `Covers The Rust Programming Language, ${sections}.${noteText ? ' ' + noteText : ''} The explanations and exercises here are original; the Book and the standard library documentation remain the authority.`
});

function codeText(value) {
  if (typeof value !== 'string' || !value.includes('\\n')) return value;
  let output = '';
  let inString = false;
  let escaped = false;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (character === '"' && !escaped) inString = !inString;
    const charLiteralNewline = value[index - 1] === "'" && value[index + 2] === "'";
    if (!inString && !charLiteralNewline && character === '\\' && value[index + 1] === 'n') {
      output += '\n';
      index += 1;
      escaped = false;
      continue;
    }
    output += character;
    escaped = character === '\\' && !escaped;
  }
  return output;
}

/**
 * A runnable lab. `expected` is exact output by default; pass
 * `{ match: 'contains', expected: marker }` for an upstream exercise whose
 * harness prints a success marker after arbitrary program output.
 */
export const lab = (title, task, starter, expected, hints, solution, loot, options = {}) => ({
  type: 'lab',
  title,
  task,
  language: 'rust',
  starter: codeText(starter),
  expected: codeText(options.expected ?? expected),
  match: options.match || 'exact',
  hints,
  solution: codeText(solution),
  loot
});

export const checkpoint = (prompt, starter, expected, hints, solution) => ({
  language: 'rust',
  prompt,
  starter: codeText(starter),
  expect: typeof expected === 'string' ? { kind: 'output', value: codeText(expected) } : expected,
  hints,
  solution: codeText(solution)
});

export const containsCheckpoint = (prompt, starter, marker, hints, solution) => ({
  language: 'rust',
  prompt,
  starter: codeText(starter),
  expect: { kind: 'contains', values: [marker] },
  hints,
  solution: codeText(solution)
});
