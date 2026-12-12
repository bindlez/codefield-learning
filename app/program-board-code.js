// Code visualization for Program Board.
//
// The inspector shows the selected step as a small function with its live
// parameters. The runtime can also copy the whole pipeline as runnable-looking
// JavaScript. Both views are generated from the same values the runtime uses.

import {formatFieldValue, formatValue, parseSource, scriptById} from './program-board-model.js';

const EFFECTS = Object.freeze({
  trim: {mode: 'letter case'},
  replace: {find: 'search text', with: 'replacement', all: 'replace every match'},
  validate: {rule: 'validation rule', expected: 'expected text', min: 'minimum length', stopOnFail: 'stop the pipeline'},
  number: {operation: 'number operation', min: 'lower bound', max: 'upper bound', stopOnFail: 'stop the pipeline'},
  branch: {condition: 'branch test', expected: 'compare value', stopOnFail: 'stop the pipeline'},
  guard: {from: 'allowed state', to: 'next state', stopOnFail: 'stop the pipeline'},
  retry: {maxAttempts: 'attempt limit', succeedOn: 'successful attempt', delay: 'simulated delay', stopOnFail: 'stop the pipeline'},
  format: {template: 'output template', uppercase: 'letter case'},
  log: {label: 'event label', level: 'event level'},
  output: {label: 'result label', format: 'serialization'}
});

function literalFor(field, value) {
  if (field.type === 'text' || field.type === 'select') return JSON.stringify(String(value));
  if (field.type === 'boolean') return value ? 'true' : 'false';
  return String(Number(value));
}

export function fieldEffect(scriptId, key) {
  return EFFECTS[scriptId]?.[key] || 'drives the step';
}

export function buildStepView(component, script, step = null) {
  const fields = script.fields.map(field => {
    const value = component.values[field.key];
    return {
      key: field.key,
      label: field.label,
      type: field.type,
      value,
      literal: literalFor(field, value),
      display: formatFieldValue(field, value),
      effect: fieldEffect(script.id, field.key)
    };
  });
  const lines = [
    {kind: 'comment', text: `// ${script.group.toLowerCase()} step${step ? ' ' + (step.index + 1) : ''}`},
    {kind: 'signature', script: script.id},
    ...fields.map(field => ({kind: 'field', ...field})),
    {kind: 'comment', text: `// returns ${step ? formatValue(step.after) : 'the next value'}`},
    {kind: 'close'}
  ];
  return {
    filename: script.id + '.step.js',
    name: script.name,
    lines,
    fields,
    bindings: fields.map(field => ({
      key: field.key,
      label: field.label,
      display: field.display,
      effect: field.effect
    }))
  };
}

export function sourceText(view) {
  return view.lines.map(line => {
    if (line.kind === 'comment') return line.text;
    if (line.kind === 'signature') return `function ${line.script}(value, options) {`;
    if (line.kind === 'close') return '}';
    return `  const ${line.key} = ${line.literal}; // ${line.effect}`;
  }).join('\n');
}

export function buildPipelineSource(board, result = null) {
  const source = board?.source ?? '';
  const sourceType = board?.sourceType || 'text';
  const parsed = parseSource(source, sourceType);
  const lines = ['// Program Board pipeline pseudocode'];
  if (parsed.error) {
    lines.push(`// source error: ${parsed.error}`);
    lines.push('let value = null; // fix the source value before running');
  } else if (sourceType === 'json') {
    lines.push(`let value = JSON.parse(${JSON.stringify(String(source))});`);
  } else if (sourceType === 'number') {
    lines.push(`let value = ${String(parsed.value)};`);
  } else {
    lines.push(`let value = ${JSON.stringify(String(source))};`);
  }
  const steps = new Map((result?.steps || []).map(step => [step.componentId, step]));
  const blocked = new Set((result?.blocked || []).map(step => step.componentId));
  const components = (board?.components || []).filter(component => component.enabled !== false);
  components.forEach((component, index) => {
    const script = scriptById(component.scriptId);
    if (!script) return;
    const step = steps.get(component.id);
    if (result && !step) {
      const reason = blocked.has(component.id) ? 'blocked by an earlier step' : 'not run';
      lines.push(`// ${index + 1}. ${script.name} · ${reason}`);
      return;
    }
    const status = step ? ` · ${step.status}` : '';
    const message = step?.message ? ` · ${step.message}` : '';
    lines.push(`// ${index + 1}. ${script.name}${status}${message}`);
    const options = script.fields.map(field => {
      const value = component.values[field.key];
      return `${field.key}: ${literalFor(field, value)}`;
    }).join(', ');
    lines.push(`value = ${script.id}(value, { ${options} });`);
  });
  lines.push(`// final: ${result?.error ? 'not run (source error)' : result ? formatValue(result.finalValue) : 'not run yet'}`);
  return lines.join('\n');
}
