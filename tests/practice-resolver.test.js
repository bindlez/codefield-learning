import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practiceData } from '../app/practice-data.js';

test('bundled content problems resolve without the catalog or a stored problem', async () => {
  const rust = await practiceData('problem', { slug: 'rsm-greet' });
  assert.equal(rust.id, 'rsm-greet');
  assert.equal(rust.slug, 'rsm-greet');
  assert.equal(rust.language, 'rust');
  assert.match(rust.snippets.rust, /impl Solution/);

  const ruby = await practiceData('problem', { slug: 'ruby-word-report' });
  assert.equal(ruby.id, 'ruby-word-report');
  assert.equal(ruby.language, 'ruby');
});

test('catalog problems still resolve when the live API is unavailable', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async input => {
    const url = String(input);
    if (url.includes('/api/leetcode/')) {
      return new Response('{}', { status: 404, headers: { 'content-type': 'application/json' } });
    }
    if (url.endsWith('/app/catalog.json')) {
      return new Response(JSON.stringify({
        questions: [{ slug: 'two-sum', id: 1, title: 'Two Sum', difficulty: 'Easy' }]
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return realFetch(input);
  };
  try {
    const detail = await practiceData('problem', { slug: 'two-sum' });
    assert.equal(detail.slug, 'two-sum');
    assert.equal(detail.title, 'Two Sum');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('a locally authored problem still resolves after a bundled miss', async () => {
  const authored = {
    id: 'local-demo',
    title: 'Local demo',
    statement: 'Return one.',
    difficulty: 'Easy',
    functionName: 'one',
    params: [],
    returns: { type: 'integer' },
    tags: ['Local'],
    tests: [{ args: [], expected: 1 }],
    snippets: { rust: 'impl Solution { pub fn one() -> i32 { 1 } }' },
    solutions: { rust: 'impl Solution { pub fn one() -> i32 { 1 } }' }
  };
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => key === 'codefield.authored.problems.v1' ? JSON.stringify([authored]) : null }
  });
  try {
    const detail = await practiceData('problem', { slug: 'local-demo' });
    assert.equal(detail.id, 'local-demo');
    assert.equal(detail.source, 'authored');
    assert.equal(detail.snippets.rust, authored.snippets.rust);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});
