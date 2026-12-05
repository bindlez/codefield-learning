// Turn a failed run into the next concrete move. This is deliberately free of
// DOM dependencies in the analysis half so it can be tested and reused by the
// playground, practice runner and future surfaces.
import { debugReport, renderDebugLadder } from './debug-ladder.js';

const clean = value => String(value ?? '').replace(/\r\n?/g, '\n').trim();

export function firstDifference(actual, expected, path = '') {
  if (Array.isArray(actual) && Array.isArray(expected)) {
    const length = Math.max(actual.length, expected.length);
    for (let index = 0; index < length; index += 1) {
      const at = `${path}[${index}]`;
      if (index >= actual.length) return {at, actual: undefined, expected: expected[index], reason: 'missing'};
      if (index >= expected.length) return {at, actual: actual[index], expected: undefined, reason: 'extra'};
      const inner = firstDifference(actual[index], expected[index], at);
      if (inner) return inner;
    }
    return null;
  }
  if (typeof actual === 'number' && typeof expected === 'number') {
    if (Object.is(actual, expected) || Math.abs(actual - expected) <= 1e-9) return null;
  } else if (actual === expected) return null;
  return {at: path || 'the returned value', actual, expected, reason: 'value'};
}

function errorLine(text) {
  const patterns = [
    /:(\d+):(\d+)(?:\D|$)/,
    /\bline\s+(\d+)\b/i,
    /\bL(\d+)\b/,
    /\((\d+):\d+\)/
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match) {
      const line = Number(match[1]);
      if (Number.isInteger(line) && line > 0) return line;
    }
  }
  return null;
}

function nameFromError(text) {
  return text.match(/\b([A-Z][A-Za-z]*(?:Error|Exception))\b/)?.[1] || '';
}

function shortValue(value) {
  if (value === undefined) return 'nothing';
  try {
    const text = JSON.stringify(value);
    if (text === undefined) return String(value);
    return text.length > 120 ? text.slice(0, 117) + '…' : text;
  } catch {
    return String(value).slice(0, 120);
  }
}

/**
 * @returns {{tone:'error'|'warn', tag:string, title:string, where:string, next:string, line:number|null}}
 */
export function nextMoveFor({error = '', expected, actual, unordered = false, phase = 'run'} = {}) {
  const text = clean(error);
  const hasMismatch = expected !== undefined && actual !== undefined;
  if (hasMismatch && !text) {
    const difference = firstDifference(actual, expected) || {at: 'the returned value', actual, expected};
    const orderOnly = Array.isArray(actual) && Array.isArray(expected)
      && actual.length === expected.length
      && [...actual].sort().join('\u0000') === [...expected].sort().join('\u0000');
    const where = difference.reason === 'missing'
      ? Array.isArray(actual) && actual.length === 0
        ? `The result is empty. Expected ${shortValue(expected)}.`
        : `The result stops before ${difference.at}. Expected ${shortValue(difference.expected)} there.`
      : difference.reason === 'extra'
        ? `The result has an extra item at ${difference.at}: ${shortValue(difference.actual)}.`
        : `At ${difference.at}: expected ${shortValue(difference.expected)}, returned ${shortValue(difference.actual)}.`;
    return {
      tone: 'warn',
      tag: 'ONE EXAMPLE IS OFF',
      title: orderOnly && !unordered ? 'The right items are in the wrong order' : 'One example returns a different value',
      where,
      next: orderOnly && !unordered
        ? 'This problem does not say “any order”, so sort or construct the result in the required order, then run the examples again.'
        : 'Trace this input by hand. Write down the value after each loop, and stop at the first place your result and the expected result disagree.',
      line: null
    };
  }

  const name = nameFromError(text);
  const line = errorLine(text);
  const where = line ? `Line ${line} is the first place to look.` : 'The error is below; its innermost location is the first place to look.';

  if (/SyntaxError|ParserError/i.test(name)) {
    return {
      tone: 'error',
      tag: 'STOPPED BEFORE RUNNING',
      title: 'The code could not be parsed',
      where,
      next: 'Read the marked line and the line just above it. Check for an unclosed quote, bracket or block, then run again.',
      line
    };
  }
  if (/ReferenceError|NameError/i.test(name)) {
    return {
      tone: 'error',
      tag: 'UNKNOWN NAME',
      title: 'A name is used before it exists',
      where,
      next: 'Check the spelling, define the value before this line, or make sure the assignment actually runs.',
      line
    };
  }
  if (/TypeError|NoMethodError/i.test(name)) {
    return {
      tone: 'error',
      tag: 'WRONG VALUE TYPE',
      title: 'This value does not support that operation',
      where,
      next: 'Inspect the receiver just before this line. If it can be nil or a different type, handle that case or convert it deliberately.',
      line
    };
  }
  if (/RangeError|StackOverflow|SystemStack/i.test(name)) {
    return {
      tone: 'error',
      tag: 'RUNAWAY WORK',
      title: 'The work is repeating without a stop',
      where,
      next: 'Check the loop counter or the recursive base case. Every pass must move closer to the condition that ends it.',
      line
    };
  }
  if (phase === 'compile' || /compile|compiler|build/i.test(text)) {
    return {
      tone: 'error',
      tag: 'BUILD FAILED',
      title: 'The program did not build',
      where,
      next: 'Start with the first compiler message, not the last. Fix that line, then build again before reading the rest.',
      line
    };
  }
  return {
    tone: 'error',
    tag: 'RUN STOPPED',
    title: 'The program stopped with an error',
    where,
    next: 'Read the first line of the message, jump to the location, and inspect the value used there before changing more code.',
    line
  };
}

export function renderNextMoveCard(context = {}, handlers = {}) {
  const move = context.move || nextMoveFor(context);
  const card = document.createElement('article');
  card.className = `next-move next-move--${move.tone || 'error'}`;
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', move.title);
  card.dataset.summary = `${move.tag}: ${move.title}`;
  if (Number.isInteger(move.line) && move.line > 0) card.dataset.line = String(move.line);

  const head = document.createElement('div');
  head.className = 'next-move-head';
  const kicker = document.createElement('span');
  kicker.className = 'next-move-kicker';
  kicker.textContent = 'NEXT MOVE';
  const tag = document.createElement('span');
  tag.className = 'next-move-tag';
  tag.textContent = move.tag;
  head.append(kicker, tag);

  const title = document.createElement('h3');
  title.className = 'next-move-title';
  title.textContent = move.title;

  const where = document.createElement('p');
  where.className = 'next-move-where';
  const whereLabel = document.createElement('b');
  whereLabel.textContent = 'WHERE';
  where.append(whereLabel, document.createTextNode(move.where));

  const next = document.createElement('p');
  next.className = 'next-move-do';
  const nextLabel = document.createElement('b');
  nextLabel.textContent = 'DO THIS';
  next.append(nextLabel, document.createTextNode(move.next));

  card.append(head, title, where, next);

  // Rust-style frame, help and the two-rung nudge ladder. Pure local analysis:
  // no model is consulted and nothing is sent anywhere.
  let ladderLine = null;
  if (context.code) {
    const report = debugReport({
      ...context,
      difference: context.difference || (context.expected !== undefined && context.actual !== undefined ? firstDifference(context.actual, context.expected) : undefined)
    });
    if (move.line && !report.line) report.line = move.line;
    const ladder = renderDebugLadder(report, {
      onGoToLine: handlers.onGoToLine,
      onAskAi: handlers.onAskAi,
      onReveal: handlers.onReveal,
      excludeTitle: move.title
    });
    if (ladder) {
      ladder.dataset.moveTag = move.tag;
      card.dataset.reportCode = report.code;
      card.append(ladder);
      ladderLine = report.line || null;
      // The analyzer finds the user frame even when the summary string only
      // carries an interpreter line (Pyodide tracebacks), so its line wins.
      if (report.line) {
        where.replaceChildren(whereLabel, document.createTextNode(`Line ${report.line} is the first place to look.`));
      }
    }
  }

  const actions = document.createElement('div');
  actions.className = 'next-move-actions';
  if (handlers.onGoToLine && move.line && !ladderLine) {
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'next-move-primary';
    go.textContent = `Go to line ${move.line}`;
    go.onclick = () => handlers.onGoToLine(move.line);
    actions.append(go);
  }
  if (handlers.onHint) {
    const hint = document.createElement('button');
    hint.type = 'button';
    hint.className = 'next-move-quiet';
    hint.textContent = 'Show a hint';
    hint.onclick = handlers.onHint;
    actions.append(hint);
  }
  if (handlers.onTrace) {
    const trace = document.createElement('button');
    trace.type = 'button';
    trace.className = 'next-move-quiet';
    trace.textContent = 'Open trace';
    trace.onclick = handlers.onTrace;
    actions.append(trace);
  }
  if (actions.children.length) card.append(actions);
  return card;
}
