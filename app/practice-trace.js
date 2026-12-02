// Practice runtimes emit one structured observation per line:
//
//   [step 3] {"nums":"[1, 2]", "count":"2"}          (JavaScript)
//   [line 3] {"nums": "[1, 2]", "Return": "2"}       (Python/Ruby)
//
// This adapter turns those observations into the same Trace 2.0 envelope used
// by every other editor surface. It never reads the formatted log itself as a
// second trace model; the canonical steps are the only objects handed to the UI.

import { buildTrace } from '../src/trace-normalize.js';

const OBSERVATION = /^\[(?:step|line) (\d+)\] (.*)$/;

export function rawPracticeSteps(logs, language = '') {
  const lines = Array.isArray(logs) ? logs : String(logs ?? '').split(/\r?\n/);
  const steps = [];
  const ruby = language === 'ruby';
  for (const line of lines) {
    if (String(line).startsWith('__CODEFIELD_CASE__')) break;
    const match = OBSERVATION.exec(String(line));
    if (!match) continue;
    let values;
    try { values = JSON.parse(match[2]); } catch { continue; }
    if (!values || typeof values !== 'object' || Array.isArray(values)) continue;
    let event = ruby ? 'line' : 'assignment';
    let result;
    const variables = [];
    for (const [name, value] of Object.entries(values)) {
      if (name === 'Return') { event = 'return'; result = value; continue; }
      if (name === 'Condition') { event = 'condition'; result = value; continue; }
      variables.push({ name, value });
    }
    steps.push({ line: Number(match[1]), event, variables, ...(ruby && event === 'line' ? { semantics: 'before' } : {}), ...(result === undefined ? {} : { result }) });
    if (steps.length >= 120) break;
  }
  return steps;
}

export function traceFromPracticeLogs(logs, language, source, options = {}) {
  const rawSteps = rawPracticeSteps(logs, language);
  if (!rawSteps.length) return null;
  return buildTrace({
    language,
    source,
    rawSteps,
    limits: { steps: 120, ...(options.limits || {}) }
  });
}
