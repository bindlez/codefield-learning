// Official documentation themes for the in-app reader.
//
// The reader fetches a sanitised page from an allowlisted site. These themes
// give the fetched page the typography, colour and content treatment of that
// language's own documentation without loading third-party CSS or scripts.

const THEMES = {
  mdn: {
    id: 'mdn',
    brand: 'MDN',
    suffix: 'Web Docs',
    site: 'MDN Web Docs',
    section: 'JavaScript reference',
    home: 'https://developer.mozilla.org/',
    label: 'MDN Web Docs'
  },
  python: {
    id: 'python',
    brand: 'Python',
    suffix: 'documentation',
    site: 'Python documentation',
    section: 'Python documentation',
    home: 'https://docs.python.org/3/',
    label: 'Python documentation'
  },
  ruby: {
    id: 'ruby',
    brand: 'Ruby',
    suffix: 'Documentation',
    site: 'Ruby Documentation',
    section: 'Core classes',
    home: 'https://docs.ruby-lang.org/en/master/',
    label: 'Ruby Documentation'
  },
  elixir: {
    id: 'elixir',
    brand: 'Elixir',
    suffix: 'HexDocs',
    site: 'HexDocs',
    section: 'Standard library',
    home: 'https://hexdocs.pm/elixir/',
    label: 'Elixir on HexDocs'
  },
  generic: {
    id: 'generic',
    brand: 'Official',
    suffix: 'documentation',
    site: 'Official documentation',
    section: 'Documentation',
    home: '',
    label: 'Official documentation'
  }
};

const HOST_THEMES = new Map([
  ['developer.mozilla.org', 'mdn'],
  ['docs.python.org', 'python'],
  ['docs.ruby-lang.org', 'ruby'],
  ['hexdocs.pm', 'elixir'],
  ['elixir.hexdocs.pm', 'elixir']
]);

export function themeForDocsUrl(raw) {
  try {
    return THEMES[HOST_THEMES.get(new URL(String(raw || '')).hostname)] || THEMES.generic;
  } catch {
    return THEMES.generic;
  }
}

function escape(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cleanTitle(value, theme) {
  let text = String(value || 'Documentation')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => {
      try { return String.fromCodePoint(parseInt(code, 16)); } catch { return ''; }
    })
    .replace(/&#(\d+);/g, (_, code) => {
      try { return String.fromCodePoint(Number(code)); } catch { return ''; }
    })
    .replace(/\s+/g, ' ')
    .replace(/¶/g, '')
    .trim();
  if (theme.id === 'mdn') text = text.replace(/\s*[-—|]\s*(?:JavaScript|MDN).*$/i, '');
  if (theme.id === 'python') text = text.replace(/\s*—\s*Python [\d.]+ documentation.*$/i, '');
  if (theme.id === 'ruby') text = text.replace(/\s*[-—|]\s*(?:RDoc|Ruby|Documentation).*$/i, '');
  if (theme.id === 'elixir') text = text.replace(/\s*[—–-]\s*Elixir.*$/i, '');
  if (theme.id === 'crystal') text = text.replace(/\s*[—–-]\s*Crystal.*$/i, '');
  return text.slice(0, 160) || 'Documentation';
}

function versionFor(theme, title, raw) {
  let path = '';
  try { path = new URL(raw).pathname; } catch {}
  if (theme.id === 'python') {
    const match = /Python ([\d.]+) documentation/i.exec(title || '');
    return match ? match[1] : '';
  }
  if (theme.id === 'elixir') {
    const match = /v?([\d.]+)/i.exec(String(title || '').replace(/^.*Elixir\s*/i, ''));
    return match ? `v${match[1]}` : '';
  }
  if (theme.id === 'crystal') {
    const match = /(?:Crystal\s*)?([\d]+(?:\.[\d]+){1,3})/i.exec(path);
    return match ? match[1] : '';
  }
  if (theme.id === 'ruby') {
    const release = /Documentation for Ruby ([\d.]+)/i.exec(title || '');
    if (release) return release[1];
    const match = /\/en\/([^/]+)\//.exec(path);
    return match && match[1] !== 'master' ? match[1] : 'master';
  }
  return '';
}

function sectionFor(theme, raw) {
  let path = '';
  try { path = new URL(raw).pathname; } catch {}
  if (theme.id === 'python') {
    if (path.includes('/tutorial/')) return 'The Python Tutorial';
    if (path.includes('/library/')) return 'Library reference';
    if (path.includes('/reference/')) return 'Language reference';
    if (path.includes('/howto/')) return 'Python HOWTOs';
  }
  if (theme.id === 'mdn') {
    if (path.includes('/Web/JavaScript/Reference/')) return 'JavaScript reference';
    if (path.includes('/Web/JavaScript/Guide/')) return 'JavaScript guide';
  }
  if (theme.id === 'elixir') {
    const page = path.split('/').pop() || '';
    if (/^[A-Z]/.test(page)) return 'Standard library';
    return 'Getting started';
  }
  return theme.section;
}

/**
 * The small branded strip above the fetched article. It is deliberately made
 * from text, not copied logos, so the reader stays dependency-free and the
 * official page remains the source of every word below it.
 */
export function readerChrome(theme, {url = '', title = ''} = {}) {
  const safeUrl = /^https:\/\//.test(url) ? url : theme.home;
  const pageTitle = cleanTitle(title, theme);
  const version = versionFor(theme, title, url);
  const section = sectionFor(theme, url);
  const source = (() => {
    try { return new URL(safeUrl).hostname; } catch { return theme.site; }
  })();
  const suffix = theme.suffix ? `<span class="doc-suffix">${escape(theme.suffix)}</span>` : '';
  const versionLabel = version ? `<span class="doc-version">${escape(version)}</span>` : '';
  const open = safeUrl
    ? `<a class="doc-open" href="${escape(safeUrl)}" target="_blank" rel="noopener noreferrer">${escape(source)} <span aria-hidden="true">↗</span></a>`
    : '';
  return `<header class="doc-sitebar">
  <div class="doc-brand"><span class="doc-wordmark">${escape(theme.brand)}</span>${suffix}${versionLabel}</div>
  <div class="doc-site-meta"><span class="doc-official">Official</span>${open}</div>
</header>
<div class="doc-subbar">
  <div class="doc-breadcrumb"><span>${escape(section)}</span><span class="doc-crumb-sep" aria-hidden="true">›</span><span class="doc-page-crumb">${escape(pageTitle)}</span></div>
  <span class="doc-hint">Click any code block to open it in the editor</span>
</div>`;
}

const BASE_CSS = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
html { background: var(--doc-page-bg, #fff); scroll-behavior: smooth; }
body { margin: 0; background: var(--doc-page-bg, #fff); color: var(--doc-text, #222); font: 16px/1.65 var(--doc-font, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif); -webkit-font-smoothing: antialiased; }
a { color: var(--doc-link, #0969da); text-decoration: none; }
a:hover { color: var(--doc-link-hover, var(--doc-link, #0969da)); text-decoration: underline; text-underline-offset: 2px; }
.doc-sitebar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 18px; min-height: 56px; padding: 0 clamp(18px, 4vw, 42px); background: var(--doc-header-bg, #222); color: var(--doc-header-text, #fff); }
.doc-brand { display: flex; align-items: baseline; gap: 9px; min-width: 0; }
.doc-wordmark { font-size: 19px; font-weight: 800; letter-spacing: -.025em; white-space: nowrap; }
.doc-suffix { font-size: 12px; font-weight: 500; opacity: .78; white-space: nowrap; }
.doc-version { margin-left: 4px; padding-left: 10px; border-left: 1px solid color-mix(in srgb, var(--doc-header-text, #fff) 30%, transparent); font-size: 11px; font-weight: 600; opacity: .72; white-space: nowrap; }
.doc-site-meta { display: flex; align-items: center; gap: 12px; min-width: 0; }
.doc-official { border: 1px solid color-mix(in srgb, var(--doc-header-text, #fff) 32%, transparent); border-radius: 999px; padding: 3px 7px; font-size: 9px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; opacity: .78; white-space: nowrap; }
.doc-open { color: inherit; font-size: 11px; opacity: .75; white-space: nowrap; }
.doc-open:hover { color: inherit; opacity: 1; text-decoration: none; }
.doc-subbar { position: sticky; top: 56px; z-index: 9; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 9px clamp(18px, 4vw, 42px); border-bottom: 1px solid var(--doc-border, #ddd); background: var(--doc-subbar-bg, #fff); color: var(--doc-subbar-text, #666); font-size: 11px; }
.doc-breadcrumb { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.doc-crumb-sep { color: var(--doc-muted, #888); }
.doc-page-crumb { color: var(--doc-heading, #222); font-weight: 600; }
.doc-hint { color: var(--doc-muted, #777); white-space: nowrap; }
.doc-article { width: 100%; max-width: var(--doc-measure, 860px); margin: 0 auto; padding: 34px clamp(20px, 5vw, 54px) 66px; }
.doc-article > :first-child { margin-top: 0; }
.doc-article h1, .doc-article h2, .doc-article h3, .doc-article h4, .doc-article h5 { color: var(--doc-heading, #111); font-family: var(--doc-heading-font, var(--doc-font, inherit)); line-height: 1.22; letter-spacing: -.015em; }
.doc-article h1 { margin: 0 0 .62em; font-size: clamp(1.9rem, 3.4vw, 2.7rem); }
.doc-article h2 { margin: 1.8em 0 .6em; padding-bottom: .22em; border-bottom: 1px solid var(--doc-border, #ddd); font-size: clamp(1.3rem, 2.3vw, 1.7rem); }
.doc-article h3 { margin: 1.55em 0 .45em; font-size: 1.2rem; }
.doc-article h4 { margin: 1.35em 0 .4em; font-size: 1rem; }
.doc-article p, .doc-article li, .doc-article dd { max-width: 78ch; }
.doc-article p { margin: .8em 0; }
.doc-article ul, .doc-article ol { margin: .8em 0; padding-left: 1.55em; }
.doc-article li { margin: .3em 0; }
.doc-article strong { font-weight: 700; }
.doc-article code, .doc-article kbd, .doc-article pre { font-family: var(--doc-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); }
.doc-article code { padding: .08em .32em; border: 1px solid var(--doc-inline-border, #ddd); border-radius: 3px; background: var(--doc-inline-bg, #f4f4f4); color: var(--doc-code-text, #24292f); font-size: .88em; }
.doc-article pre { position: relative; margin: 1.15em 0; padding: 15px 17px; overflow: auto; border: 1px solid var(--doc-code-border, #ddd); border-radius: var(--doc-radius, 4px); background: var(--doc-code-bg, #f6f6f9); color: var(--doc-code-text, #24292f); font-size: 12.5px; line-height: 1.58; cursor: pointer; }
.doc-article pre:hover { border-color: var(--doc-accent, #0969da); }
.doc-article pre::after { content: "Open in editor"; position: absolute; top: 6px; right: 8px; padding: 3px 7px; border-radius: 3px; background: var(--doc-accent, #0969da); color: #fff; font: 9px/1.45 var(--doc-font, sans-serif); font-weight: 700; letter-spacing: .02em; opacity: 0; transition: opacity .15s ease; pointer-events: none; }
.doc-article pre:hover::after { opacity: 1; }
.doc-article pre code { padding: 0; border: 0; background: none; color: inherit; font-size: inherit; }
.doc-article pre .k, .doc-article pre .kd, .doc-article pre .kn, .doc-article pre .kp, .doc-article pre .kr, .doc-article pre .kt, .doc-article pre .ow { color: var(--doc-code-keyword, inherit); font-weight: 600; }
.doc-article pre .s, .doc-article pre .s1, .doc-article pre .s2, .doc-article pre .sb, .doc-article pre .sc, .doc-article pre .sd, .doc-article pre .se, .doc-article pre .sh, .doc-article pre .si, .doc-article pre .sx, .doc-article pre .sr, .doc-article pre .ss { color: var(--doc-code-string, inherit); }
.doc-article pre .m, .doc-article pre .mi, .doc-article pre .mf, .doc-article pre .mh, .doc-article pre .mo, .doc-article pre .il, .doc-article pre .no { color: var(--doc-code-number, inherit); }
.doc-article pre .c, .doc-article pre .c1, .doc-article pre .cm, .doc-article pre .cs, .doc-article pre .ch, .doc-article pre .cp, .doc-article pre .cpf { color: var(--doc-code-comment, inherit); font-style: italic; }
.doc-article pre .nf, .doc-article pre .fm { color: var(--doc-code-function, inherit); }
.doc-article pre .nc, .doc-article pre .nn, .doc-article pre .ne { color: var(--doc-code-class, inherit); }
.doc-article pre .nb, .doc-article pre .bp { color: var(--doc-code-builtin, inherit); }
.doc-article pre .o { color: var(--doc-code-operator, inherit); }
.doc-article pre .gp, .doc-article pre .go { color: var(--doc-muted, #777); }
.doc-article blockquote { margin: 1.2em 0; padding: .65em 1em; border-left: 4px solid var(--doc-accent, #0969da); background: var(--doc-accent-soft, #f1f7ff); color: var(--doc-text, #222); }
.doc-article table { width: 100%; margin: 1.3em 0; border-collapse: collapse; font-size: 13px; }
.doc-article th, .doc-article td { padding: 7px 9px; border: 1px solid var(--doc-border, #ddd); text-align: left; vertical-align: top; }
.doc-article th { background: var(--doc-table-head, #f4f4f4); font-weight: 700; }
.doc-article hr { height: 0; margin: 2em 0; border: 0; border-top: 1px solid var(--doc-border, #ddd); }
.doc-article img { max-width: 100%; height: auto; border: 1px solid var(--doc-border, #ddd); border-radius: var(--doc-radius, 4px); }
.doc-article .headerlink, .doc-article .method-source-toggle, .doc-article .method-source-code, .doc-article .method-controls, .doc-article .icon-action, .doc-article .copy-markdown, .doc-article .article-footer, .doc-article .mobile-nav, .doc-article .related, .doc-article .sidebar, .doc-article .types-list, .doc-article .theme-selector-label, .doc-article .inline-search, .doc-article .top-search, .doc-article .search-settings, .doc-article .autocomplete, .doc-article .engine-selector, .doc-article .prev-next { display: none !important; }
.doc-article .admonition, .doc-article .notecard, .doc-article .versionadded { margin: 1.2em 0; padding: 11px 14px; border-left: 4px solid var(--doc-accent, #0969da); background: var(--doc-accent-soft, #f1f7ff); border-radius: 2px; }
.doc-article .admonition-title, .doc-article .notecard > p:first-child { margin-top: 0; font-weight: 700; }
.doc-source-footer { max-width: var(--doc-measure, 860px); margin: 0 auto; padding: 22px clamp(20px, 5vw, 54px) 44px; border-top: 1px solid var(--doc-border, #ddd); color: var(--doc-muted, #777); font-size: 11px; line-height: 1.55; }
.doc-source-footer a { color: var(--doc-link, #0969da); }
.doc-kicker { margin: 0 0 10px; color: var(--doc-accent, #0969da); font-size: 10px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
.doc-page.theme-generic { color-scheme: dark; }
@media (max-width: 640px) {
  .doc-sitebar { min-height: 52px; padding: 0 16px; }
  .doc-subbar { top: 52px; padding: 8px 16px; }
  .doc-hint { display: none; }
  .doc-official { display: none; }
  .doc-version { display: none; }
  .doc-article { padding: 24px 17px 52px; }
  .doc-source-footer { padding: 18px 17px 38px; }
  .doc-article h1 { font-size: 1.9rem; }
  .doc-article pre { font-size: 11.5px; }
}
`;

const THEME_CSS = {
  mdn: `
.doc-page.theme-mdn { --doc-page-bg:#fff; --doc-text:#1b1b1b; --doc-muted:#696969; --doc-heading:#1b1b1b; --doc-link:#0069c2; --doc-link-hover:#004f92; --doc-header-bg:#000; --doc-header-text:#fff; --doc-subbar-bg:#fff; --doc-subbar-text:#5d5d5d; --doc-border:#d7d7db; --doc-code-bg:#f6f6f9; --doc-code-text:#1b1b1b; --doc-code-border:#d7d7db; --doc-inline-bg:#f2f2f5; --doc-inline-border:#d7d7db; --doc-accent:#0069c2; --doc-accent-soft:#e7f1fb; --doc-table-head:#f6f6f9; --doc-radius:4px; --doc-measure:860px; --doc-font:"Inter", "Segoe UI", system-ui, sans-serif; --doc-heading-font:"Inter", "Segoe UI", system-ui, sans-serif; --doc-mono:"SFMono-Regular", Consolas, "Liberation Mono", monospace; --doc-code-keyword:#d73a49; --doc-code-string:#032f62; --doc-code-number:#005cc5; --doc-code-comment:#6a737d; --doc-code-function:#6f42c1; --doc-code-class:#6f42c1; --doc-code-operator:#d73a49; --doc-code-builtin:#005cc5; }
.doc-page.theme-mdn .doc-wordmark { font-size: 20px; letter-spacing: -.04em; }
.doc-page.theme-mdn .doc-article h1 { font-size: clamp(2.15rem, 4vw, 3rem); letter-spacing: -.035em; }
.doc-page.theme-mdn .doc-article h2 { border-bottom: 0; font-size: 1.65rem; letter-spacing: -.02em; }
.doc-page.theme-mdn .doc-article h3 { font-size: 1.25rem; }
.doc-page.theme-mdn .code-example { margin: 1.4em 0; overflow: hidden; border: 1px solid #d7d7db; border-radius: 4px; background: #f6f6f9; }
.doc-page.theme-mdn .example-header { display: flex; align-items: center; min-height: 32px; padding: 6px 12px; border-bottom: 1px solid #d7d7db; background: #eaeaf0; color: #4b4b4b; }
.doc-page.theme-mdn .language-name { font: 600 10px/1.4 var(--doc-mono); letter-spacing: .04em; text-transform: uppercase; }
.doc-page.theme-mdn .code-example pre { margin: 0; border: 0; border-radius: 0; background: #f6f6f9; }
.doc-page.theme-mdn .code-example pre::after { top: 6px; }
.doc-page.theme-mdn .notecard { border-left-color: #0069c2; background: #e7f1fb; border-radius: 4px; }
.doc-page.theme-mdn .notecard.warning { border-left-color: #b45b00; background: #fff4e5; }
.doc-page.theme-mdn .baseline-indicator { margin: 1.25em 0; padding: 0; border: 1px solid #b7d7c0; border-radius: 4px; background: #f2fbf4; }
.doc-page.theme-mdn .baseline-indicator summary { display: flex; align-items: center; gap: 8px; padding: 9px 12px; color: #176b35; font-size: 11px; cursor: pointer; }
.doc-page.theme-mdn .baseline-indicator .pill { padding: 2px 6px; border-radius: 999px; background: #d5f2dc; font-weight: 700; }
.doc-page.theme-mdn .baseline-indicator .extra { padding: 0 12px 11px; color: #35513b; font-size: 11px; }
.doc-page.theme-mdn .baseline-indicator .indicator { width: 8px; height: 8px; border-radius: 50%; background: #2f9e44; }
.doc-page.theme-mdn .table-container { overflow-x: auto; }
.doc-page.theme-mdn .content-section { margin: 0; }
.doc-page.theme-mdn .heading { scroll-margin-top: 110px; }
.command-code { color: var(--doc-link); }
`,
  python: `
.doc-page.theme-python { --doc-page-bg:#fff; --doc-text:#222; --doc-muted:#6b7785; --doc-heading:#1f4e79; --doc-link:#2b5b84; --doc-link-hover:#173f61; --doc-header-bg:#2b5b84; --doc-header-text:#fff; --doc-subbar-bg:#f5f7f9; --doc-subbar-text:#5a6875; --doc-border:#d7dee6; --doc-code-bg:#f4f7f9; --doc-code-text:#20262d; --doc-code-border:#d5dfe7; --doc-inline-bg:#eef2f5; --doc-inline-border:#d5dfe7; --doc-accent:#306998; --doc-accent-soft:#eef5fa; --doc-table-head:#f4f7f9; --doc-radius:3px; --doc-measure:850px; --doc-font:"Segoe UI", "Helvetica Neue", Arial, sans-serif; --doc-heading-font:"Segoe UI", "Helvetica Neue", Arial, sans-serif; --doc-mono:"SFMono-Regular", Consolas, "Liberation Mono", monospace; --doc-code-keyword:#008000; --doc-code-string:#ba2121; --doc-code-number:#666; --doc-code-comment:#3d7b7b; --doc-code-function:#0000ff; --doc-code-class:#0000ff; --doc-code-operator:#666; --doc-code-builtin:#008000; }
.doc-page.theme-python .doc-wordmark { position: relative; font-weight: 800; letter-spacing: -.04em; }
.doc-page.theme-python .doc-wordmark::after { content: ""; position: absolute; right: -7px; bottom: 2px; width: 3px; height: 18px; border-radius: 1px; background: #ffd43b; }
.doc-page.theme-python .doc-article h1 { color: #1f4e79; font-weight: 600; letter-spacing: -.02em; }
.doc-page.theme-python .doc-article h2 { color: #1f4e79; border-bottom-color: #d7dee6; }
.doc-page.theme-python .doc-article .section-number { color: #8b99a8; }
.doc-page.theme-python .doc-article dl.py { margin: 1.2em 0; }
.doc-page.theme-python .doc-article dl.py > dt { margin: 1.2em 0 .4em; padding: 7px 10px; border-left: 3px solid #306998; background: #f4f7f9; color: #20262d; font: 600 13px/1.55 var(--doc-mono); }
.doc-page.theme-python .doc-article dl.py > dt .sig-prename { color: #6b7785; font-weight: 500; }
.doc-page.theme-python .doc-article dl.py > dd { margin: 0 0 1.4em; }
.doc-page.theme-python .doc-article .highlight { margin: 1.2em 0; overflow: hidden; border: 1px solid #d5dfe7; border-radius: 3px; background: #f7f9fb; }
.doc-page.theme-python .doc-article .highlight pre { margin: 0; border: 0; border-radius: 0; background: transparent; }
.doc-page.theme-python .doc-article .versionadded, .doc-page.theme-python .doc-article .versionchanged { padding: 8px 12px; border-left: 3px solid #7aa7c7; background: #f1f7fb; color: #35566f; font-size: 12px; }
.doc-page.theme-python .doc-article .admonition { border-left-color: #306998; background: #eef5fa; }
.doc-page.theme-python .doc-article .admonition.warning { border-left-color: #b26a00; background: #fff7e8; }
.doc-page.theme-python .doc-article table.docutils { font-size: 12.5px; }
.doc-page.theme-python .doc-article code { border-color: #d5dfe7; background: #f4f7f9; }
.doc-page.theme-python .doc-article pre .gp { color: #6b7785; }
.doc-page.theme-python .doc-article pre .go { color: #ba2121; }
`,
  ruby: `
.doc-page.theme-ruby { --doc-page-bg:#fff; --doc-text:#2b2b2b; --doc-muted:#7b6f6a; --doc-heading:#2b2b2b; --doc-link:#a40000; --doc-link-hover:#700000; --doc-header-bg:#a40000; --doc-header-text:#fff; --doc-subbar-bg:#fbf6f2; --doc-subbar-text:#786861; --doc-border:#e3d9d2; --doc-code-bg:#faf8f6; --doc-code-text:#2b2b2b; --doc-code-border:#e3d9d2; --doc-inline-bg:#f6efea; --doc-inline-border:#e3d9d2; --doc-accent:#a40000; --doc-accent-soft:#fbefeb; --doc-table-head:#fbf6f2; --doc-radius:3px; --doc-measure:860px; --doc-font:"Helvetica Neue", Helvetica, Arial, sans-serif; --doc-heading-font:"Helvetica Neue", Helvetica, Arial, sans-serif; --doc-mono:"SFMono-Regular", Consolas, "Liberation Mono", monospace; --doc-code-keyword:#a40000; --doc-code-string:#ba2121; --doc-code-number:#6a3d9a; --doc-code-comment:#8a7a72; --doc-code-function:#1f4e79; --doc-code-class:#6a3d9a; --doc-code-operator:#555; --doc-code-builtin:#1f4e79; }
.doc-page.theme-ruby .doc-article h1 { margin-bottom: .75em; }
.doc-page.theme-ruby .doc-article .page-title-kind { display: inline-block; margin-right: 8px; color: #a40000; font: 700 10px/1.4 var(--doc-mono); letter-spacing: .1em; text-transform: uppercase; vertical-align: middle; }
.doc-page.theme-ruby .doc-article .page-title-name { font: 700 2.8rem/1.05 Georgia, "Times New Roman", serif; letter-spacing: -.035em; }
.doc-page.theme-ruby .doc-article h2 { padding-bottom: 3px; border-bottom: 2px solid #a40000; font-size: 1.38rem; }
.doc-page.theme-ruby .doc-article h3 { color: #700000; }
.doc-page.theme-ruby .doc-article .method-detail { margin: 1.7em 0 0; padding: 1.2em 0 0; border-top: 1px solid #e3d9d2; }
.doc-page.theme-ruby .doc-article .method-heading-group { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; }
.doc-page.theme-ruby .doc-article .method-heading { flex: 1 1 auto; min-width: 0; padding: 7px 10px; border-left: 3px solid #a40000; background: #fbf6f2; font: 600 14px/1.5 var(--doc-mono); }
.doc-page.theme-ruby .doc-article .method-heading a { color: #2b2b2b; text-decoration: none; }
.doc-page.theme-ruby .doc-article .method-callseq { color: #2b2b2b; }
.doc-page.theme-ruby .doc-article .method-type-signature { margin: 0; padding: 5px 8px; border: 0; background: none; color: #7b6f6a; font-size: 11px; }
.doc-page.theme-ruby .doc-article .method-type-signature::after { display: none; }
.doc-page.theme-ruby .doc-article .method-description { margin-top: 1em; }
.doc-page.theme-ruby .doc-article .method-description > :first-child { margin-top: 0; }
.doc-page.theme-ruby .doc-article .method-section > header h3 { margin-top: 1.8em; padding-bottom: 3px; border-bottom: 1px solid #e3d9d2; font-size: 1.15rem; }
.doc-page.theme-ruby .doc-article .method-section > header h3 a { color: #700000; }
.doc-page.theme-ruby .doc-article .aliases { color: #7b6f6a; font-size: 12px; }
.doc-page.theme-ruby .doc-article .ruby { background: #faf8f6; }
.doc-page.theme-ruby .doc-article .ruby-comment { color: #8a7a72; font-style: italic; }
.doc-page.theme-ruby .doc-article .ruby-keyword { color: #a40000; font-weight: 600; }
.doc-page.theme-ruby .doc-article .ruby-string { color: #ba2121; }
.doc-page.theme-ruby .doc-article .ruby-value { color: #6a3d9a; }
.doc-page.theme-ruby .doc-article .ruby-constant { color: #1f4e79; font-weight: 600; }
.doc-page.theme-ruby .doc-article .ruby-identifier { color: #2b2b2b; }
.doc-page.theme-ruby .doc-article .ruby-operator { color: #555; }
`,
  elixir: `
.doc-page.theme-elixir { --doc-page-bg:#fff; --doc-text:#2d2d35; --doc-muted:#777286; --doc-heading:#2d2340; --doc-link:#6e4bcf; --doc-link-hover:#4b2a85; --doc-header-bg:#3c2071; --doc-header-text:#fff; --doc-subbar-bg:#f8f5ff; --doc-subbar-text:#6f6682; --doc-border:#e4def0; --doc-code-bg:#f8f7fb; --doc-code-text:#2d2d35; --doc-code-border:#e4def0; --doc-inline-bg:#f2eef9; --doc-inline-border:#e4def0; --doc-accent:#6e4bcf; --doc-accent-soft:#f4efff; --doc-table-head:#f8f5ff; --doc-radius:4px; --doc-measure:850px; --doc-font:"Source Sans Pro", "Segoe UI", system-ui, sans-serif; --doc-heading-font:"Source Sans Pro", "Segoe UI", system-ui, sans-serif; --doc-mono:"SFMono-Regular", Consolas, "Liberation Mono", monospace; --doc-code-keyword:#7d2f9b; --doc-code-string:#a31551; --doc-code-number:#7a4b00; --doc-code-comment:#8b8497; --doc-code-function:#4b2a85; --doc-code-class:#4b2a85; --doc-code-operator:#7d2f9b; --doc-code-builtin:#2f6f8f; }
.doc-page.theme-elixir .doc-wordmark { font-weight: 800; letter-spacing: -.03em; }
.doc-page.theme-elixir .doc-article h1 { color: #3c2071; font-weight: 700; }
.doc-page.theme-elixir .doc-article h1 .app-vsn, .doc-page.theme-elixir .app-vsn { color: #8b8497; font-size: 13px; font-weight: 500; }
.doc-page.theme-elixir .doc-article h2 { color: #3c2071; border-bottom-color: #e4def0; }
.doc-page.theme-elixir .doc-article .summary { margin: 1.2em 0; padding: 12px 14px; border: 1px solid #e4def0; border-radius: 4px; background: #fcfbff; }
.doc-page.theme-elixir .doc-article .summary-row { padding: 7px 0; border-top: 1px solid #eeeaf6; }
.doc-page.theme-elixir .doc-article .summary-row:first-child { border-top: 0; }
.doc-page.theme-elixir .doc-article .summary-signature { color: #4b2a85; font: 600 13px/1.5 var(--doc-mono); }
.doc-page.theme-elixir .doc-article .summary-synopsis { margin-top: 3px; color: #6f6682; font-size: 12px; }
.doc-page.theme-elixir .doc-article .detail { margin: 1.7em 0 0; padding-top: 1.2em; border-top: 1px solid #e4def0; }
.doc-page.theme-elixir .doc-article .detail-header { margin-bottom: 1em; }
.doc-page.theme-elixir .doc-article h1.signature { margin: .3em 0 .45em; padding: 8px 10px; border-left: 3px solid #6e4bcf; background: #f8f5ff; color: #2d2340; font: 600 14px/1.5 var(--doc-mono); }
.doc-page.theme-elixir .doc-article .specs { margin: 1em 0; }
.doc-page.theme-elixir .doc-article .specs pre { margin: .35em 0; background: #f8f7fb; }
.doc-page.theme-elixir .doc-article .specs pre::after { display: none; }
.doc-page.theme-elixir .doc-article .docstring > :first-child { margin-top: 0; }
.doc-page.theme-elixir .doc-article .detail-link { color: #8b8497; font-weight: 500; }
.doc-page.theme-elixir .doc-article .makeup { background: #f8f7fb; }
`,
  generic: `
.doc-page.theme-generic { --doc-page-bg:#0f171e; --doc-text:#dce6e3; --doc-muted:#7f918f; --doc-heading:#f2f6f4; --doc-link:#9fe3c7; --doc-link-hover:#c3f2df; --doc-header-bg:#0b1218; --doc-header-text:#e4ecea; --doc-subbar-bg:#111b22; --doc-subbar-text:#8fa3a0; --doc-border:#26343d; --doc-code-bg:#080e13; --doc-code-text:#d5e4df; --doc-code-border:#2b3a43; --doc-inline-bg:#18232b; --doc-inline-border:#28363f; --doc-accent:#85ddba; --doc-accent-soft:#14211f; --doc-table-head:#16212a; --doc-measure:86ch; --doc-font:ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; --doc-heading-font:ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; --doc-mono:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; --doc-code-keyword:#c792ea; --doc-code-string:#a5e0b8; --doc-code-number:#f3c78a; --doc-code-comment:#6f8b88; --doc-code-function:#8ecbff; --doc-code-class:#f3c78a; --doc-code-operator:#d7a6ff; --doc-code-builtin:#8ecbff; }
.doc-page.theme-generic .doc-article h2 { border-bottom-color: #26343d; }
.doc-page.theme-generic .doc-article pre { border-color: #2b3a43; }
`
};

export function readerStyles(themeId) {
  return BASE_CSS + (THEME_CSS[themeId] || THEME_CSS.generic);
}

export function readerBaseStyles() {
  return BASE_CSS + THEME_CSS.generic;
}
