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

function inferredCondition(source, steps, index) {
  const step = steps[index];
  if (!step || step.event !== 'line') return null;
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const text = lines[step.line - 1] || '';
  const match = text.match(/^\s*(if|elsif|unless|while|until)\b(.*)$/);
  if (!match) return null;
  // An inline body cannot be distinguished from the condition by line events.
  if (/\bthen\b\s*\S/.test(match[2]) || (match[1] !== 'elsif' && /:\s*\S/.test(match[2]))) return null;
  let next = null;
  for (let cursor = index + 1; cursor < steps.length; cursor += 1) {
    if (steps[cursor].line !== step.line) { next = steps[cursor]; break; }
  }
  if (!next) return null;
  const nextText = lines[next.line - 1] || '';
  const indent = (text.match(/^\s*/) || [''])[0].length;
  const nextIndent = (nextText.match(/^\s*/) || [''])[0].length;
  const exits = /^\s*(?:else|elsif|end|\})\b/.test(nextText);
  // TRUE means the guarded branch/body ran; FALSE means execution skipped it.
  const truth = !exits && nextIndent > indent;
  return {truth, text: text.trim().replace(/\s+/g, ' ')};
}

export function rawPracticeSteps(logs, language = '', source = '') {
  const lines = Array.isArray(logs) ? logs : String(logs ?? '').split(/\r?\n/);
  const steps = [];
  let lastStep = null;
  const ruby = language === 'ruby';
  for (const line of lines) {
    if (String(line).startsWith('__CODEFIELD_CASE__')) break;
    const match = OBSERVATION.exec(String(line));
    if (!match) {
      const text = String(line);
      if (lastStep && text.trim()) lastStep.outputDelta = (lastStep.outputDelta || '') + text + '\n';
      continue;
    }
    let values;
    try { values = JSON.parse(match[2]); } catch { continue; }
    if (!values || typeof values !== 'object' || Array.isArray(values)) continue;
    let event = ruby ? 'line' : 'assignment';
    let result;
    const variables = [];
    for (const [name, value] of Object.entries(values)) {
      if (name === 'Return') { event = 'return'; result = value; continue; }
      if (name === 'Iteration') { event = 'iteration'; result = value; continue; }
      if (name === 'Condition') { event = 'condition'; result = value; continue; }
      variables.push({ name, value });
    }
    const step = { line: Number(match[1]), event, variables, ...(ruby && event === 'line' ? { semantics: 'before' } : {}), ...(result === undefined ? {} : { result }) };
    steps.push(step);
    lastStep = step;
    if (steps.length >= 120) break;
  }
  // Ruby and Python line hooks do not expose the evaluated condition. The next
  // executed line still tells us which side of a simple branch was taken, so
  // enrich those canonical observations instead of duplicating the runtime.
  if (!ruby && language !== 'python') return steps;
  for (let index = 0; index < steps.length; index += 1) {
    const condition = inferredCondition(source, steps, index);
    if (condition) {
      steps[index] = {...steps[index], event: 'condition', result: condition.truth};
    }
  }
  return steps;
}

export function traceFromPracticeLogs(logs, language, source, options = {}) {
  const rawSteps = rawPracticeSteps(logs, language, source);
  if (!rawSteps.length) return null;
  return buildTrace({
    language,
    source,
    rawSteps,
    limits: { steps: 120, ...(options.limits || {}) }
  });
}
