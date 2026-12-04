/* Visualise the problem, not just the code.
 *
 * The statement column and the briefing both use this module. It turns the
 * published example inputs into the data they describe: indexed array cells,
 * scalar chips, character rows and matrices, then lets the reader pick values
 * and watch their sum against the target. Nothing here reveals an algorithm:
 * the walkthrough only ever shows the numbers the problem itself publishes.
 */

const MAX_CELLS = 32;
const MAX_STRING_CELLS = 40;

export function splitParams(text) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  const source = String(text ?? '');
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quote) {
      if (ch === '\\') { i += 1; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '[' || ch === '{' || ch === '(') depth += 1;
    else if (ch === ']' || ch === '}' || ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) { parts.push(source.slice(start, i)); start = i + 1; }
  }
  parts.push(source.slice(start));
  return parts.map(part => part.trim()).filter(Boolean);
}

function parseLiteral(text) {
  const value = String(text ?? '').trim();
  if (!value) return { kind: 'raw', value: '' };
  const candidates = [value];
  // LeetCode prints single-quoted strings and bare booleans; JSON only takes
  // doubles, so offer a normalised form as a second chance.
  const asJson = value
    .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, inner) => '"' + inner.replace(/"/g, '\\"') + '"')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false');
  if (asJson !== value) candidates.push(asJson);
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      return { kind: 'value', value: parsed };
    } catch { /* try the next candidate */ }
  }
  return { kind: 'raw', value };
}

export function parseExampleInput(text) {
  const params = [];
  for (const part of splitParams(text)) {
    const match = /^([A-Za-z_$][\w$]*)\s*=\s*([\s\S]+)$/.exec(part);
    if (match) params.push({ name: match[1], ...parseLiteral(match[2]), text: match[2].trim() });
    else params.push({ name: 'input', ...parseLiteral(part), text: part });
  }
  return params;
}

export function classify(value) {
  if (Array.isArray(value)) {
    if (value.length && value.every(row => Array.isArray(row))) return 'matrix';
    return 'array';
  }
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return 'scalar';
  if (typeof value === 'string') return value.length <= MAX_STRING_CELLS ? 'string' : 'text';
  return 'text';
}

export function parseExampleOutput(text) {
  const parsed = parseLiteral(text);
  return parsed.kind === 'value' ? parsed.value : String(text ?? '').trim();
}

export function exampleParams(example) {
  if (!example) return [];
  const params = parseExampleInput(example.input || '');
  // LeetCode's seed data also carries structured tests: prefer those values
  // when the printed input text is not machine-readable.
  const structured = example.args || example.arguments;
  if (Array.isArray(structured) && structured.length) {
    const names = example.paramNames || [];
    return structured.map((value, index) => ({
      name: names[index] || (index === 0 ? 'input' : `arg${index + 1}`),
      kind: 'value',
      value,
      text: JSON.stringify(value)
    }));
  }
  return params;
}

function label(value) {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value === null) return 'null';
  try { return JSON.stringify(value); } catch { return String(value); }
}

/* The sum checker only appears when the example really is a pair-sum question:
   a numeric parameter named target/goal/sum AND two distinct values that add
   up to it. Thresholds and lengths (Koko's h, merge's m and n) must never be
   described as "do they add up to the target". */
export function sumPairIndices(numbers, target) {
  if (!Array.isArray(numbers) || typeof target !== 'number') return null;
  for (let i = 0; i < numbers.length; i += 1) {
    for (let j = i + 1; j < numbers.length; j += 1) {
      if (Number(numbers[i]) + Number(numbers[j]) === target) return [i, j];
    }
  }
  return null;
}

const TARGET_NAME = /target|goal|sum|total/i;

export function pairTarget(params) {
  if (!Array.isArray(params)) return null;
  const arrayIndex = params.findIndex(param => param.kind === 'value'
    && classify(param.value) === 'array'
    && param.value.length > 1 && param.value.length <= 12
    && param.value.every(item => typeof item === 'number'));
  if (arrayIndex < 0) return null;
  const targetIndex = params.findIndex(param => param.kind === 'value'
    && typeof param.value === 'number' && TARGET_NAME.test(param.name));
  if (targetIndex < 0) return null;
  const numbers = params[arrayIndex].value;
  const target = params[targetIndex].value;
  if (!sumPairIndices(numbers, target)) return null;
  return { name: params[arrayIndex].name, numbers, target, targetName: params[targetIndex].name, paramIndex: arrayIndex };
}

/* A published answer only marks cells when it is a pair of real indices whose
   values add up to the target. [1,3,6,10] is a result, not a pair of indices. */
export function answerIndices(output, numbers, target) {
  let pair = output;
  if (typeof pair === 'string') {
    const match = /^\[?\s*(-?\d+)\s*,\s*(-?\d+)\s*\]?$/.exec(pair.trim());
    if (!match) return null;
    pair = [Number(match[1]), Number(match[2])];
  }
  if (!Array.isArray(pair) || pair.length !== 2) return null;
  if (!pair.every(Number.isInteger)) return null;
  if (!Array.isArray(numbers)) return null;
  const [first, second] = pair;
  if (first === second) return null;
  if (first < 0 || second < 0 || first >= numbers.length || second >= numbers.length) return null;
  if (typeof target === 'number' && Number(numbers[first]) + Number(numbers[second]) !== target) return null;
  return [...pair].sort((a, b) => a - b);
}

/* Pair questions ask for two values that reach a target. Sliding-window,
   subarray and subsequence problems have a numeric target too, but their task
   is a range, not a pair, so the checker stays out of their way. */
export function pairAllowed(problem) {
  const text = [problem?.title, ...(problem?.tags || []).map(tag => tag?.name || '')].join(' ');
  return !/subarray|substring|sliding window|window|subsequence|prefix|interval/i.test(text);
}

export function walkParam(params) {
  if (!Array.isArray(params)) return null;
  const index = params.findIndex(param => param.kind === 'value'
    && classify(param.value) === 'array' && param.value.length > 0);
  if (index < 0) return null;
  return { name: params[index].name, index, values: params[index].value };
}

function textBlock(text, className) {
  const node = document.createElement('span');
  node.className = className;
  node.textContent = text;
  return node;
}

function valueCell(value, index, options = {}) {
  const { onPick = null } = options;
  const interactive = typeof onPick === 'function';
  const cell = document.createElement(interactive ? 'button' : 'span');
  if (interactive) {
    cell.type = 'button';
    cell.setAttribute('aria-pressed', 'false');
    cell.addEventListener('click', () => onPick(index, cell));
  }
  cell.className = 'pv-cell' + (interactive ? '' : ' pv-cell--static');
  cell.dataset.pvIndex = String(index);
  const position = document.createElement('span');
  position.className = 'pv-position';
  position.textContent = String(index);
  const primary = document.createElement('b');
  primary.className = 'pv-value';
  primary.textContent = label(value);
  cell.append(position, primary);
  if (interactive) cell.setAttribute('aria-label', `index ${index}, value ${label(value)}`);
  return cell;
}

function arrayRow(values, options = {}) {
  const row = document.createElement('div');
  row.className = 'pv-row';
  row.setAttribute('role', 'group');
  if (options.name) row.setAttribute('aria-label', options.name);
  if (Number.isInteger(options.paramIndex)) row.dataset.pvArray = String(options.paramIndex);
  const total = values.length;
  const limit = Math.min(Number.isFinite(options.limit) ? options.limit : MAX_CELLS, total);
  values.slice(0, limit).forEach((value, index) => row.append(valueCell(value, index, { onPick: options.onPick })));
  if (total > limit) {
    // The cut is labelled and reversible: a silent "+N more" hid the rest of
    // the input from the reader.
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'pv-more';
    more.textContent = `+${total - limit} more`;
    more.setAttribute('aria-label', `Show all ${total} values`);
    more.addEventListener('click', () => row.replaceWith(arrayRow(values, { ...options, limit: total })));
    row.append(more);
  }
  return row;
}

function stringRow(text, options = {}) {
  const chars = Array.from(text);
  const row = document.createElement('div');
  row.className = 'pv-row pv-row--chars';
  const limit = Math.min(Number.isFinite(options.limit) ? options.limit : MAX_STRING_CELLS, chars.length);
  chars.slice(0, limit).forEach((char, index) => {
    const cell = valueCell(char === ' ' ? '␠' : char, index);
    cell.classList.add('pv-cell--char');
    row.append(cell);
  });
  if (chars.length > limit) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'pv-more';
    more.textContent = `+${chars.length - limit} more`;
    more.setAttribute('aria-label', `Show all ${chars.length} characters`);
    more.addEventListener('click', () => row.replaceWith(stringRow(text, { limit: chars.length })));
    row.append(more);
  }
  return row;
}

/* Pick two cells and sum them — only for examples that are genuinely asking
   for a pair that reaches a named target. */
function pairExplorer(figure, params, allowPair) {
  if (!allowPair) return null;
  const target = pairTarget(params);
  if (!target) return null;
  const { numbers } = target;

  const tools = document.createElement('div');
  tools.className = 'pv-tools';
  const hint = document.createElement('span');
  hint.className = 'pv-hint';
  hint.textContent = `Pick two values: do they add up to ${target.targetName} = ${label(target.target)}?`;
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'pv-tool pv-tool--quiet';
  clear.textContent = 'Clear';
  const status = document.createElement('p');
  status.className = 'pv-status';
  status.setAttribute('aria-live', 'polite');
  tools.append(hint, clear);

  const picked = [];
  const setStatus = text => { status.textContent = text; };
  const reset = () => {
    picked.length = 0;
    figure.querySelectorAll('.pv-cell.is-picked').forEach(cell => {
      cell.classList.remove('is-picked');
      cell.setAttribute('aria-pressed', 'false');
    });
    setStatus('');
  };
  const pick = (index, cell) => {
    const existing = picked.findIndex(item => item.index === index);
    if (existing >= 0) {
      picked.splice(existing, 1);
      cell.classList.remove('is-picked');
      cell.setAttribute('aria-pressed', 'false');
    } else {
      if (picked.length === 2) {
        const dropped = picked.shift();
        dropped.cell.classList.remove('is-picked');
        dropped.cell.setAttribute('aria-pressed', 'false');
      }
      picked.push({ index, value: numbers[index], cell });
      cell.classList.add('is-picked');
      cell.setAttribute('aria-pressed', 'true');
    }
    if (picked.length < 2) {
      setStatus(picked.length === 1 ? `Picked ${label(picked[0].value)} at index ${picked[0].index}. Pick one more.` : '');
      return;
    }
    const [first, second] = picked;
    const sum = Number(first.value) + Number(second.value);
    const indices = [first.index, second.index].sort((a, b) => a - b);
    if (sum === target.target) setStatus(`✓ ${label(first.value)} + ${label(second.value)} = ${target.target} · indices ${indices.join(' and ')}`);
    else setStatus(`✗ ${label(first.value)} + ${label(second.value)} = ${label(sum)} · ${target.targetName} is ${label(target.target)}`);
    status.classList.toggle('is-hit', sum === target.target);
    status.classList.toggle('is-miss', sum !== target.target);
  };
  clear.addEventListener('click', reset);
  figure.addEventListener('pv:reset', reset);
  figure.append(tools, status);
  return { pick, target: target.target, numbers, paramIndex: target.paramIndex };
}

function stepControls(figure, params) {
  const arrayParam = walkParam(params);
  if (!arrayParam || arrayParam.values.length > MAX_CELLS) return;
  const values = arrayParam.values;
  // Only this array's row: a second array in the same example must not share
  // or misalign the pointer.
  const row = figure.querySelector(`.pv-row[data-pv-array="${arrayParam.index}"]`);
  const cells = row ? Array.from(row.querySelectorAll('.pv-cell')) : [];
  if (!cells.length) return;
  // Only subtract a target when the example really is a pair-sum question;
  // otherwise "h − 3 = 5" would read as a rule the problem never stated.
  const pair = pairTarget(params);
  const target = pair ? pair.target : null;

  const bar = document.createElement('div');
  bar.className = 'pv-tools pv-stepper';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'pv-tool';
  back.textContent = '◀';
  back.setAttribute('aria-label', 'Previous index');
  const forward = document.createElement('button');
  forward.type = 'button';
  forward.className = 'pv-tool';
  forward.textContent = '▶';
  forward.setAttribute('aria-label', 'Next index');
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'pv-tool';
  play.textContent = 'Walk the input';
  const readout = document.createElement('span');
  readout.className = 'pv-readout';
  readout.setAttribute('aria-live', 'polite');
  bar.append(back, forward, play, readout);

  let index = -1;
  let timer = null;
  const stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
    play.textContent = 'Walk the input';
    play.classList.remove('is-playing');
  };
  const show = next => {
    cells.forEach(cell => cell.classList.remove('is-focus'));
    index = (next + cells.length) % cells.length;
    const cell = cells[index];
    if (!cell) return;
    cell.classList.add('is-focus');
    const value = values[index];
    readout.textContent = target === null || typeof value !== 'number'
      ? `${arrayParam.name}[${index}] = ${label(value)}`
      : `${arrayParam.name}[${index}] = ${label(value)}  ·  ${label(target)} − ${label(value)} = ${label(target - value)}`;
  };
  back.addEventListener('click', () => { stop(); show(index - 1); });
  forward.addEventListener('click', () => { stop(); show(index + 1); });
  play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    play.classList.add('is-playing');
    play.textContent = 'Pause';
    show(index + 1);
    timer = setInterval(() => {
      if (!figure.isConnected) { stop(); return; }
      if (index >= cells.length - 1) { stop(); return; }
      show(index + 1);
    }, 900);
  });
  figure.addEventListener('pv:reset', () => {
    stop();
    cells.forEach(cell => cell.classList.remove('is-focus'));
    readout.textContent = '';
  });
  figure.append(bar);
}

function renderExampleVisual(example, options = {}) {
  const { index = 1, compact = false, params: givenParams, allowPair = true } = options;
  const params = Array.isArray(givenParams) && givenParams.length ? givenParams : exampleParams(example);
  const output = parseExampleOutput(example?.output ?? example?.expected ?? '');
  const figure = document.createElement('figure');
  figure.className = 'pv-example' + (compact ? ' pv-example--compact' : '');
  figure.dataset.pvExample = String(index);

  const caption = document.createElement('figcaption');
  caption.className = 'pv-caption';
  const badge = document.createElement('span');
  badge.className = 'pv-badge';
  badge.textContent = `Example ${index}`;
  caption.append(badge);
  if (example?.output !== undefined || example?.expected !== undefined) {
    const out = document.createElement('span');
    out.className = 'pv-output';
    out.append(textBlock('Output', 'pv-output-label'));
    const code = document.createElement('code');
    code.textContent = Array.isArray(output) ? JSON.stringify(output) : label(output);
    out.append(code);
    caption.append(out);
  }
  figure.append(caption);

  const picker = pairExplorer(figure, params, allowPair);

  const list = document.createElement('div');
  list.className = 'pv-params';
  for (const param of params) {
    const block = document.createElement('div');
    block.className = 'pv-param';
    const name = document.createElement('span');
    name.className = 'pv-name';
    name.textContent = param.name;
    block.append(name);
    const value = param.kind === 'value' ? param.value : null;
    const kind = param.kind === 'value' ? classify(value) : 'raw';
    if (kind === 'array') {
      const paramIndex = params.indexOf(param);
      block.append(arrayRow(value, { name: param.name, paramIndex, onPick: picker?.pick }));
      const count = document.createElement('span');
      count.className = 'pv-count';
      count.textContent = `${value.length} value${value.length === 1 ? '' : 's'}`;
      block.append(count);
    } else if (kind === 'matrix') {
      const matrix = document.createElement('div');
      matrix.className = 'pv-matrix';
      value.slice(0, 10).forEach(row => {
        const line = document.createElement('div');
        line.className = 'pv-row';
        (Array.isArray(row) ? row : [row]).slice(0, MAX_CELLS).forEach(item => {
          const cell = document.createElement('span');
          cell.className = 'pv-cell pv-cell--static';
          const primary = document.createElement('b');
          primary.className = 'pv-value';
          primary.textContent = label(item);
          cell.append(primary);
          line.append(cell);
        });
        matrix.append(line);
      });
      block.append(matrix);
      if (value.length > 10) {
        const more = document.createElement('span');
        more.className = 'pv-count';
        more.textContent = `showing 10 of ${value.length} rows`;
        block.append(more);
      }
    } else if (kind === 'string') {
      block.append(stringRow(value));
    } else if (kind === 'scalar') {
      const valueChip = document.createElement('b');
      valueChip.className = 'pv-scalar';
      valueChip.textContent = label(value);
      block.append(valueChip);
      if (typeof value === 'number') {
        const note = document.createElement('span');
        note.className = 'pv-count';
        note.textContent = 'number';
        block.append(note);
      }
    } else {
      block.append(textBlock(param.text || label(value), 'pv-raw'));
    }
    list.append(block);
  }
  if (!params.length) {
    const empty = document.createElement('p');
    empty.className = 'pv-raw';
    empty.textContent = 'This example has no printed input. The output above is the published answer.';
    list.append(empty);
  }
  figure.append(list);

  stepControls(figure, params);

  const answer = answerIndices(output, picker?.numbers, picker?.target);
  if (answer && picker) {
    const tools = document.createElement('div');
    tools.className = 'pv-tools pv-tools--answer';
    const show = document.createElement('button');
    show.type = 'button';
    show.className = 'pv-tool pv-tool--quiet';
    show.textContent = 'Show the published answer';
    show.addEventListener('click', () => {
      figure.dispatchEvent(new CustomEvent('pv:reset'));
      const row = figure.querySelector(`.pv-row[data-pv-array="${picker.paramIndex}"]`);
      const cells = row ? Array.from(row.querySelectorAll('.pv-cell')) : [];
      const marks = answer.filter(index => cells[index]);
      cells.forEach(cell => cell.classList.remove('is-answer'));
      marks.forEach(index => cells[index].classList.add('is-answer'));
      show.textContent = marks.length === answer.length ? `Answer: indices ${answer.join(', ')}` : 'Show the published answer';
      show.classList.add('is-revealed');
    });
    tools.append(show);
    if (example?.note) tools.append(textBlock(example.note, 'pv-note'));
    figure.append(tools);
  } else if (example?.note) {
    const note = document.createElement('p');
    note.className = 'pv-note';
    note.textContent = example.note;
    figure.append(note);
  }

  return figure;
}

export function mountProblemVisual(host, problem, options = {}) {
  if (!host || !problem) return null;
  const examples = Array.isArray(problem.examples) ? problem.examples : [];
  if (!examples.length) return null;
  const limit = Number.isFinite(options.limit) ? options.limit : examples.length;
  const allowPair = options.allowPair ?? pairAllowed(problem);
  host.replaceChildren();
  const wrap = document.createElement('section');
  wrap.className = 'pv-wrap' + (options.compact ? ' pv-wrap--compact' : '');
  wrap.setAttribute('aria-label', 'Problem examples, visualised');
  const head = document.createElement('div');
  head.className = 'pv-head';
  const title = document.createElement('h3');
  title.textContent = 'The data in this problem';
  const sub = document.createElement('p');
  sub.className = 'pv-sub';
  sub.textContent = allowPair && examples.some(example => pairTarget(exampleParams(example)))
    ? 'Indexed cells, the named target, and the published output. Pick values to test the rule yourself; nothing here gives the algorithm away.'
    : 'Indexed cells and the published output. Step through the data yourself; nothing here gives the algorithm away.';
  head.append(title, sub);
  wrap.append(head);
  const shown = examples.slice(0, Math.max(1, limit));
  shown.forEach((example, index) => wrap.append(renderExampleVisual(example, { index: index + 1, compact: options.compact, allowPair })));
  if (examples.length > shown.length && options.showRest !== false) {
    const more = document.createElement('details');
    more.className = 'pv-more-examples';
    const summary = document.createElement('summary');
    const rest = examples.slice(shown.length);
    summary.textContent = `Show ${rest.length} more example${rest.length === 1 ? '' : 's'}`;
    more.append(summary);
    // Render the extra examples on first open so a compact briefing stays
    // light even for problems with a long example list.
    more.addEventListener('toggle', () => {
      if (!more.open || more.dataset.pvLoaded === 'true') return;
      more.dataset.pvLoaded = 'true';
      rest.forEach((example, offset) => {
        more.append(renderExampleVisual(example, { index: shown.length + offset + 1, compact: true, allowPair }));
      });
    });
    wrap.append(more);
  }
  host.append(wrap);
  return wrap;
}
