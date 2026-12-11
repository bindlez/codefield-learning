import test from 'node:test';
import assert from 'node:assert/strict';
import {generateAlgorithm, parseAlgorithm} from '../app/pseudocode.js';
import {convertCodeToBase, translatableLanguages} from '../app/code-to-base.js';

test('a generated Print reads back in every supported language', () => {
  const plan = 'FUNCTION show(nums)\n  PRINT nums\n  RETURN nums\nEND FUNCTION';
  const ast = parseAlgorithm(plan);
  assert.deepEqual(ast.errors, []);
  for (const language of translatableLanguages) {
    const code = generateAlgorithm(ast, language).lines.join('\n');
    const back = convertCodeToBase(code, language);
    assert.deepEqual(back.errors, [], language);
    assert.match(back.source, /PRINT nums/, language);
  }
});
