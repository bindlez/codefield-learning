// Program Board model.
//
// A script is a small, pure step in a value pipeline. The board owns the
// ordered component instances, their parameters, and the source value. This
// module has no DOM dependency, so the runtime and presets can be tested
// without a browser.

export const PROGRAM_BOARD_VERSION = 1;
export const MAX_COMPONENTS = 8;

const numberField = (key, label, min, max, value, extra = {}) => ({
  key, label, type: 'range', min, max, step: 1, default: value, ...extra
});
const selectField = (key, label, value, options) => ({key, label, type: 'select', default: value, options});
const textField = (key, label, value, extra = {}) => ({key, label, type: 'text', default: value, ...extra});
const booleanField = (key, label, value) => ({key, label, type: 'boolean', default: value});

function labelOf(field, value) {
  return field.options?.find(option => option.value === value)?.label || String(value);
}

function textOf(value) {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    try { return JSON.stringify(value); } catch { return String(value); }
  }
  return String(value);
}

export const SCRIPT_LIBRARY = Object.freeze([
  {
    id: 'trim',
    name: 'Trim',
    glyph: '⌁',
    accent: '#8bffda',
    group: 'Text',
    blurb: 'Trim whitespace and normalize letter case.',
    summary: ['mode'],
    fields: [
      selectField('mode', 'Mode', 'trimLower', [
        {value: 'trim', label: 'Trim only'},
        {value: 'trimLower', label: 'Trim + lower'},
        {value: 'trimUpper', label: 'Trim + upper'},
        {value: 'title', label: 'Title case'}
      ])
    ],
    run(value, values) {
      let text = textOf(value).trim();
      if (values.mode === 'trimLower') text = text.toLowerCase();
      else if (values.mode === 'trimUpper') text = text.toUpperCase();
      else if (values.mode === 'title') {
        text = text.replace(/\S+/g, word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
      }
      return {value: text, status: 'pass', message: `Trimmed to ${text.length} characters.`};
    }
  },
  {
    id: 'replace',
    name: 'Replace',
    glyph: '⇄',
    accent: '#8ec8ff',
    group: 'Text',
    blurb: 'Replace one substring with another, once or everywhere.',
    summary: ['find', 'with', 'all'],
    fields: [
      textField('find', 'Find', ' ', {maxLength: 40}),
      textField('with', 'Replace with', '-', {maxLength: 40}),
      booleanField('all', 'Replace all', true)
    ],
    run(value, values) {
      const text = textOf(value);
      const find = String(values.find ?? '');
      if (!find) return {value: text, status: 'pass', message: 'No search text, so the value is unchanged.'};
      const next = values.all ? text.split(find).join(String(values.with ?? '')) : text.replace(find, String(values.with ?? ''));
      const count = values.all ? text.split(find).length - 1 : text.includes(find) ? 1 : 0;
      return {value: next, status: 'pass', message: `Replaced ${count} occurrence${count === 1 ? '' : 's'}.`};
    }
  },
  {
    id: 'validate',
    name: 'Validate',
    glyph: '✓',
    accent: '#ffd28a',
    group: 'Logic',
    blurb: 'Check a rule and stop the pipeline when the value fails.',
    summary: ['rule', 'expected', 'min'],
    fields: [
      selectField('rule', 'Rule', 'minLength', [
        {value: 'notEmpty', label: 'Not empty'},
        {value: 'minLength', label: 'Minimum length'},
        {value: 'contains', label: 'Contains'},
        {value: 'equals', label: 'Equals'}
      ]),
      textField('expected', 'Expected', '', {maxLength: 60}),
      numberField('min', 'Minimum length', 0, 40, 3),
      booleanField('stopOnFail', 'Stop on fail', true)
    ],
    run(value, values) {
      const text = textOf(value);
      let ok = true;
      let message = 'Validation passed.';
      if (values.rule === 'notEmpty') {
        ok = text.trim().length > 0;
        message = ok ? 'Value is not empty.' : 'Value is empty.';
      } else if (values.rule === 'minLength') {
        ok = text.length >= Number(values.min);
        message = ok ? `Length ${text.length} meets the minimum.` : `Length ${text.length} is below ${values.min}.`;
      } else if (values.rule === 'contains') {
        ok = text.includes(String(values.expected ?? ''));
        message = ok ? `Value contains “${values.expected}”.` : `Value does not contain “${values.expected}”.`;
      } else if (values.rule === 'equals') {
        ok = text === String(values.expected ?? '');
        message = ok ? `Value equals “${values.expected}”.` : `Value does not equal “${values.expected}”.`;
      }
      return {
        value,
        status: ok ? 'pass' : 'fail',
        message,
        stop: !ok && values.stopOnFail !== false
      };
    }
  },
  {
    id: 'number',
    name: 'Number',
    glyph: '№',
    accent: '#b7a7ff',
    group: 'Logic',
    blurb: 'Parse, clamp, round, or take the absolute value of a number.',
    summary: ['operation', 'min', 'max'],
    fields: [
      selectField('operation', 'Operation', 'parse', [
        {value: 'parse', label: 'Parse'},
        {value: 'clamp', label: 'Clamp'},
        {value: 'round', label: 'Round'},
        {value: 'abs', label: 'Absolute'}
      ]),
      numberField('min', 'Minimum', -1000, 1000, 0),
      numberField('max', 'Maximum', -1000, 1000, 100),
      booleanField('stopOnFail', 'Stop on fail', true)
    ],
    run(value, values) {
      let number = Number(value);
      if (!Number.isFinite(number)) {
        return {value, status: 'fail', message: `“${textOf(value)}” is not a number.`, stop: values.stopOnFail !== false};
      }
      if (values.operation === 'clamp') number = Math.min(Number(values.max), Math.max(Number(values.min), number));
      else if (values.operation === 'round') number = Math.round(number);
      else if (values.operation === 'abs') number = Math.abs(number);
      return {value: number, status: 'pass', message: `Number is ${number}.`};
    }
  },
  {
    id: 'branch',
    name: 'Branch',
    glyph: '⑂',
    accent: '#ff9c9c',
    group: 'Logic',
    blurb: 'Test a condition and stop when the branch is not taken.',
    summary: ['condition', 'expected'],
    fields: [
      selectField('condition', 'Condition', 'greater', [
        {value: 'truthy', label: 'Truthy'},
        {value: 'equals', label: 'Equals'},
        {value: 'greater', label: 'Greater than'},
        {value: 'less', label: 'Less than'}
      ]),
      textField('expected', 'Compare to', '18', {maxLength: 40}),
      booleanField('stopOnFail', 'Stop on fail', true)
    ],
    run(value, values) {
      let ok = false;
      if (values.condition === 'truthy') ok = Boolean(value) && value !== 'false' && value !== '0';
      else if (values.condition === 'equals') ok = textOf(value) === String(values.expected ?? '');
      else if (values.condition === 'greater') ok = Number(value) > Number(values.expected);
      else if (values.condition === 'less') ok = Number(value) < Number(values.expected);
      return {
        value,
        status: ok ? 'pass' : 'fail',
        message: ok ? 'Branch taken.' : 'Branch not taken.',
        stop: !ok && values.stopOnFail !== false
      };
    }
  },
  {
    id: 'guard',
    name: 'Guard',
    glyph: '⛨',
    accent: '#f0c987',
    group: 'State',
    blurb: 'Allow one state transition and reject every other state.',
    summary: ['from', 'to'],
    fields: [
      textField('from', 'From state', 'pending', {maxLength: 30}),
      textField('to', 'To state', 'paid', {maxLength: 30}),
      booleanField('stopOnFail', 'Stop on fail', true)
    ],
    run(value, values) {
      const current = textOf(value);
      const from = String(values.from ?? '');
      const to = String(values.to ?? '');
      if (current !== from) {
        return {
          value,
          status: 'fail',
          message: `Cannot move from “${current}” to “${to}”. Expected “${from}”.`,
          stop: values.stopOnFail !== false
        };
      }
      return {value: to, status: 'pass', message: `State moved from “${from}” to “${to}”.`};
    }
  },
  {
    id: 'retry',
    name: 'Retry',
    glyph: '↻',
    accent: '#ffb4bf',
    group: 'State',
    blurb: 'Simulate attempts and report which attempt succeeds.',
    summary: ['maxAttempts', 'succeedOn', 'delay'],
    fields: [
      numberField('maxAttempts', 'Max attempts', 1, 5, 3),
      numberField('succeedOn', 'Succeed on', 1, 5, 2),
      numberField('delay', 'Delay', 0, 1000, 250, {step: 50, unit: 'ms'}),
      booleanField('stopOnFail', 'Stop on fail', true)
    ],
    run(value, values) {
      const attempts = Number(values.maxAttempts);
      const success = Number(values.succeedOn);
      if (success <= attempts) {
        return {
          value,
          status: 'pass',
          message: `Succeeded on attempt ${success} after ${values.delay}ms.`
        };
      }
      return {
        value,
        status: 'fail',
        message: `Failed after ${attempts} attempt${attempts === 1 ? '' : 's'}.`,
        stop: values.stopOnFail !== false
      };
    }
  },
  {
    id: 'format',
    name: 'Format',
    glyph: '¶',
    accent: '#9fe9d1',
    group: 'Output',
    blurb: 'Wrap the current value in a readable template.',
    summary: ['template', 'uppercase'],
    fields: [
      textField('template', 'Template', 'Result: {value}', {maxLength: 80}),
      booleanField('uppercase', 'Uppercase', false)
    ],
    run(value, values) {
      let text = String(values.template ?? '{value}').split('{value}').join(textOf(value));
      if (values.uppercase) text = text.toUpperCase();
      return {value: text, status: 'pass', message: 'Formatted the value.'};
    }
  },
  {
    id: 'log',
    name: 'Log',
    glyph: '▤',
    accent: '#8ec8ff',
    group: 'Output',
    blurb: 'Record a labelled event without changing the value.',
    summary: ['label', 'level'],
    fields: [
      textField('label', 'Event label', 'Pipeline event', {maxLength: 60}),
      selectField('level', 'Level', 'info', [
        {value: 'info', label: 'Info'},
        {value: 'warn', label: 'Warning'},
        {value: 'error', label: 'Error'}
      ])
    ],
    run(value, values) {
      const level = values.level === 'warn' ? 'Warning' : values.level === 'error' ? 'Error' : 'Info';
      return {
        value,
        status: 'pass',
        message: `[${level}] ${values.label}`
      };
    }
  },
  {
    id: 'output',
    name: 'Output',
    glyph: '↗',
    accent: '#c9b8ff',
    group: 'Output',
    blurb: 'Name the result and choose how it is serialized.',
    summary: ['label', 'format'],
    fields: [
      textField('label', 'Result label', 'Result', {maxLength: 40}),
      selectField('format', 'Format', 'string', [
        {value: 'string', label: 'String'},
        {value: 'json', label: 'JSON'},
        {value: 'raw', label: 'Raw value'}
      ])
    ],
    run(value, values) {
      let next = value;
      if (values.format === 'string') next = textOf(value);
      else if (values.format === 'json') {
        try { next = JSON.stringify(value); } catch { next = textOf(value); }
      }
      return {value: next, status: 'pass', message: `${values.label || 'Result'} ready.`};
    }
  }
]);

const SCRIPT_BY_ID = new Map(SCRIPT_LIBRARY.map(script => [script.id, script]));
let componentCounter = 0;

export function scriptById(id) {
  return SCRIPT_BY_ID.get(String(id || '')) || null;
}

export function fieldById(scriptId, key) {
  return scriptById(scriptId)?.fields.find(field => field.key === key) || null;
}

function normalizeNumber(field, value) {
  let number = Number(value);
  if (!Number.isFinite(number)) number = field.default;
  const minimum = Number.isFinite(field.min) ? field.min : -Infinity;
  const maximum = Number.isFinite(field.max) ? field.max : Infinity;
  number = Math.min(maximum, Math.max(minimum, number));
  const step = Number(field.step) > 0 ? Number(field.step) : 0;
  if (step) {
    const base = Number.isFinite(minimum) && minimum !== -Infinity ? minimum : 0;
    number = Math.round((number - base) / step) * step + base;
    number = Number(number.toFixed(6));
    if (number > maximum) number = maximum;
    if (number < minimum) number = minimum;
  }
  return number;
}

export function normalizeFieldValue(field, value) {
  if (!field) return value;
  if (field.type === 'range' || field.type === 'number') return normalizeNumber(field, value);
  if (field.type === 'boolean') {
    if (typeof value === 'string') return value === 'true' || value === '1' || value === 'on';
    return Boolean(value);
  }
  if (field.type === 'select') {
    const text = String(value ?? '');
    return field.options.some(option => option.value === text) ? text : field.default;
  }
  if (field.type === 'text') return String(value ?? '').slice(0, field.maxLength || 80);
  return value;
}

export function normalizeValues(scriptId, values = {}) {
  const script = scriptById(scriptId);
  if (!script) return {};
  const result = {};
  for (const field of script.fields) {
    result[field.key] = normalizeFieldValue(field, Object.hasOwn(values || {}, field.key) ? values[field.key] : field.default);
  }
  return result;
}

function uniqueComponentId(scriptId) {
  componentCounter += 1;
  return String(scriptId || 'step') + '-' + componentCounter.toString(36);
}

function safeId(value, scriptId) {
  const cleaned = String(value ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || uniqueComponentId(scriptId);
}

export function createComponent(scriptId, options = {}) {
  const script = scriptById(scriptId);
  if (!script) return null;
  return {
    id: safeId(options.id, script.id),
    scriptId: script.id,
    enabled: options.enabled !== false,
    values: normalizeValues(script.id, options.values)
  };
}

export const PRESETS = Object.freeze([
  {
    id: 'request',
    name: 'Request cleanup',
    description: 'Trim, slug, validate, and format a request value.',
    source: '  Hello, World!  ',
    sourceType: 'text',
    components: [
      {scriptId: 'trim', values: {mode: 'trimLower'}},
      {scriptId: 'replace', values: {find: ' ', with: '-', all: true}},
      {scriptId: 'validate', values: {rule: 'minLength', min: 3, stopOnFail: true}},
      {scriptId: 'format', values: {template: 'slug: {value}', uppercase: false}},
      {scriptId: 'output', values: {label: 'Slug', format: 'string'}}
    ]
  },
  {
    id: 'order',
    name: 'Order state',
    description: 'Guard one state transition, log it, and emit the new state.',
    source: 'pending',
    sourceType: 'text',
    components: [
      {scriptId: 'guard', values: {from: 'pending', to: 'paid', stopOnFail: true}},
      {scriptId: 'log', values: {label: 'Payment accepted', level: 'info'}},
      {scriptId: 'output', values: {label: 'Order state', format: 'string'}}
    ]
  },
  {
    id: 'number',
    name: 'Number guard',
    description: 'Parse a number, test a threshold, and format the result.',
    source: '42',
    sourceType: 'text',
    components: [
      {scriptId: 'number', values: {operation: 'parse', stopOnFail: true}},
      {scriptId: 'branch', values: {condition: 'greater', expected: '18', stopOnFail: true}},
      {scriptId: 'format', values: {template: 'Adult: {value}', uppercase: false}},
      {scriptId: 'output', values: {label: 'Age check', format: 'string'}}
    ]
  },
  {
    id: 'retry',
    name: 'Retry job',
    description: 'Simulate a retry policy, log the outcome, and emit the job id.',
    source: 'job-17',
    sourceType: 'text',
    components: [
      {scriptId: 'retry', values: {maxAttempts: 3, succeedOn: 2, delay: 250, stopOnFail: true}},
      {scriptId: 'log', values: {label: 'Job finished', level: 'info'}},
      {scriptId: 'output', values: {label: 'Job id', format: 'string'}}
    ]
  }
]);

const PRESET_BY_ID = new Map(PRESETS.map(preset => [preset.id, preset]));

export function presetById(id) {
  return PRESET_BY_ID.get(String(id || '')) || null;
}

export function createPresetBoard(presetId = 'request') {
  const preset = presetById(presetId) || PRESETS[0];
  return {
    version: PROGRAM_BOARD_VERSION,
    preset: preset.id,
    source: preset.source,
    sourceType: preset.sourceType,
    components: preset.components.map(item => createComponent(item.scriptId, {values: item.values}))
  };
}

export function createSampleBoard() {
  return createPresetBoard('request');
}

export function normalizeComponent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const script = scriptById(raw.scriptId || raw.script);
  if (!script) return null;
  return createComponent(script.id, {
    id: raw.id,
    enabled: raw.enabled,
    values: raw.values
  });
}

export function normalizeBoard(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.components)) return null;
  const components = [];
  const ids = new Set();
  for (const candidate of raw.components.slice(0, MAX_COMPONENTS)) {
    const component = normalizeComponent(candidate);
    if (!component) continue;
    if (ids.has(component.id)) component.id = uniqueComponentId(component.scriptId);
    ids.add(component.id);
    components.push(component);
  }
  const sourceType = ['text', 'number', 'json'].includes(raw.sourceType) ? raw.sourceType : 'text';
  return {
    version: PROGRAM_BOARD_VERSION,
    preset: presetById(raw.preset)?.id || 'request',
    source: String(raw.source ?? ''),
    sourceType,
    components
  };
}

export function addComponent(board, scriptId) {
  if (!board || !Array.isArray(board.components)) return null;
  if (board.components.length >= MAX_COMPONENTS) return null;
  const component = createComponent(scriptId);
  if (!component) return null;
  while (board.components.some(item => item.id === component.id)) component.id = uniqueComponentId(scriptId);
  board.components.push(component);
  return component;
}

export function findComponent(board, id) {
  return board?.components?.find(component => component.id === id) || null;
}

export function removeComponent(board, id) {
  const index = board?.components?.findIndex(component => component.id === id) ?? -1;
  if (index < 0) return false;
  board.components.splice(index, 1);
  return true;
}

export function duplicateComponent(board, id) {
  const source = findComponent(board, id);
  if (!source || board.components.length >= MAX_COMPONENTS) return null;
  const duplicate = createComponent(source.scriptId, {
    enabled: source.enabled,
    values: source.values
  });
  if (!duplicate) return null;
  while (board.components.some(item => item.id === duplicate.id)) duplicate.id = uniqueComponentId(source.scriptId);
  board.components.push(duplicate);
  return duplicate;
}

export function moveComponent(board, id, direction) {
  const index = board?.components?.findIndex(component => component.id === id) ?? -1;
  if (index < 0) return false;
  const target = Math.max(0, Math.min(board.components.length - 1, index + (direction < 0 ? -1 : 1)));
  if (target === index) return false;
  const [component] = board.components.splice(index, 1);
  board.components.splice(target, 0, component);
  return true;
}

export function updateField(board, id, key, value) {
  const component = findComponent(board, id);
  if (!component) return null;
  const field = fieldById(component.scriptId, key);
  if (!field) return null;
  component.values[key] = normalizeFieldValue(field, value);
  return component;
}

export function setComponentEnabled(board, id, enabled) {
  const component = findComponent(board, id);
  if (!component) return null;
  component.enabled = Boolean(enabled);
  return component;
}

export function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return Number(number.toFixed(2)).toString();
}

export function formatFieldValue(field, value) {
  if (!field) return String(value ?? '');
  if (field.type === 'range' || field.type === 'number') return formatNumber(value) + (field.unit || '');
  if (field.type === 'boolean') return value ? 'on' : 'off';
  if (field.type === 'select') return labelOf(field, value);
  if (field.type === 'text') return value ? `“${String(value)}”` : 'empty';
  return String(value ?? '');
}

export function formatValue(value) {
  let text;
  if (value === undefined) text = 'undefined';
  else if (value === null) text = 'null';
  else if (typeof value === 'string') text = JSON.stringify(value);
  else if (typeof value === 'object') {
    try { text = JSON.stringify(value); } catch { text = String(value); }
  } else text = String(value);
  return text.length > 120 ? text.slice(0, 119) + '…' : text;
}

export function componentSummary(component) {
  const script = scriptById(component?.scriptId);
  if (!script) return '';
  const values = component.values || {};
  if (script.id === 'trim') return `Mode ${labelOf(script.fields[0], values.mode)}`;
  if (script.id === 'replace') return `Find “${values.find}” → “${values.with}”`;
  if (script.id === 'validate') {
    if (values.rule === 'minLength') return `Min length ${values.min}`;
    if (values.rule === 'notEmpty') return 'Not empty';
    return `${labelOf(script.fields[0], values.rule)} “${values.expected}”`;
  }
  if (script.id === 'number') return labelOf(script.fields[0], values.operation);
  if (script.id === 'branch') return `${labelOf(script.fields[0], values.condition)} ${values.expected}`;
  if (script.id === 'guard') return `${values.from} → ${values.to}`;
  if (script.id === 'retry') return `${values.maxAttempts} attempts · succeed on ${values.succeedOn}`;
  if (script.id === 'format') return `Template “${values.template}”`;
  if (script.id === 'log') return `${labelOf(script.fields[1], values.level)} · ${values.label}`;
  if (script.id === 'output') return `${values.label} · ${labelOf(script.fields[1], values.format)}`;
  return script.summary.map(key => {
    const field = script.fields.find(item => item.key === key);
    return field ? `${field.label} ${formatFieldValue(field, values[key])}` : '';
  }).filter(Boolean).join(' · ');
}

export function parseSource(text, type = 'text') {
  const raw = String(text ?? '');
  if (type === 'number') {
    if (!raw.trim()) return {error: 'Enter a number.'};
    const number = Number(raw);
    return Number.isFinite(number) ? {value: number} : {error: `“${raw}” is not a number.`};
  }
  if (type === 'json') {
    try { return {value: JSON.parse(raw)}; } catch { return {error: 'Enter valid JSON.'}; }
  }
  return {value: raw};
}

export function runPipeline(board) {
  const source = parseSource(board?.source, board?.sourceType);
  if (source.error) {
    return {
      source: board?.source ?? '',
      sourceType: board?.sourceType || 'text',
      steps: [],
      blocked: [],
      finalValue: null,
      status: 'error',
      error: source.error,
      stoppedAt: null,
      passed: 0,
      failed: 0
    };
  }
  let value = source.value;
  const steps = [];
  const blocked = [];
  let stoppedAt = null;
  const components = (board?.components || []).filter(component => component.enabled !== false);
  for (let componentIndex = 0; componentIndex < components.length; componentIndex += 1) {
    const component = components[componentIndex];
    const script = scriptById(component.scriptId);
    if (!script) continue;
    const before = value;
    let outcome;
    try {
      outcome = script.run(value, component.values, {source: source.value, steps});
    } catch (error) {
      outcome = {value, status: 'fail', message: `Script error: ${error.message}`, stop: true};
    }
    const status = outcome.status === 'fail' ? 'fail' : 'pass';
    const stop = outcome.stop ?? (status === 'fail' && component.values.stopOnFail !== false);
    const step = {
      index: steps.length,
      componentId: component.id,
      scriptId: script.id,
      name: script.name,
      group: script.group,
      before,
      after: outcome.value,
      status,
      message: outcome.message || '',
      stop: Boolean(stop)
    };
    steps.push(step);
    value = outcome.value;
    if (step.stop) {
      stoppedAt = steps.length;
      for (const rest of components.slice(componentIndex + 1)) {
        const restScript = scriptById(rest.scriptId);
        if (!restScript) continue;
        blocked.push({
          index: steps.length + blocked.length,
          componentId: rest.id,
          scriptId: restScript.id,
          name: restScript.name,
          group: restScript.group,
          before: null,
          after: null,
          status: 'blocked',
          message: `Not run because step ${stoppedAt} stopped the pipeline.`,
          stop: false
        });
      }
      break;
    }
  }
  const failed = steps.filter(step => step.status === 'fail').length;
  return {
    source: source.value,
    sourceType: board?.sourceType || 'text',
    steps,
    blocked,
    finalValue: steps.length ? steps[steps.length - 1].after : source.value,
    status: stoppedAt ? 'stopped' : failed ? 'warn' : steps.length ? 'pass' : 'empty',
    error: null,
    stoppedAt,
    passed: steps.length - failed,
    failed
  };
}

export function pipelineSummary(result) {
  if (!result) return 'Ready.';
  if (result.error) return `Source error: ${result.error}`;
  const total = result.steps.length + (result.blocked?.length || 0);
  if (!total) return 'No scripts attached. Add one from the library.';
  const stopped = result.stoppedAt ? ` · stopped at step ${result.stoppedAt}` : '';
  const blocked = result.blocked?.length ? ` · ${result.blocked.length} blocked` : '';
  return `${total} step${total === 1 ? '' : 's'} · ${result.passed} passed · ${result.failed} failed${blocked}${stopped}`;
}
