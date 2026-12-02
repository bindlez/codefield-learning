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

  if (iteration.expression) {
    const body = element('div', 'cf-iteration-body');
    body.append(label('BODY'), element('code', 'cf-iteration-expression', iteration.expression));
    card.append(body);
  }
  return card;
}