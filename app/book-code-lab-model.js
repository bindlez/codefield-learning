import { inferVariables } from '../src/inference.js';

// These helpers describe source text and recorded traces. They never execute
// learner code; the Code Lab owns that separately through the shared runner.

const FUNCTION_RULES = {
  ruby: /^\s*def\s+(?:self\.)?([A-Za-z_]\w*[!?=]?)/,
  python: /^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)/,
  javascript: /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\(|function\b)/,
  rust: /^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+([A-Za-z_]\w*)/,
  go: /^\s*func\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)/,
  c: /^\s*(?:[A-Za-z_]\w*\s+){1,3}([A-Za-z_]\w*)\s*\([^;]*\)\s*\{?\s*$/,
  cpp: /^\s*(?:[A-Za-z_]\w*[\s*&:<>]*\s+)+([A-Za-z_]\w*)\s*\([^;]*\)\s*(?:const\s*)?\{?\s*$/,
  java: /^\s*(?:public|private|protected|static|final|\s)*[\w<>[\]]+\s+([A-Za-z_]\w*)\s*\([^;]*\)\s*\{?\s*$/,
  csharp: /^\s*(?:public|private|protected|static|async|void|int|string|bool|\s)+([A-Za-z_]\w*)\s*\([^;]*\)\s*\{?\s*$/
};

const LANGUAGE_ALIASES = {
  crystal: 'ruby',
  cplusplus: 'cpp'
};

function isComment(line) {
  return /^\s*(?:#|\/\/|\/\*|\*|--)/.test(line);
}

function identifierFromFunction(line, language) {
  const rule = FUNCTION_RULES[LANGUAGE_ALIASES[language] || language];
  if (!rule) return '';
  const match = line.match(rule);
  return (match?.[1] || match?.[2] || '').trim();
}

function flowKind(line) {
  const text = line.trim();
  if (!text || isComment(text)) return '';
  if (/^(?:for|while|until|loop|do|each|each_with_index|times|map|select|filter|reduce|inject)\b/.test(text) || /\.(?:each|each_with_index|map|select|filter|times)\b/.test(text)) return 'loop';
  if (/^(?:if|unless|case|when|elsif|else|switch|match)\b/.test(text) || /^\w+\s+(?:if|unless)\b/.test(text)) return 'branch';
  if (identifierFromFunction(text, 'unknown')) return 'function';
  return '';
}

function conceptsFor(analysis) {
  const concepts = [];
  if (analysis.flow.some(item => item.kind === 'loop') || /\.(?:each|map|select|filter|reduce|times)\b/.test(analysis.source)) concepts.push('loops');
  if (analysis.flow.some(item => item.kind === 'branch') || /\b(?:if|unless|case|switch|ternary)\b/.test(analysis.source)) concepts.push('conditions');
  if (analysis.functions.length) concepts.push('functions');
  if (/\b(?:Array|Hash|Map|Set|list|dict|tuple|\[\s*\])\b|\[[^\]]*\]/.test(analysis.source)) concepts.push('collections');
  if (/(?:["'`]|%w\[|%w\{)/.test(analysis.source)) concepts.push('strings');
  if (analysis.methods.length) concepts.push('methods');
  return [...new Set(concepts)];
}

/**
 * A lexical map of a listing. Types are inferred from the same local model as
 * editor completion; they are labelled as inferences in the interface.
 */
export function analyzeCode(source = '', language = '') {
  const text = String(source ?? '');
  const lines = text.split('\n');
  const inferred = new Map([...inferVariables(text, text.length, language)]);
  const variables = [...inferred]
    .map(([name, type]) => ({ name, type }))
    .filter((item, index, list) => list.findIndex(other => other.name === item.name) === index);
  // Inference intentionally skips some method bodies and block parameters.
  // The map still needs to name every visible binding, so fill the gaps from
  // declarations and method parameters without claiming a precise type.
  const addVariable = (name, type = 'binding') => {
    if (!name || variables.some(item => item.name === name)) return;
    variables.push({ name, type: inferred.get(name) || type });
  };
  for (const match of text.matchAll(/\b(?:let|var|const|auto|static|string|int|float|bool|boolean)\s+([A-Za-z_]\w*)\s*=(?!=)/g)) addVariable(match[1]);
  for (const match of text.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)) addVariable(match[1]);
  for (const match of text.matchAll(/^\s*(?:def|function|fn|func)\s+[A-Za-z_]\w*\s*\(([^)]*)\)/gm)) {
    for (const part of match[1].split(',')) {
      const name = part.trim().match(/^([A-Za-z_]\w*)/)?.[1];
      if (name) addVariable(name, 'parameter');
    }
  }
  variables.splice(40);
  const functions = [];
  const flow = [];
  const methods = new Set();
  let codeLines = 0;
  let commentLines = 0;
  let blankLines = 0;

  lines.forEach((line, index) => {
    const number = index + 1;
    const trimmed = line.trim();
    if (!trimmed) blankLines += 1;
    else if (isComment(line)) commentLines += 1;
    else codeLines += 1;

    const name = identifierFromFunction(line, language);
    if (name) {
      functions.push({ name, line: number, kind: 'function' });
      flow.push({ line: number, kind: 'function', text: trimmed });
    } else {
      const kind = flowKind(line);
      if (kind === 'function') {
        const generic = trimmed.match(/^\s*(?:def|function|fn|func)\s+([A-Za-z_]\w*)/);
        if (generic) {
          functions.push({ name: generic[1], line: number, kind: 'function' });
          flow.push({ line: number, kind: 'function', text: trimmed });
        }
      } else if (kind) {
        flow.push({ line: number, kind, text: trimmed });
      }
    }

    for (const match of line.matchAll(/\.([A-Za-z_]\w*[!?]?)/g)) methods.add(match[1]);
  });

  const uniqueFunctions = [];
  for (const item of functions) {
    if (!uniqueFunctions.some(other => other.name === item.name && other.line === item.line)) uniqueFunctions.push(item);
  }
  const analysis = {
    source: text,
    language,
    lines: lines.length,
    codeLines,
    commentLines,
    blankLines,
    chars: text.length,
    variables,
    functions: uniqueFunctions,
    methods: [...methods].slice(0, 40),
    flow: flow.slice(0, 80),
    concepts: []
  };
  analysis.concepts = conceptsFor(analysis);
  return analysis;
}

/**
 * Select a small, relevant set of field-guide sections for the current code.
 * The manual is supplied by the caller so this helper stays offline and pure.
 */
export function manualSectionsFor(manual, source = '') {
  const sections = Array.isArray(manual?.sections) ? manual.sections : [];
  if (!sections.length) return [];
  const analysis = analyzeCode(source, manual?.language || '');
  const wanted = [];
  const add = pattern => {
    const found = sections.find(section => pattern.test(`${section.title} ${section.lead}`));
    if (found && !wanted.includes(found)) wanted.push(found);
  };

  add(/execution model|how .* runs|runtime/i);
  if (analysis.concepts.includes('loops')) add(/control flow|loops|blocks|iteration/i);
  if (analysis.concepts.includes('conditions')) add(/control flow|errors|edge|conditions/i);
  if (analysis.concepts.includes('functions')) add(/functions|methods|classes|modules/i);
  if (analysis.concepts.includes('collections')) add(/arrays|collections|lists|dictionaries|sets|hash/i);
  if (analysis.concepts.includes('strings')) add(/strings|text/i);
  if (analysis.concepts.includes('methods')) add(/collections|enumerable|arrays|methods/i);
  if (!wanted.length) wanted.push(sections[0]);
  return wanted.slice(0, 3);
}

/** Turn recorded steps into a compact set of facts for the lab summary. */
export function traceSummary(steps = []) {
  const list = Array.isArray(steps) ? steps.filter(step => step && typeof step === 'object') : [];
  if (!list.length) return null;
  const visits = new Map();
  const variables = new Set();
  let conditions = 0;
  let trueConditions = 0;
  let falseConditions = 0;
  let iterations = 0;
  let changes = 0;
  for (const step of list) {
    const line = Number(step.line);
    if (Number.isInteger(line) && line > 0) visits.set(line, (visits.get(line) || 0) + 1);
    if (step.event === 'condition') {
      conditions += 1;
      if (step.result === true) trueConditions += 1;
      else if (step.result === false) falseConditions += 1;
    }
    if (step.event === 'iteration') iterations += 1;
    if (Array.isArray(step.changes)) changes += step.changes.length;
    for (const value of step.snapshot?.vars || step.variables || []) {
      if (value?.name) variables.add(value.name);
    }
  }
  let hottestLine = 0;
  let hottestVisits = 0;
  for (const [line, count] of visits) {
    if (count > hottestVisits) {
      hottestLine = line;
      hottestVisits = count;
    }
  }
  return {
    steps: list.length,
    lines: visits.size,
    values: variables.size,
    conditions,
    trueConditions,
    falseConditions,
    iterations,
    changes,
    hottestLine,
    hottestVisits,
    visits: [...visits].sort((left, right) => left[0] - right[0])
  };
}

/** Normalize output for a deterministic expected-output check. */
export function normalizeOutput(value = '') {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(line => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

export function outputMatches(actual, expected) {
  const wanted = normalizeOutput(expected);
  return Boolean(wanted) && normalizeOutput(actual) === wanted;
}

/** Only a successful run with printed output may complete a checkpoint. */
export function printedOutputForCheck(result) {
  if (!result?.ok) return null;
  return typeof result.output === 'string' ? result.output : '';
}

/** A traced run is only gradeable when it finished without an execution error. */
export function traceAllowsCheck(recorded) {
  return Boolean(recorded) && !recorded.error && recorded.trace?.status !== 'error';
}

/** Prose immediately before and after a listing, kept inside one chapter. */
export function surroundingProse(chapter, sectionId, limit = 2) {
  const sections = Array.isArray(chapter?.sections) ? chapter.sections : [];
  const index = sections.findIndex(section => section.id === sectionId);
  if (index < 0) return { before: [], after: [] };
  const take = (start, step) => {
    const result = [];
    for (let cursor = start; cursor >= 0 && cursor < sections.length && result.length < limit; cursor += step) {
      const section = sections[cursor];
      if (section.type === 'prose' && section.text?.trim()) result.push(section.text.trim());
    }
    return result;
  };
  return {
    before: take(index - 1, -1).reverse(),
    after: take(index + 1, 1)
  };
}

/** Code and exercise sections that can open in the lab. */
export function labSections(chapter) {
  return (Array.isArray(chapter?.sections) ? chapter.sections : [])
    .filter(section => section.type === 'code' || section.type === 'checkpoint')
    .map(section => ({
      id: section.id,
      type: section.type,
      label: section.type === 'code' ? section.caption || 'Code listing' : section.prompt?.slice(0, 80) || 'Exercise',
      language: section.language || '',
      page: section.source?.page || null
    }));
}
