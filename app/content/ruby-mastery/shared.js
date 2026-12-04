// Authoring helpers for the 30-mission Ruby Mastery track.
// Content stays declarative; the Content SDK owns validation and Learn rendering.

export const p = text => ({ type: 'prose', text });

export const code = (source, caption = '', options = {}) => ({
  type: 'code',
  language: 'ruby',
  code: source,
  caption,
  ...options
});

export const shell = (source, caption = '') => code(source, caption, {
  runnable: false,
  label: 'Shell'
});

export const erb = (source, caption = '') => code(source, caption, {
  runnable: false,
  label: 'ERB'
});

export const sinatra = (source, caption = '') => code(source, caption, {
  runnable: false,
  label: 'Ruby / Sinatra'
});

export const note = (title, text, tone = 'tip') => ({ type: 'callout', title, text, tone });

export const quiz = (question, options, answer, explain) => ({ type: 'quiz', question, options, answer, explain });

export const retrieval = (prompt, answer, hint = 'Name the rule first, then give one concrete example. If you get stuck, run a tiny case and inspect the value before revealing the answer.') => ({ type: 'retrieval', prompt, answer, hint });

export const drill = (steps, title = 'Practice ladder') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${step.replace(/`([^`]+)`/g, '<code>$1</code>')}</li>`).join('') + '</ol>'
});

export const mission = steps => ({
  type: 'callout',
  tone: 'note',
  title: '80-minute mission',
  html: '<ol>' + steps.map(step => `<li>${step}</li>`).join('') + '</ol>'
});

export const bookMap = (sections, noteText = '') => ({
  type: 'callout',
  tone: 'note',
  title: 'Book map',
  text: `Covers ${sections}.${noteText ? ' ' + noteText : ''} The explanations and exercises here are original.`
});

export const checkpoint = (prompt, starter, expected, hints, solution) => ({
  language: 'ruby',
  prompt,
  starter,
  expect: typeof expected === 'string' ? { kind: 'output', value: expected } : expected,
  hints,
  solution
});