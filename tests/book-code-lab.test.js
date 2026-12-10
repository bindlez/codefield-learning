import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCode,
  labSections,
  manualSectionsFor,
  normalizeOutput,
  outputMatches,
  printedOutputForCheck,
  surroundingProse,
  traceAllowsCheck,
  traceSummary
} from '../app/book-code-lab-model.js';

test('code map finds bindings, functions, methods and control flow without executing', () => {
  const source = [
    'def greet(name)',
    '  letters = name.chars',
    '  letters.each do |letter|',
    '    puts letter.upcase',
    '  end',
    '  if letters.length > 2',
    '    puts "long"',
    '  end',
    'end',
    'greet("Ada")'
  ].join('\n');
  const map = analyzeCode(source, 'ruby');
  assert.equal(map.lines, 10);
  assert.equal(map.codeLines, 10);
  assert.equal(map.blankLines, 0);
  assert.ok(map.functions.some(fn => fn.name === 'greet' && fn.line === 1));
  assert.ok(map.flow.some(item => item.kind === 'loop' && item.line === 3));
  assert.ok(map.flow.some(item => item.kind === 'branch' && item.line === 6));
  assert.ok(map.methods.includes('chars'));
  assert.ok(map.methods.includes('upcase'));
  assert.ok(map.variables.some(variable => variable.name === 'letters'));
  assert.ok(map.concepts.includes('loops'));
  assert.ok(map.concepts.includes('conditions'));
  assert.ok(map.concepts.includes('functions'));
  assert.ok(map.concepts.includes('methods'));
});

test('the field guide follows the code, not a fixed list', () => {
  const manual = {
    sections: [
      { title: 'Execution model', lead: 'How a script runs' },
      { title: 'Control flow and blocks', lead: 'Loops and branches' },
      { title: 'Arrays and hashes', lead: 'Collections' },
      { title: 'Strings', lead: 'Text' },
      { title: 'Errors and edge cases', lead: 'Boundaries' }
    ]
  };
  const selected = manualSectionsFor(manual, 'def x\n  [1, 2].each { |n| puts n }\nend');
  assert.ok(selected.some(section => section.title === 'Execution model'));
  assert.ok(selected.some(section => section.title === 'Control flow and blocks'));
  assert.ok(selected.some(section => section.title === 'Arrays and hashes'));
  assert.ok(selected.length <= 3);
  assert.equal(new Set(selected).size, selected.length);
  assert.equal(manualSectionsFor({ sections: [] }, 'x = 1').length, 0);
});

test('trace summary counts conditions, iterations, values and hot lines', () => {
  const steps = [
    { line: 2, event: 'assignment', variables: [{ name: 'i', value: '0' }] },
    { line: 3, event: 'condition', result: true, variables: [{ name: 'i', value: '0' }] },
    { line: 4, event: 'iteration', result: '1', variables: [{ name: 'n', value: '1' }], changes: [{ path: 'i', after: { display: '1' } }] },
    { line: 3, event: 'condition', result: false, variables: [{ name: 'i', value: '1' }] },
    { line: 4, event: 'iteration', result: '2', variables: [{ name: 'n', value: '2' }] }
  ];
  const summary = traceSummary(steps);
  assert.equal(summary.steps, 5);
  assert.equal(summary.lines, 3);
  assert.equal(summary.values, 2);
  assert.equal(summary.conditions, 2);
  assert.equal(summary.trueConditions, 1);
  assert.equal(summary.falseConditions, 1);
  assert.equal(summary.iterations, 2);
  assert.equal(summary.changes, 1);
  assert.equal(summary.hottestLine, 3);
  assert.equal(summary.hottestVisits, 2);
  assert.equal(traceSummary([]), null);
});

test('expected output checks ignore line-ending and trailing-space noise', () => {
  assert.equal(normalizeOutput('a  \r\nb\t\r\n'), 'a\nb');
  assert.equal(outputMatches('hello\r\nworld  ', 'hello\nworld'), true);
  assert.equal(outputMatches('hello\nworld', 'hello\nword'), false);
  assert.equal(outputMatches('anything', '   '), false);
});

test('checkpoint auto-grading only accepts printed output from a clean run', () => {
  assert.equal(printedOutputForCheck({ok: true, output: 'ok\n'}), 'ok\n');
  assert.equal(printedOutputForCheck({ok: true, value: 'ok'}), '');
  assert.equal(printedOutputForCheck({ok: false, output: 'ok', error: 'boom'}), null);
  assert.equal(traceAllowsCheck({output: 'ok', trace: {status: 'ok'}}), true);
  assert.equal(traceAllowsCheck({output: 'ok', error: 'boom', trace: {status: 'error'}}), false);
  assert.equal(traceAllowsCheck(null), false);
});

test('surrounding prose stays inside the chapter and lab sections exclude prose', () => {
  const chapter = {
    sections: [
      { id: 'p1', type: 'prose', text: 'Before one.' },
      { id: 'p2', type: 'prose', text: 'Before two.' },
      { id: 'c1', type: 'code', code: 'puts 1', caption: 'Listing 1.1', language: 'ruby', source: { page: 12 } },
      { id: 'p3', type: 'prose', text: 'After one.' },
      { id: 'p4', type: 'prose', text: 'After two.' },
      { id: 'e1', type: 'checkpoint', prompt: 'Write a loop', language: 'ruby' }
    ]
  };
  const context = surroundingProse(chapter, 'c1');
  assert.deepEqual(context.before, ['Before one.', 'Before two.']);
  assert.deepEqual(context.after, ['After one.', 'After two.']);
  const map = labSections(chapter);
  assert.deepEqual(map.map(item => item.id), ['c1', 'e1']);
  assert.equal(map[0].page, 12);
  assert.equal(map[1].label, 'Write a loop');
});
