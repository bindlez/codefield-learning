// Pure scene model for the execution visualizer.
//
// A scene is built only from canonical trace steps. It never parses runtime
// output, evaluates displayed values, or invents variables. The renderer can
// therefore draw the same scene for Practice, the LeetCode panel, and the
// editor overlay without each surface growing its own trace parser.

export const SCENE_EVENT_LABELS = Object.freeze({
  start: 'Start',
  line: 'Line',
  condition: 'Condition',
  iteration: 'Iteration',
  assignment: 'Assignment',
  mutation: 'Mutation',
  call: 'Call',
  return: 'Return',
  output: 'Output',
  exception: 'Exception',
  end: 'End'
});

export const SCENE_EVENT_TONES = Object.freeze({
  start: 'slate',
  line: 'slate',
  condition: 'gold',
  iteration: 'violet',
  assignment: 'mint',
  mutation: 'mint',
  call: 'violet',
  return: 'violet',
  output: 'blue',
  exception: 'coral',
  end: 'slate'
});

const MAX_CELLS = 14;
const MAX_VARIABLES = 8;

export function eventLabel(event) {
  return SCENE_EVENT_LABELS[event] || 'Line';
}

export function eventTone(event) {
  return SCENE_EVENT_TONES[event] || 'slate';
}

function textOf(value, fallback = '—') {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object' && typeof value.display === 'string') return value.display;
  return String(value);
}

function unquote(text) {
  const value = String(text ?? '');
  if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
    return value.slice(1, -1);
  }
  return value;
}

/**
 * Split a flat array display into visual cells. Nested collections are left as
 * a readable collection card instead of pretending the renderer understands
 * their full structure.
 */
export function arrayCells(display) {
  const text = String(display ?? '').trim();
  if (!text.startsWith('[') || !text.endsWith(']')) return null;
  const body = text.slice(1, -1).trim();
  if (!body) return [];
  let quote = '';
  let escaped = false;
  let depth = 0;
  let current = '';
  const parts = [];
  for (const character of body) {
    if (escaped) {
      current += character;
      escaped = false;
      continue;
    }
    if (character === '\\') {
      current += character;
      escaped = true;
      continue;
    }
    if (quote) {
      current += character;
      if (character === quote) quote = '';
      continue;
    }
    if (character === '"' || character === "'") {
      current += character;
      quote = character;
      continue;
    }
    if (character === '[' || character === '{' || character === '(') depth++;
    if (character === ']' || character === '}' || character === ')') depth--;
    if (character === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += character;
  }
  if (quote || depth !== 0 || body.includes('[') || body.includes('{')) return null;
  if (current.trim() || body.endsWith(',')) parts.push(current.trim());
  if (parts.length > 40) return null;
  return parts.slice(0, MAX_CELLS).map(part => {
    const clean = part.trim();
    if (!clean) return '·';
    return unquote(clean);
  });
}

/**
 * Describe one canonical variable descriptor as a small visual primitive.
 */
export function sceneValue(variable = {}) {
  const name = typeof variable.name === 'string' ? variable.name : 'value';
  const display = textOf(variable.display ?? variable.value);
  const type = String(variable.type || '');
  const info = {
    name,
    type: type || 'Value',
    display,
    changed: Boolean(variable.changed),
    missing: Boolean(variable.missing),
    truncated: Boolean(variable.truncated)
  };

  const cells = arrayCells(display);
  if ((type === 'Array' || /^\[[\s\S]*\]$/.test(display)) && cells) {
    const size = Number.isInteger(variable.size) ? variable.size : cells.length;
    return {...info, kind: 'array', cells, size, label: size + (size === 1 ? ' item' : ' items')};
  }

  if (type === 'String' || /^(['"])[\s\S]*\1$/.test(display)) {
    const value = unquote(display);
    const characters = [...value].slice(0, MAX_CELLS);
    return {...info, kind: 'string', characters, size: [...value].length};
  }

  if (type === 'Integer' || type === 'Float' || type === 'BigInt' || /^-?\d+(?:\.\d+)?$/.test(display)) {
    const value = Number(display.replace(/_/g, ''));
    if (Number.isFinite(value)) {
      return {
        ...info,
        kind: 'number',
        number: value,
        magnitude: Math.max(0, Math.min(1, Math.log10(Math.abs(value) + 1) / 4))
      };
    }
  }

  if (type === 'Boolean' || display === 'true' || display === 'false' || display === 'True' || display === 'False') {
    return {...info, kind: 'boolean', boolean: /^true$/i.test(display)};
  }

  if (type === 'Map' || type === 'Set' || type === 'Object' || /^[\[{<]/.test(display)) {
    const size = Number.isInteger(variable.size) ? variable.size : null;
    return {...info, kind: 'collection', size, label: size === null ? 'collection' : size + (size === 1 ? ' entry' : ' entries')};
  }

  return {...info, kind: 'scalar'};
}

function variablesOf(step) {
  if (!step) return [];
  const snapshot = step.snapshot && Array.isArray(step.snapshot.vars) ? step.snapshot.vars : null;
  const list = snapshot || (Array.isArray(step.variables) ? step.variables : []);
  return list.filter(variable => variable && typeof variable.name === 'string');
}

/**
 * Merge one step's values with the previous step so changed, new, and
 * disappearing bindings are all visible in the scene.
 */
export function sceneVariables(step, previous = null) {
  const current = variablesOf(step);
  const before = new Map(variablesOf(previous).map(variable => [variable.name, textOf(variable.display ?? variable.value)]));
  const currentNames = new Set(current.map(variable => variable.name));
  const changedPaths = Array.isArray(step?.changes) ? step.changes : [];
  const changedNames = new Set(changedPaths.map(change => String(change.path || '').split(/[.[\]]/)[0]).filter(Boolean));

  const values = current.map(variable => {
    const display = textOf(variable.display ?? variable.value);
    const changed = before.has(variable.name) && (before.get(variable.name) !== display || changedNames.has(variable.name));
    return sceneValue({...variable, changed});
  });

  for (const [name, display] of before) {
    if (currentNames.has(name) || values.length >= MAX_VARIABLES) continue;
    values.push(sceneValue({name, display, missing: true}));
  }

  return values.slice(0, MAX_VARIABLES).sort((a, b) => Number(a.missing) - Number(b.missing));
}

/**
 * A bounded source window around the active line.
 */
export function codeWindow(source, activeLine = 1, radius = 5) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const total = lines.length;
  const active = Math.max(1, Math.min(total || 1, Number(activeLine) || 1));
  const reach = Math.max(1, Math.min(9, Number(radius) || 5));
  const from = Math.max(1, active - reach);
  const to = Math.min(total || 1, active + reach);
  return {
    active,
    from,
    to,
    total,
    lines: lines.slice(from - 1, to).map((text, index) => ({
      number: from + index,
      text,
      active: from + index === active
    }))
  };
}

function resultText(step) {
  if (!step || step.result === undefined || step.result === null) return '';
  return textOf(step.result);
}

function stepLine(step, fallback) {
  const line = Number(step?.line);
  return Number.isInteger(line) && line > 0 ? line : fallback;
}

function clampIndex(index, length) {
  if (!length) return 0;
  const number = Number(index);
  return Number.isFinite(number) ? Math.max(0, Math.min(length - 1, Math.floor(number))) : 0;
}

/**
 * Build the complete visual model for one step of a canonical trace.
 */
export function buildSceneModel({source = '', steps = [], index = 0} = {}) {
  const list = Array.isArray(steps) ? steps.filter(step => step && typeof step === 'object') : [];
  if (!list.length) {
    const window = codeWindow(source, 1, 5);
    return {
      empty: true,
      index: 0,
      total: 0,
      step: null,
      previous: null,
      event: 'idle',
      eventLabel: 'Waiting',
      tone: 'slate',
      activeLine: 1,
      source: String(source ?? ''),
      code: window,
      variables: [],
      changed: 0,
      result: '',
      story: 'Run the code to wake the scene.',
      output: '',
      trail: [],
      stats: {steps: 0, values: 0, changes: 0, line: 1}
    };
  }

  const at = clampIndex(index, list.length);
  const step = list[at];
  const previous = at > 0 ? list[at - 1] : null;
  const activeLine = stepLine(step, stepLine(previous, 1));
  const text = String(source || step.source || '');
  const code = codeWindow(text, activeLine, 5);
  const variables = sceneVariables(step, previous);
  const counts = new Map();
  for (const item of list) {
    const line = Number(item.line);
    if (Number.isInteger(line) && line > 0) counts.set(line, (counts.get(line) || 0) + 1);
  }
  code.lines = code.lines.map(line => ({...line, visits: counts.get(line.number) || 0}));

  const from = Math.max(0, at - 23);
  const trail = list.slice(from, at + 1).map((item, offset) => ({
    index: from + offset,
    line: stepLine(item, activeLine),
    event: String(item.event || 'line'),
    tone: eventTone(item.event),
    changed: Array.isArray(item.changes) && item.changes.length > 0,
    active: from + offset === at
  }));

  const changed = variables.filter(value => value.changed).length;
  const story = step.story || step.detail || (resultText(step) ? 'Returned ' + resultText(step) : '') || '';
  return {
    empty: false,
    index: at,
    total: list.length,
    step,
    previous,
    event: String(step.event || 'line'),
    eventLabel: eventLabel(step.event),
    tone: eventTone(step.event),
    activeLine,
    source: text,
    code,
    variables,
    changed,
    result: resultText(step),
    story,
    output: String(step.outputDelta || ''),
    trail,
    stats: {
      steps: list.length,
      values: variables.filter(value => !value.missing).length,
      changes: changed,
      line: activeLine
    }
  };
}

/**
 * A compact sentence for the canvas label and screen-reader live region.
 */
export function sceneSummary(model) {
  if (!model || model.empty) return 'No execution yet. Run the code to wake the scene.';
  const values = model.variables
    .filter(value => !value.missing)
    .slice(0, 4)
    .map(value => value.name + ' ' + value.display)
    .join(', ');
  return `Step ${model.index + 1} of ${model.total}, ${model.eventLabel.toLowerCase()} on line ${model.activeLine}.`
    + (values ? ' ' + values + '.' : '')
    + (model.changed ? ' ' + model.changed + ' changed.' : '');
}
