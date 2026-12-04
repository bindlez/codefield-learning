import test from 'node:test';
import assert from 'node:assert/strict';

import {REFERENCE_LANGUAGES, REFERENCE_ORDER, referenceFor} from '../app/reference-docs.js';
import {isAllowedDocsUrl} from '../server/docs.js';

test('every reference language has an official entry, pages and a runnable shelf', () => {
  assert.deepEqual(Object.keys(REFERENCE_LANGUAGES).sort(), [...REFERENCE_ORDER].sort());
  for (const id of REFERENCE_ORDER) {
    const reference = referenceFor(id);
    assert.ok(reference.name, id);
    assert.equal(isAllowedDocsUrl(reference.official), true, `${id} official`);
    assert.ok(reference.groups.length >= 1, id);
    assert.ok(reference.groups.flatMap(group => group.pages).length >= 3, id);
    assert.ok(reference.examples.length >= 1, id);
    for (const group of reference.groups) {
      assert.ok(group.title, id);
      for (const page of group.pages) {
        assert.ok(page.title, `${id} page title`);
        assert.equal(isAllowedDocsUrl(page.url), true, `${id} ${page.url}`);
      }
    }
    for (const example of reference.examples) {
      assert.ok(example.title, id);
      assert.ok(example.code.trim().length > 20, `${id} example`);
      assert.ok(example.caption.length > 10, `${id} caption`);
    }
  }
});

test('unknown languages fall back to JavaScript instead of failing the editor', () => {
  assert.equal(referenceFor('brainfuck').name, 'JavaScript');
});
