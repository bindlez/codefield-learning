// Shared parent/current iteration block for the card-based value panels.
// The execution scene draws the same relationship on canvas; this module only
// presents one canonical `model.iteration` object as compact, accessible DOM.

import {buildSceneModel} from './execution-scene-model.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function cellsFor(value) {
  if (value?.kind === 'array' && Array.isArray(value.cells)) return value.cells;
  if (value?.kind === 'string' && Array.isArray(value.characters)) return value.characters;
  return [];
}

function label(text) {
  return element('span', 'cf-iteration-label', text);
}

export function iterationForStep(source = '', steps = [], index = 0) {
  if (!Array.isArray(steps) || !steps.length) return null;
  const at = Math.max(0, Math.min(steps.length - 1, Number(index) || 0));
  const iteration = buildSceneModel({source, steps, index: at}).iteration;
  if (!iteration || iteration.expression) return iteration;
  // Ruby line hooks also report the loop's `end` line. It belongs to the same
  // iteration, so borrow the nearest body expression instead of dropping it.
  for (let cursor = at - 1; cursor >= Math.max(0, at - 12); cursor -= 1) {
    const prior = buildSceneModel({source, steps, index: cursor}).iteration;
    if (prior?.expression && prior.parent.name === iteration.parent.name && prior.item.name === iteration.item.name) {
      return {...iteration, expression: prior.expression};
    }
  }
  return iteration;
}

export function latestIteration(source = '', steps = []) {
  if (!Array.isArray(steps) || !steps.length) return null;
  let fallback = null;
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    if (steps[index]?.event === 'end') continue;
    const iteration = iterationForStep(source, steps, index);
    if (!iteration) continue;
    // A Ruby `end` observation can belong to the loop line but has no body
    // expression. Prefer the nearest actual body observation for the card.
    if (iteration.expression) return iteration;
    if (!fallback) fallback = iteration;
  }
  return fallback;
}

function sourceLine(source, line) {
  return String(source ?? '').replace(/\r\n?/g, '\n').split('\n')[Math.max(0, (Number(line) || 1) - 1)] || '';
}

export function isLoopHeaderLine(text) {
  const line = String(text ?? '').replace(/\s+(?:#|\/\/).*$/, '').trim();
  if (!line) return false;
  // Keyword loops, including brace-less JS/C and Python's colon form.
  if (/^(?:for|while|until)\b/.test(line)) return true;
  // Ruby/Elixir blocks, with or without block parameters.
  if (/\bdo\b\s*(?:\|[^|]*\|)?\s*$/.test(line) || /\{\s*\|[^|]*\|\s*$/.test(line)) return true;
  if (/\.(?:each|map|flat_map|select|filter|forEach|reduce|inject)\s*\(.*=>\s*$/.test(line)) return true;
  if (!/\{\s*$/.test(line)) return false;
  if (/^do\b/.test(line)) return true;
  if (/^(?:if|unless|for|while|until|case|switch|catch|try|else|finally|function|class|struct|enum|interface|namespace|return|const|let|var)\b/.test(line)) return false;
  // A JS callback header is a loop boundary; an object/hash opening is not.
  if (/\.(?:each|map|flat_map|select|filter|forEach|reduce|inject|times|upto|downto|each_with_index|each_with_object)\s*\(/.test(line)) return true;
  // Ruby brace blocks can omit block parameters: `nums.each {`, `a = nums.select {`.
  return /^(?:.*?=\s*)?(?:[A-Za-z_$][\w$]*|\d+)(?:\s*\.\s*[A-Za-z_$][\w$]*[!?]?)*(?:\s*\([^)]*\))?\s*\{\s*$/.test(line);
}

function isLoopHeader(iteration, source, line = iteration?.line) {
  if (!iteration?.expression) return false;
  // The loop header names the collection; it is not the calculation performed
  // for each item. A nearby body step supplies that expression instead.
  return isLoopHeaderLine(sourceLine(source, line));
}

function sameIteration(left, right) {
  return Boolean(
    left?.parent?.name &&
    right?.parent?.name &&
    left.parent.name === right.parent.name &&
    left?.item?.name === right?.item?.name &&
    String(left?.item?.display ?? '') === String(right?.item?.display ?? '')
  );
}

function completeIteration(iteration, source, line = iteration?.line) {
  return Boolean(iteration?.parent && iteration?.item && iteration?.expression && !isLoopHeader(iteration, source, line) && iteration.result);
}

/**
 * The one readable "heart of the loop" snapshot: what is being collected,
 * which item is current, the calculation on that item, and what it produced.
 * It follows the selected trace step and borrows the nearest observation for
 * the same item when Ruby reports a line before its block result exists.
 */
export function focusForStep(source = '', steps = [], index = 0) {
  if (!Array.isArray(steps) || !steps.length) return null;
  const at = Math.max(0, Math.min(steps.length - 1, Number(index) || 0));
  const step = steps[at];
  const current = iterationForStep(source, steps, at);
  const focus = current?.parent && current?.item ? {...current} : null;

  // A new loop header is a boundary, not a completed body. Ruby emits a line
  // step there with the prior loop's item still bound; borrowing would show
  // the previous loop's result as if it belonged to this one.
  if (isLoopHeaderLine(sourceLine(source, step?.line ?? current?.line)) && step?.event !== 'iteration') return null;

  if (focus) {
    let expressionLine = focus.line;
    if (!focus.expression || isLoopHeader(focus, source, expressionLine)) focus.expression = '';
    if (!focus.result) focus.result = '';
    // Ruby line hooks fire before the line runs. The block result is reported
    // by the following iteration step, so look nearby for the same item.
    for (let distance = 1; distance <= 24 && (!focus.expression || !focus.result); distance += 1) {
      for (const cursor of [at + distance, at - distance]) {
        if (cursor < 0 || cursor >= steps.length) continue;
        const candidate = iterationForStep(source, steps, cursor);
        if (!sameIteration(focus, candidate)) continue;
        if (!focus.expression && candidate.expression && !isLoopHeader(candidate, source)) {
          focus.expression = candidate.expression;
          expressionLine = candidate.line;
        }
        if (!focus.result && candidate.result) focus.result = candidate.result;
        if (focus.expression && focus.result) break;
      }
    }
    if (completeIteration(focus, source, expressionLine)) return focus;
  }

  // Outside the loop there is no current iterator. Showing the last completed
  // iteration here would claim it belongs to the selected step.
  return null;
}

export function iterationCard(iteration) {
  const parent = iteration?.parent;
  const item = iteration?.item;
  if (!parent || !item) return null;

  const card = element('section', 'cf-iteration-card');
  card.setAttribute('aria-label', 'Iterating ' + parent.name + '; current ' + item.name + ' ' + item.display);

  const head = element('div', 'cf-iteration-head');
  head.append(label('ITERATING'), element('code', 'cf-iteration-parent', parent.name));
  const count = element('span', 'cf-iteration-count', parent.display);
  count.title = parent.display;
  head.append(count);
  card.append(head);

  const cells = cellsFor(parent);
  if (cells.length) {
    const strip = element('div', 'cf-iteration-cells');
    strip.setAttribute('role', 'list');
    const active = new Set(iteration.activeIndexes || []);
    cells.slice(0, 12).forEach((cell, index) => {
      const value = element('span', 'cf-iteration-cell' + (active.has(index) ? ' is-active' : ''), cell);
      value.setAttribute('role', 'listitem');
      value.title = 'Index ' + index;
      strip.append(value);
    });
    if (cells.length > 12) strip.append(element('span', 'cf-iteration-more', '…'));
    card.append(strip);
  }

  const current = element('div', 'cf-iteration-current');
  current.append(label('CURRENT'), element('code', 'cf-iteration-name', item.name));
  const display = element('code', 'cf-iteration-value', item.display);
  display.title = item.display;
  current.append(display);
  card.append(current);

  if (iteration.result) {
    const produced = element('div', 'cf-iteration-produced');
    produced.append(label('PRODUCED'));
    const value = element('code', 'cf-iteration-result', iteration.result);
    value.title = iteration.result;
    produced.append(value);
    card.append(produced);
  }

  if (iteration.expression) {
    const body = element('div', 'cf-iteration-body');
    body.append(label('BODY'), element('code', 'cf-iteration-expression', iteration.expression));
    card.append(body);
  }
  return card;
}