// Solution Compare panel.
//
// Shown only after a problem attempt. Alternatives are curated for the built-in
// problems and otherwise come from the learner's saved approaches plus the
// published reference.

import {compareFor} from './solution-compare-data.js';

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function button(text, className, action) {
  const item = node('button', className, text);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

export function mountSolutionCompare(host, {onLoad} = {}) {
  if (!host) return null;
  host.replaceChildren();
  let model = null;

  function render() {
    host.replaceChildren();
    if (!model) return;
    const root = node('section', 'sc');
    root.setAttribute('aria-label', 'Solution compare');
    const head = node('header', 'sc-head');
    const copy = node('div');
    copy.append(node('p', 'sc-kicker', 'SOLUTION COMPARE · AFTER YOUR ATTEMPT'), node('h3', 'sc-title', 'More than one way to be right'));
    head.append(copy);
    const count = node('span', 'sc-count', `${model.approaches.length} approach${model.approaches.length === 1 ? '' : 'es'}`);
    head.append(count);
    root.append(head, node('p', 'sc-prompt', model.prompt));

    if (!model.approaches.length) {
      root.append(node('p', 'sc-empty', 'No reference or saved approach is available for this problem yet. Save your own version, then return here.'));
      host.append(root);
      return;
    }

    const list = node('div', 'sc-list');
    model.approaches.forEach((approach, index) => {
      const card = node('article', 'sc-card');
      const cardHead = node('div', 'sc-card-head');
      const title = node('div', 'sc-card-title');
      title.append(node('strong', undefined, approach.name));
      const sourceLabel = approach.source === 'curated' ? 'CURATED' : approach.source === 'saved' ? 'YOURS' : approach.source === 'current' ? 'CURRENT DRAFT' : 'REFERENCE';
      title.append(node('span', `sc-badge sc-badge--${approach.source}`, sourceLabel));
      cardHead.append(title);
      const costs = node('div', 'sc-costs');
      costs.append(
        node('span', undefined, 'time '), node('code', undefined, approach.time),
        node('span', undefined, 'space '), node('code', undefined, approach.space)
      );
      cardHead.append(costs);
      card.append(cardHead);
      card.append(node('p', 'sc-invariant', approach.invariant));

      const details = document.createElement('details');
      details.className = 'sc-code-details';
      details.open = index === 0;
      details.append(node('summary', undefined, 'Show the approach'));
      const pre = node('pre', 'sc-code');
      const code = node('code', undefined, approach.code);
      pre.append(code);
      details.append(pre);
      card.append(details);

      const actions = node('div', 'sc-actions');
      const load = button('Load into the editor', 'sc-load', () => onLoad?.(approach.code, approach.name));
      load.disabled = typeof onLoad !== 'function';
      actions.append(load);
      if (approach.language && approach.language !== 'javascript') {
        actions.append(node('span', 'sc-language', approach.language));
      }
      card.append(actions);
      list.append(card);
    });
    root.append(list);
    root.append(node('p', 'sc-foot', 'These are alternatives to study, not a score. Load one, change an input, and explain which invariant it protects.'));
    host.append(root);
  }

  return {
    update(options = {}) {
      model = compareFor(options.slug, options);
      render();
      return model;
    },
    get model() { return model; },
    destroy() {
      model = null;
      host.replaceChildren();
    }
  };
}
