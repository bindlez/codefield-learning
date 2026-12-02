import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  contentPackStats,
  parseContentPackDraft,
  STARTER_CONTENT_PACK
} from '../app/content-pack-editor.js';

test('the starter content pack validates and reports preview counts', () => {
  const pack = parseContentPackDraft(JSON.stringify(STARTER_CONTENT_PACK));
  assert.equal(pack.format, 'codefield-content-pack');
  assert.equal(pack.version, 1);
  assert.deepEqual(contentPackStats(pack), { paths: 1, tutorials: 1, problems: 1, stages: 1, minutes: 3 });
  assert.equal(pack.tutorials[0].sections[0].html, '<p>A function receives an input, evaluates an expression, and returns a result.</p>');
});

test('the editor accepts raw authoring objects from the SDK guide', () => {
  const raw = {
    id: 'raw-pack',
    title: 'Raw pack',
    description: 'An authoring object without format or version.',
    problems: [{
      id: 'double-number',
      title: 'Double a number',
      statement: 'Return twice the input.',
      difficulty: 'Easy',
      functionName: 'double',
      params: [{ name: 'number', type: 'integer' }],
      returns: { type: 'integer' },
      tags: ['Numbers'],
      tests: [{ args: [2], expected: 4 }]
    }],
    tutorials: [{
      id: 'raw-lesson',
      title: 'Raw lesson',
      summary: 'A short lesson.',
      objectives: ['Print one value.'],
      sections: [
        'Use `puts` to print a value.',
        { type: 'quiz', question: 'What prints?', options: ['2', '3'], answer: 0, explain: 'The code prints 2.' }
      ],
      checkpoint: { prompt: 'Print 2.', starter: 'puts 0', expect: '2', hints: ['Use 2.'], solution: 'puts 2' },
      problem: 'double-number'
    }],
    paths: [{
      id: 'raw',
      title: 'Raw path',
      summary: 'A raw path.',
      stages: [{ title: 'Start', tutorials: ['raw-lesson'], problems: ['double-number'] }]
    }]
  };
  const pack = parseContentPackDraft(JSON.stringify(raw));
  assert.equal(pack.format, 'codefield-content-pack');
  assert.equal(pack.paths[0].id, 'raw');
  assert.equal(pack.tutorials[0].checkpoint.expect.value, '2');
});

test('the editor reports JSON, format, and cross-reference errors before previewing', () => {
  assert.throws(() => parseContentPackDraft('{not json'), /not valid JSON/);
  assert.throws(() => parseContentPackDraft('[]'), /must be a JSON object/);
  assert.throws(() => parseContentPackDraft(JSON.stringify({format: 'wrong', version: 1})), /content pack, version 1/);

  const missing = JSON.parse(JSON.stringify(STARTER_CONTENT_PACK));
  missing.paths[0].stages[0].tutorials = ['not-in-the-pack'];
  assert.throws(() => parseContentPackDraft(JSON.stringify(missing)), /references missing tutorial/);
});