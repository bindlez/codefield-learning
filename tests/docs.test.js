import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DOC_HOSTS,
  docsErrorPage,
  isAllowedDocsUrl,
  readDocsPage,
  sanitizeDocsHtml
} from '../server/docs.js';
import { readerStyles, themeForDocsUrl } from '../server/doc-themes.js';

const pageHtml = `<!doctype html><html><head><title>Array — JavaScript | MDN</title>
<script>alert('bad')</script><style>body{display:none}</style></head>
<body><nav>Site menu</nav><main>
<h1>Array</h1>
<p onclick="steal()">An array is an ordered list.</p>
<pre><code>const values = [1, 2, 3];</code></pre>
<a href="/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map">Map</a>
<a href="https://example.com/tracker">Outside</a>
<a href="javascript:alert(1)">Bad</a>
<img src="/images/array.png" onerror="alert(2)" alt="diagram">
</main><footer>Footer</footer></body></html>`;

function htmlResponse(html, url = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array') {
  return {
    ok: true,
    status: 200,
    url,
    headers: {
      get(name) {
        return name.toLowerCase() === 'content-type' ? 'text/html; charset=utf-8' : null;
      }
    },
    text: async () => html
  };
}

test('only official HTTPS documentation hosts are allowed', () => {
  assert.equal(isAllowedDocsUrl('https://developer.mozilla.org/en-US/docs/Web/JavaScript'), true);
  assert.equal(isAllowedDocsUrl('https://docs.python.org/3/library/stdtypes.html'), true);
  assert.equal(isAllowedDocsUrl('https://doc.rust-lang.org/std/'), true);
  assert.equal(isAllowedDocsUrl('http://developer.mozilla.org/en-US/docs/Web/JavaScript'), false);
  assert.equal(isAllowedDocsUrl('https://example.com/docs'), false);
  assert.equal(isAllowedDocsUrl('https://developer.mozilla.org.evil.com/'), false);
  assert.equal(isAllowedDocsUrl('https://user:pass@developer.mozilla.org/'), false);
  assert.equal(isAllowedDocsUrl('file:///etc/passwd'), false);
  assert.equal(isAllowedDocsUrl('not a url'), false);
  assert.equal(DOC_HOSTS.has('docs.python.org'), true);
});

test('sanitising removes active content and keeps the documentation', () => {
  const clean = sanitizeDocsHtml(pageHtml, 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array');
  assert.doesNotMatch(clean, /<script/i);
  assert.doesNotMatch(clean, /display:none/);
  assert.doesNotMatch(clean, /body\{display:none\}/);
  assert.doesNotMatch(clean, /onclick|onerror|alert\(1\)/i);
  assert.doesNotMatch(clean, /<nav|<footer/i);
  assert.match(clean, /<h1>Array<\/h1>/);
  assert.match(clean, /const values = \[1, 2, 3\];/);
  assert.match(clean, /Click any code block/);
  assert.match(clean, /\/api\/docs\?url=https%3A%2F%2Fdeveloper\.mozilla\.org%2Fen-US%2Fdocs%2FWeb%2FJavaScript%2FReference%2FGlobal_Objects%2FMap/);
  assert.match(clean, /href="https:\/\/example\.com\/tracker" target="_blank"/);
  assert.match(clean, /src="https:\/\/developer\.mozilla\.org\/images\/array\.png"/);
  assert.match(clean, /<a>Bad<\/a>/);
});

test('interpreted documentation gets its own official-docs theme', () => {
  const cases = [
    ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Introduction', 'mdn'],
    ['https://docs.python.org/3/tutorial/introduction.html', 'python'],
    ['https://docs.ruby-lang.org/en/master/String.html', 'ruby'],
    ['https://hexdocs.pm/elixir/Enum.html', 'elixir']
  ];
  for (const [url, theme] of cases) {
    assert.equal(themeForDocsUrl(url).id, theme, url);
    assert.match(readerStyles(theme), new RegExp(`theme-${theme}`), theme);
  }
  assert.equal(isAllowedDocsUrl('https://elixir.hexdocs.pm/Enum.html'), true);
});

test('Python and Crystal readers take the article, not the site chrome', () => {
  const words = 'documentation '.repeat(40);
  const python = sanitizeDocsHtml(`<html><head><title>Built-in Types — Python 3.15.2 documentation</title></head><body>
    <div class="related"><h3>Navigation</h3><p>Site menu</p></div>
    <div class="body" role="main"><h1>Built-in Types<a class="headerlink" href="#types">¶</a></h1><p>${words}</p></div>
  </body></html>`, 'https://docs.python.org/3/library/stdtypes.html');
  assert.match(python, /class="doc-page theme-python"/);
  assert.match(python, /<h1>Built-in Types<\/h1>/);
  assert.doesNotMatch(python, /Navigation|Site menu|<a[^>]*headerlink/);

  const crystal = sanitizeDocsHtml(`<html><head><title>Array - Crystal 1.22.3</title></head><body>
    <div class="sidebar"><h1>Project menu</h1><p>${words}</p></div>
    <div class="main-content"><h1>Array</h1><p>${words}</p></div>
  </body></html>`, 'https://crystal-lang.org/api/Array.html');
  assert.match(crystal, /<h1>Array<\/h1>/);
  assert.doesNotMatch(crystal, /Project menu/);
});

test('Ruby method headers survive article extraction', () => {
  const clean = sanitizeDocsHtml(`<html><body><main><h1>String</h1>
    <section class="method-section"><header><h3>Public methods</h3></header>
    <div class="method-detail"><p>${'text '.repeat(70)}</p></div></section>
  </main></body></html>`, 'https://docs.ruby-lang.org/en/master/String.html');
  assert.match(clean, /<header><h3>Public methods<\/h3><\/header>/);
});

test('reads an allowed page through a mock fetch and sanitises it', async () => {
  const page = await readDocsPage('https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array?probe=1', {
    fetchImpl: async () => htmlResponse(pageHtml)
  });
  assert.equal(page.title, 'Array — JavaScript | MDN');
  assert.equal(page.finalUrl.includes('developer.mozilla.org'), true);
  assert.match(page.html, /An array is an ordered list/);
  assert.doesNotMatch(page.html, /<script/i);
});

test('follows an allowlisted redirect but refuses one that leaves the official hosts', async () => {
  let calls = 0;
  const page = await readDocsPage('https://docs.python.org/3/tutorial/index.html?redirect=1', {
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) {
        return {
          ok: false,
          status: 302,
          headers: {get: name => name.toLowerCase() === 'location' ? 'https://docs.python.org/3/tutorial/introduction.html' : null}
        };
      }
      return htmlResponse('<html><head><title>Intro</title></head><body><main><h1>Introduction</h1><p>Python is a language.</p></main></body></html>', 'https://docs.python.org/3/tutorial/introduction.html');
    }
  });
  assert.equal(calls, 2);
  assert.match(page.html, /Python is a language/);

  await assert.rejects(
    () => readDocsPage('https://docs.python.org/3/tutorial/index.html?escape=1', {
      fetchImpl: async () => ({
        ok: false,
        status: 302,
        headers: {get: name => name.toLowerCase() === 'location' ? 'https://example.com/tracker' : null}
      })
    }),
    /outside the official sources/
  );
});

test('rejects a disallowed URL before any network request', async () => {
  let calls = 0;
  await assert.rejects(
    () => readDocsPage('https://example.com/docs', {fetchImpl: async () => { calls += 1; }}),
    /Only allowlisted/
  );
  assert.equal(calls, 0);
});

test('error pages stay readable and link to the original', () => {
  const html = docsErrorPage('https://docs.python.org/3/', 'The site returned HTTP 503.');
  assert.match(html, /could not be read/);
  assert.match(html, /HTTP 503/);
  assert.match(html, /href="https:\/\/docs\.python\.org\/3\/"/);
  assert.doesNotMatch(html, /<script/i);
  const unsafe = docsErrorPage('javascript:alert(1)');
  assert.doesNotMatch(unsafe, /javascript:/i);
  assert.match(unsafe, /Only official documentation links/);
});
