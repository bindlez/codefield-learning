// Conversions between Visual Studio blocks and the Algorithm Studio plan.
//
// Forward (blocks → plan): a block program is compiled to code, then the
// deterministic parser reads that code as a canonical plan. This module keeps
// that one call in place so both studios share the same path.
//
// Backward (plan → blocks): supported plans become real blocks. A plan that
// uses map lookups or else-if steps becomes one imported code block instead,
// so the code still arrives intact and can be sent back.

import {blockLibrary, instantiate, compileBlocks} from './block-language.js';
import {convertCodeToBase, translatableLanguageNames} from './code-to-base.js';
import {generateAlgorithm} from './pseudocode.js';

// The block library has Function, For each, If and Return blocks in
// these languages. Other languages still receive the code as one block.
export const structuralBlockLanguages = ['javascript', 'python', 'ruby'];

export function nodesToBasePlan(nodes, language = 'javascript') {
  const code = compileBlocks(nodes, language);
  const converted = convertCodeToBase(code, language);
  return {...converted, code};
}

function importedNode(code) {
  return {
    group: 'Program',
    name: 'Imported code',
    pattern: code,
    inputs: [],
    slots: [],
    raw: true,
    tip: 'Code imported from Algorithm Studio. Edit it here and send it back.'
  };
}

function programSpecs(language) {
  const byName = new Map();
  for (const spec of blockLibrary(language)) {
    if (spec.group === 'Program') byName.set(spec.name, spec);
  }
  return byName;
}

function fallback(ast, language, warning) {
  const code = generateAlgorithm(ast, language).lines.join('\n');
  if (!code) return {ok: false, nodes: [], warnings: ['The plan has no generated code to send.']};
  return {ok: true, nodes: [importedNode(code)], warnings: [warning], code};
}

function blockEnd(rows, start, header) {
  const openers = header === 'for' ? new Set(['each', 'indexed'])
    : header === 'if' ? new Set(['if'])
      : new Set(['function']);
  let depth = 0;
  for (let index = start; index < rows.length; index += 1) {
    const row = rows[index];
    if (openers.has(row.kind)) depth += 1;
    else if (row.kind === 'end' && row.a?.toLowerCase() === header) {
      if (depth === 0) return index;
      depth -= 1;
    }
  }
  return -1;
}

function stepNodes(rows, start, specs, stop = rows.length) {
  const out = [];
  let index = start;
  while (index < stop) {
    const row = rows[index];
    if (row.kind === 'end') break;
    if (row.kind === 'function') throw new Error('The plan has more than one FUNCTION.');
    if (row.kind === 'set') {
      const spec = specs.get(row.declare ? 'Variable' : 'Set variable') || specs.get('Variable');
      if (!spec) throw new Error('The block library has no variable block in this language.');
      const node = instantiate(spec);
      node.slots[0] = row.a;
      node.slots[1] = row.b;
      out.push(node);
      index += 1;
      continue;
    }
    if (row.kind === 'print') {
      const spec = specs.get('Print');
      if (!spec) throw new Error('The block library has no Print block in this language.');
      const node = instantiate(spec);
      node.slots[0] = row.a;
      out.push(node);
      index += 1;
      continue;
    }
    if (row.kind === 'return') {
      const spec = specs.get('Return');
      if (!spec) throw new Error('The block library has no Return block in this language.');
      const node = instantiate(spec);
      node.slots[0] = row.a;
      out.push(node);
      index += 1;
      continue;
    }
    if (row.kind === 'each') {
      const spec = specs.get('For each');
      if (!spec) throw new Error('The block library has no For each block in this language.');
      const end = blockEnd(rows, index + 1, 'for');
      if (end < 0 || end >= stop) throw new Error('The FOR EACH block is not complete.');
      const body = stepNodes(rows, index + 1, specs, end);
      const node = instantiate(spec);
      node.slots[0] = row.a;
      node.slots[1] = row.b;
      node.slots[2] = body;
      out.push(node);
      index = end + 1;
      continue;
    }
    if (row.kind === 'if') {
      const spec = specs.get('If');
      if (!spec) throw new Error('The block library has no If block in this language.');
      const end = blockEnd(rows, index + 1, 'if');
      if (end < 0 || end >= stop) throw new Error('The IF block is not complete.');
      let elseAt = -1;
      for (let probe = index + 1; probe < end; probe += 1) {
        const branch = rows[probe];
        if (branch.depth !== row.depth) continue;
        if (branch.kind === 'elseif') throw new Error('ELSE IF needs one imported code block.');
        if (branch.kind === 'else') { elseAt = probe; break; }
      }
      const node = instantiate(spec);
      node.slots[0] = row.a;
      node.slots[1] = stepNodes(rows, index + 1, specs, elseAt < 0 ? end : elseAt);
      node.slots[2] = elseAt < 0 ? [] : stepNodes(rows, elseAt + 1, specs, end);
      out.push(node);
      index = end + 1;
      continue;
    }
    throw new Error(`The ${row.kind.toUpperCase()} instruction needs one imported code block.`);
  }
  return out;
}

export function planToBlocks(ast, language = 'javascript') {
  const languageLabel = translatableLanguageNames[language] || language;
  if (!ast || ast.errors?.length) {
    return {ok: false, nodes: [], warnings: ['Fix the plan before sending it to Visual Studio.'], code: ''};
  }
  const generated = generateAlgorithm(ast, language);
  const code = generated.lines.join('\n');
  if (!code) {
    return {ok: false, nodes: [], warnings: ['The plan has no generated code to send.'], code: ''};
  }
  if (!structuralBlockLanguages.includes(language)) {
    return fallback(ast, language, `${languageLabel} opens in Visual Studio as one imported code block.`);
  }
  const specs = programSpecs(language);
  if (!specs.get('Function')) {
    return fallback(ast, language, `${languageLabel} opens in Visual Studio as one imported code block.`);
  }
  try {
    const rows = ast.rows;
    if (rows[0]?.kind !== 'function') throw new Error('The plan must start with FUNCTION to become blocks.');
    const body = stepNodes(rows, 1, specs);
    if (!body.length) throw new Error('The function has no steps to show as blocks.');
    const fn = instantiate(specs.get('Function'));
    fn.slots[0] = rows[0].a;
    fn.slots[1] = [rows[0].b, rows[0].c].filter(Boolean).join(', ');
    fn.slots[2] = body;
    return {ok: true, nodes: [fn], warnings: [], code};
  } catch (error) {
    return fallback(ast, language, error.message + ' Visual Studio opens the code as one block.');
  }
}
