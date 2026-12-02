import {iterationCard} from './iteration-card.js';

export function createValueHistoryPanel() {
  const panel = document.createElement('section');
  panel.className = 'value-history-panel';
  panel.setAttribute('aria-label', 'Values during execution');
  const heading = document.createElement('strong');
  heading.textContent = 'Values during execution';
  const status = document.createElement('small');
  const list = document.createElement('div');
  list.className = 'value-history-list';
  list.tabIndex = 0;
  list.setAttribute('aria-label', 'Variable changes in execution order');
  panel.append(heading, status, list);

  function clear(message) {
    list.replaceChildren();
    status.textContent = message;
  }
  function pending(autoRun) {
    if (list.childElementCount) {
      status.textContent = autoRun ? 'Previous run · updating…' : 'Previous run · auto-run paused';
    } else {
      status.textContent = autoRun ? 'Waiting for this run…' : 'Run code to see values';
    }
  }

  function show(entries, limited, iteration = null) {
    const rows = new Map();
    for (const entry of entries) {
      let row = rows.get(entry.name);
      if (!row) {
        row = document.createElement('div');
        const name = document.createElement('b');
        name.textContent = entry.name;
        row.append(name);
        rows.set(entry.name, row);
      } else {
        row.append(' → ');
      }
      const value = document.createElement('code');
      value.textContent = entry.value;
      value.title = entry.line ? 'Observed at line ' + entry.line : 'At end of run';
      row.append(value);
    }
    const block = iteration ? iterationCard(iteration) : null;
    list.replaceChildren(...(block ? [block] : []), ...rows.values());
    status.textContent = limited ? 'Trace limit reached' : rows.size ? 'In order of change' : iteration ? 'Current iteration' : 'No values observed';
  }
  return {panel, show, clear, pending};
}
