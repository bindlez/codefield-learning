import test from 'node:test';
import assert from 'node:assert/strict';
import { highlightCode } from '../app/code-tokens.js';

test('keywords, strings and numbers use the shared token names', () => {
  const html = highlightCode('const total = 42; return "hi";', 'js');
  assert.match(html, /code-token-keyword">const</);
  assert.match(html, /code-token-number">42</);
  assert.match(html, /code-token-string">"hi"</);
  assert.match(html, /code-token-keyword">return</);
});

test('a dotted call is a method and a dotted name is a property', () => {
  const html = highlightCode('items.first()\nuser.name', 'js');
  assert.match(html, /code-token-method-generic">first</);
  assert.match(html, /code-token-property">name</);
});

test('capitalised names are types and SCREAMING names are constants', () => {
  const html = highlightCode('const list = Array.new\nMAX_SIZE = 3', 'rb');
  assert.match(html, /code-token-type">Array</);
  assert.match(html, /code-token-constant">MAX_SIZE</);
});

test('comments are recognised in shell and C style', () => {
  assert.match(highlightCode('echo hi # note', 'sh'), /code-token-comment"># note</);
  assert.match(highlightCode('x = 1 // note', 'js'), /code-token-comment">\/\/ note</);
  assert.match(highlightCode('x = 1 /* note */', 'js'), /code-token-comment">\/\* note \*\//);
});

test('plain-text blocks are escaped, never coloured', () => {
  const html = highlightCode('if (a < b) return', 'text');
  assert.equal(html, 'if (a &lt; b) return');
  assert.doesNotMatch(html, /code-token/);
});

test('markup is escaped inside spans', () => {
  assert.equal(highlightCode('const x = "<b>";', 'js'), '<span class="code-token-keyword">const</span> <span class="code-token-identifier">x</span> <span class="code-token-operator">=</span> <span class="code-token-string">"&lt;b&gt;"</span><span class="code-token-punctuation">;</span>');
});
