// Authoring helpers for Learning to Learn.
//
// The course deliberately uses several representations of the same idea:
// prose, tables, worked examples, retrieval prompts, quizzes, and a reflective
// checkpoint. That is not "learning styles" matching; it is multiple encoding
// routes for every learner. See lesson 04.

export const p = text => ({ type: 'prose', html: `<p>${text}</p>` });

export const html = content => ({ type: 'prose', html: content });

export const note = (title, body, tone = 'note') => ({ type: 'callout', title, tone, html: body });

export const quiz = (question, options, answer, explain) => ({ question, options, answer, explain });

export const retrieval = (prompt, answer, hint = 'Answer from memory first. A rough answer you can correct beats a polished answer you copied.') => ({
  type: 'retrieval',
  prompt,
  answer,
  hint
});

const escapeHtml = value => String(value).replace(/[&<>]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[character]));

export const drill = (steps, title = 'Practice ladder') => note(
  title,
  '<ol>' + steps.map(step => `<li>${step}</li>`).join('') + '</ol>',
  'note'
);

export const mission = (steps, title = 'A focused practice seminar') => note(
  title,
  '<ol>' + steps.map(step => `<li>${escapeHtml(step)}</li>`).join('') + '</ol>',
  'note'
);

export const sources = items => note(
  'Sources and further reading',
  '<ul>' + items.map(([label, url, why]) => `<li><a href="${url}">${label}</a>${why ? ` — ${why}` : ''}</li>`).join('') + '</ul>',
  'note'
);

export const table = (headers, rows, caption = '') => html(
  `<table><thead><tr>${headers.map(header => `<th>${header}</th>`).join('')}</tr></thead>` +
  `<tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>` +
  (caption ? `<p><em>${caption}</em></p>` : '')
);

export const myth = (claim, verdict, correction) => note(
  `Myth check · ${verdict}`,
  `<p><strong>Claim:</strong> ${claim}</p><p>${correction}</p>`,
  verdict === 'Myth' ? 'warn' : 'tip'
);

/**
 * A reflective checkpoint. The editor is JavaScript because Learn's workbench
 * is a code surface, but the starter is deliberately comments: the learner is
 * writing a plan, not shipping a program. Mark the lesson done after running
 * the checkpoint; the coach can review the reflection.
 */
export const reflect = (prompt, starter, hints, solution = '') => ({
  language: 'javascript',
  prompt,
  starter,
  expect: { kind: 'self' },
  hints,
  solution
});
