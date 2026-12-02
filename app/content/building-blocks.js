// Small authoring helpers shared by the language paths. They keep the packs
// readable without hiding the declarative shape the Content SDK validates.

export const prose = text => ({ type: 'prose', text });
export const markup = html => ({ type: 'prose', html });

export const snippet = (language, code, caption = '', options = {}) => ({
  type: 'code',
  language,
  code,
  caption,
  ...options
});

export const callout = (title, text, tone = 'tip') => ({ type: 'callout', title, text, tone });

export const quiz = (question, options, answer, explain) => ({ type: 'quiz', question, options, answer, explain });

export const checkpoint = (language, prompt, starter, expected, hints, solution) => ({
  language,
  prompt,
  starter,
  expect: typeof expected === 'string' ? { kind: 'output', value: expected } : expected,
  hints,
  solution
});

/**
 * Attach one language's starter and reference solution while preserving any
 * other snippets/solutions the author supplies explicitly.
 */
export function authoredProblem({ language, starter, solution, snippets, solutions, ...fields }) {
  return {
    ...fields,
    language,
    starter,
    solution,
    snippets: { ...(starter ? { [language]: starter } : {}), ...(snippets || {}) },
    solutions: { ...(solution ? { [language]: solution } : {}), ...(solutions || {}) }
  };
}