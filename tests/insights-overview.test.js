import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeOverview, overviewSummary } from '../app/insights-overview.js';

test('overview counts code, comments, blank lines and review signals', () => {
  const source = [
    '# Count words',
    'def count(words)',
    '  total = 0',
    '  words.each do |word|',
    '    if word.length > 3',
    '      total += 1',
    '    end',
    '  end',
    '  return total',
    'end',
    '',
    '# TODO: add tests',
    'puts count(%w[one three seven])'
  ].join('\n');
  const analysis = analyzeOverview(source, 'ruby', [['total', 'Integer'], ['words', 'Array']]);
  assert.equal(analysis.lines, 13);
  assert.equal(analysis.codeLines, 10);
  assert.equal(analysis.commentLines, 2);
  assert.equal(analysis.blankLines, 1);
  assert.equal(analysis.functions, 1);
  assert.equal(analysis.loops, 1);
  assert.equal(analysis.branches, 1);
  assert.equal(analysis.returns, 1);
  assert.equal(analysis.maxDepth, 3);
  assert.equal(analysis.maxDepthLine, 6);
  assert.equal(analysis.longest.line, 13);
  assert.equal(analysis.todos.length, 1);
  assert.equal(analysis.bindings, 2);
  assert.equal(analysis.types.get('Integer'), 1);
  assert.equal(analysis.grade.label, 'Clear');
  assert.ok(analysis.score >= 85);
  assert.equal(analysis.signals[0].title, 'Notes in code');
});

test('overview flags deep nesting', () => {
  const source = [
    'def deep',
    '  if a',
    '    if b',
    '      if c',
    '        if d',
    '          value = 1',
    '        end',
    '      end',
    '    end',
    '  end',
    'end'
  ].join('\n');
  const analysis = analyzeOverview(source, 'ruby');
  assert.equal(analysis.maxDepth, 5);
  assert.equal(analysis.maxDepthLine, 6);
  assert.equal(analysis.signals[0].title, 'Deep nesting');
  assert.equal(analysis.signals[0].tone, 'warn');
  assert.ok(analysis.score < 90);
});

test('C preprocessor, pointer and decrement lines are code', () => {
  const analysis = analyzeOverview('#include <stdio.h>\n*ptr = 1;\n--x;', 'c');
  assert.equal(analysis.codeLines, 3);
  assert.equal(analysis.commentLines, 0);
  assert.equal(analysis.longest.length, 18);
  assert.equal(analysis.score, 100);
});

test('keywords in comments and strings do not inflate counts', () => {
  const analysis = analyzeOverview('# def fake\n# if x\nputs "for while map"', 'ruby');
  assert.equal(analysis.codeLines, 1);
  assert.equal(analysis.commentLines, 2);
  assert.equal(analysis.functions, 0);
  assert.equal(analysis.branches, 0);
  assert.equal(analysis.loops, 0);
});

test('overview flags long lines, duplicates, missing comments and wide lines', () => {
  const long = analyzeOverview(`const value = "${'x'.repeat(120)}";`, 'javascript');
  assert.equal(long.signals[0].title, 'Long line');
  assert.ok(long.score < 100);

  const duplicate = analyzeOverview('value = 1\nvalue = 1', 'ruby');
  assert.equal(duplicate.duplicates.length, 1);
  assert.equal(duplicate.signals.some(signal => signal.title === 'Repeated lines'), true);

  const noComments = analyzeOverview(Array.from({ length: 13 }, (_, index) => `value${index} = ${index}`).join('\n'), 'ruby');
  assert.equal(noComments.signals.some(signal => signal.title === 'No comments'), true);

  const wide = analyzeOverview(Array.from({ length: 5 }, () => 'x'.repeat(90)).join('\n'), 'ruby');
  assert.equal(wide.signals.some(signal => signal.title === 'Wide lines'), true);
});

test('overview handles empty source and summary text', () => {
  const analysis = analyzeOverview('', 'python');
  assert.equal(analysis.lines, 1);
  assert.equal(analysis.codeLines, 0);
  assert.equal(analysis.blankLines, 1);
  assert.equal(analysis.score, 100);
  assert.equal(analysis.signals[0].tone, 'good');
  const summary = overviewSummary(analysis);
  assert.match(summary, /Code insights: 1 line/);
  assert.match(summary, /Health 100\/100 \(Clear\)/);
  assert.match(summary, /No obvious warnings/);
});
