import {
  CONTENT_PACK_FORMAT,
  defineContentPack,
  readContentPack
} from './content-sdk.js';

/** Parse a normalized pack or the plain authoring object used in the SDK docs. */
export function parseContentPackDraft(source) {
  let value;
  try {
    value = JSON.parse(String(source ?? ''));
  } catch (error) {
    throw new TypeError('Content pack is not valid JSON: ' + error.message);
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Content pack must be a JSON object.');
  }
  // A serialized pack carries its own format/version. Raw authoring objects
  // from the SDK guide do not, so normalize those through the same validator.
  if (value.format !== undefined || value.version !== undefined) return readContentPack(value);
  return defineContentPack(value);
}

export function contentPackStats(pack) {
  return {
    paths: pack.paths.length,
    tutorials: pack.tutorials.length,
    problems: pack.problems.length,
    stages: pack.paths.reduce((total, path) => total + path.stages.length, 0),
    minutes: pack.tutorials.reduce((total, tutorial) => total + Number(tutorial.minutes || 0), 0)
  };
}

/** A small valid pack for the editor's “Load starter” action. */
export const STARTER_CONTENT_PACK = {
  format: CONTENT_PACK_FORMAT,
  version: 1,
  id: 'mini-path',
  title: 'Mini path',
  description: 'One short lesson and one runnable problem.',
  problems: [{
    id: 'double-number',
    title: 'Double a number',
    statement: 'Return twice the input number.',
    difficulty: 'Easy',
    functionName: 'double',
    params: [{ name: 'number', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Numbers'],
    tests: [
      { args: [2], expected: 4 },
      { args: [-3], expected: -6 }
    ]
  }],
  tutorials: [{
    id: 'mini-double',
    title: 'Double a number',
    summary: 'Read an expression, change one value, and check the result.',
    language: 'ruby',
    level: 'beginner',
    minutes: 3,
    objectives: ['Follow a value through one expression.'],
    sections: [
      'A function receives an input, evaluates an expression, and returns a result.',
      { type: 'code', code: 'puts 21 * 2', caption: 'Ruby evaluates the multiplication first.' },
      { type: 'quiz', question: 'What does 21 * 2 print?', options: ['21', '42', '23'], answer: 1, explain: 'The multiplication happens before puts displays the value.' }
    ],
    checkpoint: {
      prompt: 'Print 42.',
      starter: 'puts 0',
      expect: { kind: 'output', value: '42' },
      hints: ['Replace 0 with 42.'],
      solution: 'puts 42'
    },
    problem: 'double-number'
  }],
  paths: [{
    id: 'mini',
    title: 'Mini path',
    summary: 'A tiny path for checking the editor.',
    language: 'ruby',
    level: 'beginner',
    stages: [{
      title: 'Start here',
      tutorials: ['mini-double'],
      problems: ['double-number']
    }]
  }]
};