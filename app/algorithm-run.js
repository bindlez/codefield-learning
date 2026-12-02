// Running an algorithm from the Algorithm Studio.
//
// The studio already turns structured pseudocode into JavaScript. This module
// turns the same source into a runnable program by appending one call with the
// sample arguments, then evaluates it in a disposable worker. The browser is
// the stage: no compile step, no language choice to manage.

import {generateAlgorithm} from './pseudocode.js';

export function algorithmSignature(ast) {
  const row = ast?.rows?.find(item => item.kind === 'function');
  if (!row) return null;
  return {name: row.a, params: [row.b, row.c].filter(Boolean)};
}

export function sampleArgs(ast) {
  const signature = algorithmSignature(ast);
  if (!signature) return '[]';
  if (!signature.params.length) return '[]';
  if (signature.params.length > 1) return '[[2, 7, 11, 15], 9]';
  return '[[1, -2, 3, 4]]';
}

export function parseRunArgs(text) {
  let value;
  try {
    value = JSON.parse(String(text ?? '').trim() || '[]');
  } catch {
    throw new Error('Arguments must be valid JSON, for example [[1, 2, 3]].');
  }
  if (!Array.isArray(value)) throw new Error('Arguments must be a JSON array, for example [[1, 2, 3]].');
  return value;
}

export function buildRunSource(ast, args) {
  const signature = algorithmSignature(ast);
  if (!signature) throw new Error('Add a FUNCTION line before running.');
  if (!Array.isArray(args)) throw new Error('Arguments must be a JSON array.');
  if (ast.errors?.length) return '';
  const generated = generateAlgorithm(ast, 'javascript');
  if (!generated.lines.length) return '';
  return generated.lines.join('\n') + '\n' + signature.name + '(...' + JSON.stringify(args) + ')';
}

export function returnedValue(text) {
  const lines = String(text ?? '').split('\n');
  const index = lines.findIndex(line => line.startsWith('=> '));
  if (index < 0) return null;
  const raw = [lines[index].slice(3), ...lines.slice(index + 1)].join('\n').trim();
  if (!raw) return null;
  try { return JSON.stringify(JSON.parse(raw)); } catch { return raw; }
}

export function runAlgorithm(ast, args, {timeout = 4000} = {}) {
  return new Promise(resolve => {
    let source;
    try {
      source = buildRunSource(ast, args);
    } catch (error) {
      resolve({ok: false, text: error.message});
      return;
    }
    if (!source) {
      resolve({ok: false, text: 'Complete the pseudocode before running it.'});
      return;
    }
    let worker;
    try {
      worker = new Worker(new URL('./runner.js', import.meta.url));
    } catch (error) {
      resolve({ok: false, text: 'Could not start the browser runner: ' + error.message});
      return;
    }
    let settled = false;
    const finish = result => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(() => finish({ok: false, text: 'The algorithm did not finish within ' + (timeout / 1000) + ' seconds.'}), timeout);
    worker.onmessage = event => finish({ok: Boolean(event.data?.ok), text: String(event.data?.text ?? '')});
    worker.onerror = () => finish({ok: false, text: 'The algorithm could not be run.'});
    worker.postMessage(source);
  });
}
