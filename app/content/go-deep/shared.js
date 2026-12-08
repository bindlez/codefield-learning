// Authoring helpers for Go: The Deep Path.
// The Content SDK owns validation and rendering; these helpers only keep the
// seminar files readable. Every runnable Go program is a complete program so
// the course test can compile and execute it exactly as a learner would.

export const p = text => ({ type: 'prose', text });

export const go = (source, caption = '', options = {}) => ({
  type: 'code',
  language: 'go',
  code: source,
  caption,
  ...options
});

/** A snippet that intentionally fails to compile, shown as evidence. */
export const broken = (source, caption = '') => go(source, caption, {
  runnable: false,
  label: 'Does not compile'
});

/** A compilable snippet that deliberately panics at run time. */
export const runtimeTrap = (source, caption = '') => go(source, caption, {
  runnable: false,
  label: 'Fails at run time'
});

/** A shell, file-layout, or environment sketch that the browser cannot run. */
export const shell = (source, caption = '', label = 'Shell') => ({
  type: 'code',
  language: 'bash',
  code: source,
  caption,
  label,
  runnable: false
});

export const file = (language, source, caption = '', label = '') => ({
  type: 'code',
  language,
  code: source,
  caption,
  runnable: false,
  ...(label ? { label } : {})
});

export const note = (title, text, tone = 'tip') => ({ type: 'callout', title, text, tone });

const quizHash = text => {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
};

/**
 * Rotate the authored options deterministically so the correct answer is not
 * always in the same position. The explanation and option text stay intact.
 */
export const quiz = (question, options, answer, explain) => {
  const shift = options.length ? quizHash(question + '|' + options.join('|')) % options.length : 0;
  const rotated = options.map((_, index) => options[(index + shift) % options.length]);
  return {
    type: 'quiz',
    question,
    options: rotated,
    answer: (answer - shift + options.length) % options.length,
    explain
  };
};

export const retrieval = (prompt, answer, hint = 'Say the rule in one sentence, then trace one tiny example by hand before revealing the answer.') => ({
  type: 'retrieval',
  prompt,
  answer,
  hint
});

const escapeHtml = text => String(text).replace(/[&<>]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character]);
const inlineCode = step => escapeHtml(step).replace(/`([^`]+)`/g, '<code>$1</code>');

export const drill = (steps, title = 'Practice ladder') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${inlineCode(step)}</li>`).join('') + '</ol>'
});

export const mission = (steps, title = '120-minute seminar') => ({
  type: 'callout',
  tone: 'note',
  title,
  html: '<ol>' + steps.map(step => `<li>${escapeHtml(step)}</li>`).join('') + '</ol>'
});

export const bookMap = (sections, extra = '') => note(
  'Book map',
  `Read alongside The Go Programming Language, ${sections}; Effective Go; and the official Go documentation.${extra ? ' ' + extra : ''} Every explanation and exercise here is original.`
);

const importBlock = /\nimport\s*\(([\s\S]*?)\)\n/;
const singleImport = /\nimport\s+((?:\w+\s+)?"(?:[^"\\]|\\.)*")\n/;

const importName = spec => {
  const alias = spec.match(/^(\w+)\s+/)?.[1];
  if (alias) return alias;
  const path = spec.match(/"([^"]+)"/)?.[1] || '';
  return path.split('/').pop();
};

const cleanTodo = text => String(text).replace(/\s+/g, ' ').replace(/\*\//g, '* /').trim();

/**
 * Turn a solved program into a topic-specific scaffold: keep the package's
 * types, constants, and helper functions, keep only the imports those helpers
 * still use, and leave main as a TODO. Falls back to the authored starter when
 * the solution has no separable main.
 */
function deriveScaffold(solution, prompt, kind, fallback) {
  const mainAt = solution.indexOf('\nfunc main() {');
  if (mainAt < 0) return fallback;
  let prefix = solution.slice(0, mainAt);
  const specs = [];

  const block = prefix.match(importBlock);
  if (block) {
    for (const line of block[1].split('\n')) {
      const spec = line.trim();
      if (spec) specs.push(spec);
    }
    prefix = prefix.slice(0, block.index) + prefix.slice(block.index + block[0].length);
  }
  const single = prefix.match(singleImport);
  if (single) {
    specs.push(single[1].trim());
    prefix = prefix.slice(0, single.index) + prefix.slice(single.index + single[0].length);
  }

  const setup = [];
  const names = [];
  const mainLines = solution.slice(mainAt + '\nfunc main() {'.length).split('\n').slice(1);
  for (const line of mainLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed === '}') break;
    if (!/^(?:\w+(?:\s*,\s*\w+)*\s*:=|var\s+\w+|const\s+\w+)/.test(trimmed)) break;
    if ((trimmed.match(/{/g) || []).length !== (trimmed.match(/}/g) || []).length) break;
    const assignment = trimmed.match(/^(?:var|const)?\s*[\w,\s]+?\s*(?::=|=)\s*(.+)$/);
    if (assignment) {
      const value = assignment[1].trim();
      const dataLiteral = /^(?:make\(|new\(|\[|\{|map\[|&?\w+(?:\[[^\]]*\])?\{|\"(?:[^\"\\]|\\.)*\"|`[^`]*`|'(?:[^'\\]|\\.)*'|-?\d|true$|false$|nil$)/;
      if (!dataLiteral.test(value)) break;
    }
    setup.push(trimmed);
    const keyword = trimmed.match(/^(?:var|const)\s+(\w+)/);
    if (keyword) {
      names.push(keyword[1]);
    } else {
      const declaration = trimmed.match(/^([^:=]+?)\s*:=/);
      if (declaration) {
        for (const name of declaration[1].split(',')) {
          const clean = name.trim();
          if (clean !== '_' && /^\w+$/.test(clean)) names.push(clean);
        }
      }
    }
    if (setup.length >= 2) break;
  }

  const body = (prefix + '\n' + setup.join('\n')).replace(/`[^`]*`/g, '');
  const kept = specs.filter(spec => {
    const name = importName(spec);
    if (name === '_' || name === '.') return true;
    return new RegExp('\\b' + name + '\\b').test(body);
  });
  if (!kept.some(spec => /"fmt"/.test(spec))) kept.unshift('"fmt"');

  prefix = prefix.replace(/(package\s+\w+[^\n]*\n)/, '$1\nimport (\n    ' + kept.join('\n    ') + '\n)\n');
  const setupBlock = setup.length ? '\n    ' + setup.join('\n    ') : '';
  const blankBlock = names.length ? '\n    _ = ' + names.join('\n    _ = ') : '';
  return prefix.trimEnd() + '\n\nfunc main() {' + setupBlock + blankBlock + '\n    // TODO: ' + cleanTodo(prompt) + '\n    fmt.Println("TODO: finish the ' + kind + '")\n}\n';
}

export const lab = (title, task, starter, expected, hints, solution, loot) => ({
  type: 'lab',
  title,
  task,
  language: 'go',
  starter: /TODO: finish the lab/.test(starter) ? deriveScaffold(solution, task, 'lab', starter) : starter,
  expected,
  hints,
  solution,
  loot
});

export const checkpoint = (prompt, starter, expected, hints, solution) => ({
  language: 'go',
  prompt,
  starter: /TODO: finish the checkpoint/.test(starter) ? deriveScaffold(solution, prompt, 'checkpoint', starter) : starter,
  expect: typeof expected === 'string' ? { kind: 'output', value: expected } : expected,
  hints,
  solution
});

/**
 * Assemble one deep seminar. Teaching sections carry the lesson-specific
 * explanation; the shared closing apparatus makes every seminar practice the
 * same way: read the implementation, compare it with another runtime, recall
 * the rule, drill it, plan the session, then return to the reference.
 */
export function seminar({
  id,
  number,
  title,
  summary,
  tags,
  level = 'advanced',
  minutes = 120,
  objectives,
  body,
  underHood,
  compare,
  retrieval: recall,
  drill: steps,
  agenda,
  book,
  checkpoint: finalCheckpoint,
  problem
}) {
  return {
    id,
    title: `Seminar ${String(number).padStart(2, '0')} · ${title}`,
    summary,
    level,
    minutes,
    language: 'go',
    tags: ['Go', ...tags],
    objectives,
    sections: [
      ...body,
      note('Under the hood', underHood, 'note'),
      note('From another language', compare, 'note'),
      retrieval(recall.prompt, recall.answer, recall.hint),
      drill(steps),
      mission(agenda),
      bookMap(book)
    ],
    checkpoint: finalCheckpoint,
    problem
  };
}

/** A graded Go problem: the harness injects package, imports, and tests. */
export const problem = fields => ({
  language: 'go',
  ...fields
});
