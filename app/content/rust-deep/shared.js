// Authoring helpers for Rust: The Deep Path.
// The Content SDK owns validation and rendering; these helpers only keep the
// seminar files readable.

export const p = text => ({ type: 'prose', text });

export const rust = (source, caption = '', options = {}) => ({
  type: 'code',
  language: 'rust',
  code: source,
  caption,
  ...options
});

/** A snippet that intentionally fails to compile, shown as evidence. */
export const broken = (source, caption = '') => rust(source, caption, {
  runnable: false,
  label: 'Does not compile'
});

export const shell = (source, caption = '') => rust(source, caption, {
  runnable: false,
  label: 'Shell'
});

/** A read-only file listing or project layout. */
export const file = (language, source, caption = '', label = '') => ({
  type: 'code',
  language,
  code: source,
  caption,
  runnable: false,
  ...(label ? { label } : {})
});

export const note = (title, text, tone = 'tip') => ({ type: 'callout', title, text, tone });

export const quiz = (question, options, answer, explain) => ({ type: 'quiz', question, options, answer, explain });

export const retrieval = (prompt, answer, hint = 'Say the rule in one sentence, then trace one tiny example by hand before revealing the answer.') => ({
  type: 'retrieval',
  prompt,
  answer,
  hint
});

const escapeHtml = text => String(text).replace(/[&<>]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character]);
const inlineCode = step => escapeHtml(step).replace(/`([^`]+)`/g, '<code>$1</code>');

export const drill = (steps, title = 'Practice ladder') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${inlineCode(step)}</li>`).join('') + '</ol>'
});

export const mission = (steps, title = '90-minute seminar') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${escapeHtml(step)}</li>`).join('') + '</ol>'
});

export const bookMap = (sections, noteText = '') => ({
  type: 'callout',
  tone: 'note',
  title: 'Book map',
  text: `Covers The Rust Programming Language, ${sections}.${noteText ? ' ' + noteText : ''} Every explanation and exercise here is original; the Book and the standard library docs are the authority on compiler behaviour.`
});

/**
 * Lab and checkpoint source is written as single-line strings so the lesson
 * files stay readable. Convert escaped newlines that separate statements into
 * real newlines, while leaving `\\n` inside a Rust string literal alone.
 */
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

export const lab = (title, task, starter, expected, hints, solution, loot) => ({
  type: 'lab',
  title,
  task,
  language: 'rust',
  starter: codeText(starter),
  expected: codeText(expected),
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
