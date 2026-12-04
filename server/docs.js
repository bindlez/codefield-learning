// Official documentation reader.
//
// Documentation sites cannot be framed by a third party. This module fetches
// one allowlisted official page, removes active content, rewrites links through
// the same reader endpoint, and returns a self-contained HTML document. The
// app can then show it beside its own editor without an iframe proxy service.

import {readerBaseStyles, readerChrome, readerStyles, themeForDocsUrl} from './doc-themes.js';

export const DOC_HOSTS = new Set([
  'developer.mozilla.org',
  'docs.python.org',
  'docs.ruby-lang.org',
  'go.dev',
  'pkg.go.dev',
  'doc.rust-lang.org',
  'en.cppreference.com',
  'learn.microsoft.com',
  'docs.oracle.com',
  'dev.java',
  'crystal-lang.org',
  'hexdocs.pm',
  'elixir.hexdocs.pm'
]);

const MAX_BYTES = 2.5 * 1024 * 1024;
const MAX_REDIRECTS = 4;
const FETCH_TIMEOUT_MS = 15000;

export function isAllowedDocsUrl(raw) {
  let url;
  try {
    url = new URL(String(raw || ''));
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  if (url.username || url.password || url.port) return false;
  if (!DOC_HOSTS.has(url.hostname)) return false;
  if (!url.pathname.startsWith('/')) return false;
  return true;
}

function decodeEntities(value) {
  return String(value ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function readAttr(attrs, name) {
  const pattern = new RegExp(name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i');
  const match = pattern.exec(attrs || '');
  if (!match) return '';
  return decodeEntities(match[1] ?? match[2] ?? match[3] ?? '');
}

function readerHref(absolute) {
  return '/api/docs?url=' + encodeURIComponent(absolute);
}

function rewriteAnchors(html, sourceUrl) {
  return html.replace(/<a\b([^>]*)>/gi, (tag, attrs) => {
    const href = readAttr(attrs, 'href');
    if (!href) return '<a>';
    if (href.startsWith('#')) return `<a href="${escapeAttr(href)}">`;
    if (/^(?:mailto|tel):/i.test(href)) return '<a>';
    let absolute;
    try { absolute = new URL(href, sourceUrl); } catch { return '<a>'; }
    if (!/^https?:$/.test(absolute.protocol)) return '<a>';
    if (!DOC_HOSTS.has(absolute.hostname)) {
      return `<a href="${escapeAttr(absolute.href)}" target="_blank" rel="noopener noreferrer">`;
    }
    return `<a href="${escapeAttr(readerHref(absolute.href))}" data-doc-link="${escapeAttr(absolute.href)}">`;
  });
}

function rewriteImages(html, sourceUrl) {
  return html.replace(/<img\b([^>]*)>/gi, (tag, attrs) => {
    const src = readAttr(attrs, 'src');
    if (!src) return '';
    let absolute;
    try { absolute = new URL(src, sourceUrl); } catch { return ''; }
    if (!/^https?:$/.test(absolute.protocol)) return '';
    const alt = readAttr(attrs, 'alt');
    return `<img src="${escapeAttr(absolute.href)}" alt="${escapeAttr(alt)}" loading="lazy" decoding="async">`;
  });
}

function classMatches(tag, name) {
  const match = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag || '');
  const value = match ? (match[1] ?? match[2] ?? match[3] ?? '') : '';
  return value.split(/\s+/).includes(name);
}

// Official pages wrap their useful article in different containers. This
// walks nested tags of the same type so the reader can take the article out
// without taking a site sidebar or a crumbs block with it.
function extractTag(source, tag, predicate = () => true) {
  const opening = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
  let start;
  while ((start = opening.exec(source))) {
    if (!predicate(start[0])) continue;
    const scan = new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi');
    scan.lastIndex = start.index;
    let depth = 0;
    let token;
    while ((token = scan.exec(source))) {
      if (token[0].startsWith('</')) depth -= 1;
      else if (!/\/>$/.test(token[0])) depth += 1;
      if (depth === 0) return source.slice(start.index + start[0].length, token.index);
    }
  }
  return '';
}

function articleContent(source, sourceUrl) {
  let host = '';
  try { host = new URL(sourceUrl).hostname; } catch {}
  let article = '';
  if (host === 'docs.python.org') {
    article = extractTag(source, 'div', tag => classMatches(tag, 'body') && /\brole\s*=\s*(?:"main"|'main')/i.test(tag));
  } else if (host === 'crystal-lang.org') {
    article = extractTag(source, 'div', tag => classMatches(tag, 'main-content'));
  }
  if (!article) article = extractTag(source, 'main');
  if (!article) article = extractTag(source, 'article');
  return article.trim().length > 300 ? article : '';
}

function removeTag(html, tag) {
  const paired = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi');
  const single = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
  return html.replace(paired, '').replace(single, '');
}

function stripAttributes(html) {
  return html.replace(/\s(?:on[a-z]+|formaction|srcdoc|srcset|style)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

function titleOf(html) {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match ? decodeEntities(match[1].replace(/\s+/g, ' ').trim()) : 'Official documentation';
}

/**
 * Turn one official page into a safe reader document. Anchors stay inside the
 * reader; scripts, forms, styles and event handlers are removed.
 */
export function sanitizeDocsHtml(html, sourceUrl) {
  let source = String(html ?? '');
  const title = titleOf(source);
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(source);
  source = bodyMatch ? bodyMatch[1] : source;
  source = source.replace(/<!--[\s\S]*?-->/g, '');
  source = removeTag(source, 'script');
  source = removeTag(source, 'style');
  source = removeTag(source, 'noscript');
  source = removeTag(source, 'template');
  source = removeTag(source, 'iframe');
  source = removeTag(source, 'object');
  source = removeTag(source, 'embed');
  source = removeTag(source, 'form');
  source = removeTag(source, 'nav');
  source = removeTag(source, 'footer');
  source = removeTag(source, 'aside');
  source = removeTag(source, 'svg');
  source = source.replace(/<link\b[^>]*>/gi, '').replace(/<meta\b[^>]*>/gi, '');
  source = stripAttributes(source);
  source = source.replace(/<a\b[^>]*class\s*=\s*(?:"[^"]*\b(?:headerlink|icon-action|copy-markdown)\b[^"]*"|'[^']*\b(?:headerlink|icon-action|copy-markdown)\b[^']*')[^>]*>[\s\S]*?<\/a>/gi, '');
  source = rewriteAnchors(source, sourceUrl);
  source = rewriteImages(source, sourceUrl);

  // Prefer the main content when the page exposes one, so the reader does not
  // open with a site-wide header or a breadcrumb list.
  const mainMatch = /<(main|article)\b[^>]*>([\s\S]*?)<\/\1>/i.exec(source);
  if (mainMatch && mainMatch[2].trim().length > 300) source = mainMatch[2];

  // Take the article out of the site chrome before adding the reader's own
  // official-docs header. Python and Crystal do not expose a <main> element,
  // so those two use their documented content wrappers.
  const article = articleContent(source, sourceUrl);
  if (article) source = article;

  // Sphinx's pilcrow and MDN's custom survey element are page chrome, not
  // article content. Removing them keeps the heading text clean in the
  // reader and in the Codefield toolbar.
  source = source
    .replace(/<a\b[^>]*class\s*=\s*(?:"[^"]*\bheaderlink\b[^"]*"|'[^']*\bheaderlink\b[^']*')[^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/<a\b(?![^>]*\bclass\s*=)[^>]*>\s*(?:¶|&#182;|&#xB6;)\s*<\/a>/gi, '')
    .replace(/<\/?mdn-survey\b[^>]*>/gi, '')
    .replace(/<input\b[^>]*>/gi, '');

  const theme = themeForDocsUrl(sourceUrl);
  const sourceLabel = (() => {
    try { return new URL(sourceUrl).hostname; } catch { return 'the official site'; }
  })();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeAttr(title)}</title>
<style>${readerStyles(theme.id)}</style>
</head>
<body class="doc-page theme-${theme.id}" data-theme="${theme.id}" data-source-url="${escapeAttr(sourceUrl)}">
${readerChrome(theme, {url: sourceUrl, title})}
<main class="doc-article">
${source}
</main>
<div class="doc-source-footer">Official documentation from ${escapeAttr(sourceLabel)}. Documentation belongs to its authors. Click any code block to open it in the editor. <a href="${escapeAttr(sourceUrl)}" target="_blank" rel="noopener noreferrer">Open the original ↗</a></div>
</body>
</html>`;
}

export function docsErrorPage(target, message = 'The page could not be read.') {
  const open = isAllowedDocsUrl(target)
    ? `<p><a href="${escapeAttr(target)}" target="_blank" rel="noopener noreferrer">Open the original documentation ↗</a></p>`
    : '<p>Only official documentation links from the reference list can be opened.</p>';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Documentation unavailable</title>
<style>${readerBaseStyles()}</style></head>
<body class="doc-page theme-generic"><main class="doc-article"><h1>That page could not be read.</h1><p>${escapeAttr(message)}</p>
<p>You can still open it on the official site, or use the worked examples in the editor beside this reader.</p>
${open}</main></body></html>`;
}

async function fetchWithAllowedRedirects(target, fetchImpl) {
  let current = target;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let response;
    try {
      response = await fetchImpl(current, {
        redirect: 'manual',
        signal: controller.signal,
        credentials: 'omit',
        headers: {
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent': 'CodefieldDocsReader/1.0 (local study workspace)'
        }
      });
    } finally {
      clearTimeout(timer);
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      if (!location) throw new Error('The documentation site redirected without a destination.');
      const next = new URL(location, current).href;
      if (!isAllowedDocsUrl(next)) throw new Error('The documentation site redirected outside the official sources.');
      current = next;
      continue;
    }
    return {response, finalUrl: current};
  }
  throw new Error('Too many documentation redirects.');
}

const cache = new Map();
const CACHE_MS = 10 * 60 * 1000;

export async function readDocsPage(target, {fetchImpl = fetch} = {}) {
  if (!isAllowedDocsUrl(target)) throw new Error('Only allowlisted official documentation pages can be read here.');
  const cached = cache.get(target);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.page;
  const {response, finalUrl} = await fetchWithAllowedRedirects(target, fetchImpl);
  if (!response.ok) throw new Error(`The documentation site returned HTTP ${response.status}.`);
  const type = String(response.headers.get('content-type') || '');
  if (!type.includes('text/html')) throw new Error('That link is not an HTML documentation page.');
  const html = await response.text();
  if (new TextEncoder().encode(html).length > MAX_BYTES) throw new Error('That documentation page is too large to read here.');
  const page = {html: sanitizeDocsHtml(html, finalUrl), finalUrl, title: titleOf(html)};
  if (cache.size >= 24) cache.delete(cache.keys().next().value);
  cache.set(target, {at: Date.now(), page});
  return page;
}
