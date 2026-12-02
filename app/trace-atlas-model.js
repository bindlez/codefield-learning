// Pure layout model for the Trace Atlas.
//
// The atlas is a map of one recorded run, not another trace parser. It reads
// the canonical step envelope and turns it into lanes, points, and nested
// source regions. Keeping this module DOM-free makes the whole-picture layout
// testable without a browser.

export const ATLAS_LAYOUT = Object.freeze({
  row: 30,
  top: 42,
  codeLeft: 16,
  codeWidth: 310,
  mapGap: 54,
  stepGap: 58,
  minWidth: 620,
  minHeight: 300
});

const TONES = Object.freeze({
  start: 'slate',
  line: 'slate',
  condition: 'gold',
  iteration: 'lilac',
  assignment: 'mint',
  mutation: 'mint',
  call: 'lilac',
  return: 'lilac',
  output: 'blue',
  exception: 'coral',
  end: 'slate'
});

export const ATLAS_TONES = TONES;

export function eventTone(event) {
  return TONES[event] || 'slate';
}

export function atlasLines(source) {
  return String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
}

function squash(value, length = 46) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > length ? text.slice(0, Math.max(1, length - 1)) + '…' : text;
}

function blockKind(text) {
  const line = String(text ?? '').trim();
  if (/^(?:async\s+)?(?:def|function|class|module|struct|impl|fn|func)\b/.test(line)) return 'scope';
  if (/^(?:for|while|until|loop|each|times|map|filter|reduce|do)\b/.test(line)) return 'loop';
  if (/^(?:if|unless|case|switch|when|else|elsif|try|catch|rescue|ensure)\b/.test(line)) return 'branch';
  return null;
}

function blockLabel(text) {
  const line = String(text ?? '').trim();
  if (!line) return '';
  const kind = blockKind(line);
  if (!kind) return '';
  return squash(line.replace(/[{(:]\s*$/, ''), 34);
}

/**
 * Infer nested source regions from indentation. This is intentionally a
 * structural sketch, not a language parser: it never executes source and
 * never invents a frame or call path.
 */
export function atlasBlocks(lines) {
  const stack = [];
  const blocks = [];
  let previous = null;

  function closeAt(index) {
    while (stack.length) {
      const block = stack.pop();
      if (index < block.start) continue;
      blocks.push({ ...block, end: Math.max(block.start, index) });
    }
  }

  for (let index = 0; index < lines.length; index++) {
    const raw = lines[index];
    if (!raw.trim()) continue;
    const indent = raw.match(/^\s*/)[0].replace(/\t/g, '  ').length;
    if (!previous) {
      previous = { index, indent };
      continue;
    }
    if (indent > previous.indent) {
      stack.push({
        depth: stack.length,
        indent,
        start: index,
        header: previous.index,
        kind: blockKind(lines[previous.index]) || 'scope',
        label: blockLabel(lines[previous.index]) || 'block'
      });
    } else if (indent < previous.indent) {
      while (stack.length && indent < stack[stack.length - 1].indent) {
        const block = stack.pop();
        blocks.push({ ...block, end: Math.max(block.start, previous.index) });
      }
    }
    previous = { index, indent };
  }
  closeAt(lines.length - 1);
  return blocks
    .map(block => ({
      ...block,
      // Include the header line in the visible region when there is one.
      yStart: Math.max(0, (block.header ?? block.start)) * ATLAS_LAYOUT.row,
      yEnd: (Math.max(block.start, block.end) + 1) * ATLAS_LAYOUT.row
    }))
    .sort((a, b) => a.start - b.start || a.depth - b.depth);
}

function stepLine(step, fallback) {
  const line = Number(step?.line);
  return Number.isInteger(line) && line > 0 ? line : fallback;
}

/**
 * Turn a canonical trace into one stable scene.
 *
 * x is execution order. y is the source line. Repeated visits to one line
 * therefore stack into a horizontal constellation, which is the whole-run
 * pattern a caret in a text editor cannot show.
 */
export function buildAtlasModel({ trace = null, steps = [], source = '' } = {}) {
  const recordedSource = trace && typeof trace.source === 'string' ? trace.source : '';
  const text = recordedSource || String(source ?? '');
  const lines = atlasLines(text);
  const blocks = atlasBlocks(lines);
  const list = Array.isArray(steps) ? steps.filter(step => step && typeof step === 'object') : [];
  const layout = ATLAS_LAYOUT;
  const maxLine = Math.max(1, lines.length);
  let lastLine = 1;
  const points = list.map((step, index) => {
    const line = Math.min(maxLine, stepLine(step, lastLine));
    lastLine = line;
    return {
      ...step,
      atlasIndex: index,
      line,
      x: layout.codeWidth + layout.mapGap + index * layout.stepGap,
      y: layout.top + (line - 1) * layout.row,
      tone: eventTone(step.event),
      changed: Array.isArray(step.changes) && step.changes.length > 0
    };
  });

  for (const block of blocks) {
    block.visits = points.filter(point => {
      const line = point.line - 1;
      return line >= Math.max(0, block.header ?? block.start) && line <= block.end;
    }).length;
  }

  const visited = new Set(points.filter(point => Number.isInteger(point.line)).map(point => point.line));
  const values = new Set();
  let changes = 0;
  let exceptions = 0;
  for (const point of points) {
    for (const variable of point.snapshot?.vars || point.variables || []) {
      if (variable && typeof variable.name === 'string') values.add(variable.name);
    }
    changes += Array.isArray(point.changes) ? point.changes.length : 0;
    if (point.event === 'exception' || point.error) exceptions++;
  }
  const loopBlocks = blocks.filter(block => block.kind === 'loop');
  const loopPasses = loopBlocks.reduce((max, block) => Math.max(max, block.visits || 0), 0);
  const width = Math.max(
    layout.minWidth,
    layout.codeWidth + layout.mapGap + Math.max(1, points.length) * layout.stepGap + 26
  );
  const height = Math.max(layout.minHeight, layout.top * 2 + maxLine * layout.row);

  return {
    trace,
    source: text,
    lines,
    blocks,
    points,
    width,
    height,
    visitedLines: visited.size,
    maxLine,
    stats: {
      steps: points.length,
      lines: visited.size,
      variables: values.size,
      changes,
      exceptions,
      loopPasses,
      events: Object.fromEntries([...new Set(points.map(point => point.event))].map(event => [
        event,
        points.filter(point => point.event === event).length
      ]))
    }
  };
}

export function atlasPointPath(points) {
  if (!Array.isArray(points) || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index++) {
    const p0 = points[index - 1] || points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function atlasStepSummary(step) {
  if (!step) return '';
  const event = String(step.event || 'line');
  if (event === 'start') return 'Recording begins';
  if (event === 'end') return 'Recording ends';
  if (event === 'exception' || step.error) return step.error?.type || 'Exception';
  if (Array.isArray(step.changes) && step.changes.length) {
    const first = step.changes[0];
    const before = first.before?.display ?? '—';
    const after = first.after?.display ?? '—';
    return `${first.path}  ${before} → ${after}`;
  }
  const values = step.snapshot?.vars || step.variables || [];
  if (values.length) {
    const first = values[0];
    return `${first.name} = ${first.display ?? first.value ?? '—'}`;
  }
  if (step.result !== undefined && step.result !== null) {
    return `result ${step.result.display ?? step.result}`;
  }
  return step.story || event;
}

export function atlasStepLabel(step, index) {
  if (!step) return 'Step';
  const event = String(step.event || 'line').replace(/^\w/, letter => letter.toUpperCase());
  return `Step ${index + 1}: ${event}${step.line ? ' on line ' + step.line : ''}. ${atlasStepSummary(step)}`;
}
