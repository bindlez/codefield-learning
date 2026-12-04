// Authoring helpers for the 30-mission Rust Mastery track.
// Content stays declarative; the Content SDK owns validation and Learn rendering.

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

/** A read-only file listing for project layouts. */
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

export const mission = steps => ({
  type: 'callout',
  tone: 'note',
  title: '80-minute mission',
  html: '<ol>' + steps.map(step => `<li>${escapeHtml(step)}</li>`).join('') + '</ol>'
});

export const bookMap = (sections, noteText = '') => ({
  type: 'callout',
  tone: 'note',
  title: 'Book map',
  text: `Covers The Rust Programming Language, ${sections}.${noteText ? ' ' + noteText : ''} Every explanation and exercise here is original; the Book and the standard library docs are the authority on compiler behaviour.`
});

export const checkpoint = (prompt, starter, expected, hints, solution) => ({
  language: 'rust',
  prompt,
  starter,
  expect: typeof expected === 'string' ? { kind: 'output', value: expected } : expected,
  hints,
  solution
});
