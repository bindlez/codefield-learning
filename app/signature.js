// Codefield signature layer ------------------------------------------------
// One small, cached stylesheet plus the behaviours the design needs: named
// viewport tiers, a compact execution rail, and an in-app documentation reader
// from every official-reference link. Nothing here changes a page's content;
// it only makes the same workspace readable at every size.

const STYLESHEET = new URL('./signature.css?v=20261206-2', import.meta.url);
const LYRA_STYLESHEET = new URL('./lyra.css?v=20261204-7', import.meta.url);
const PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
document.documentElement.dataset.sigPage = PAGE;

if (!document.querySelector('link[data-codefield-signature]')) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = STYLESHEET.href;
  link.dataset.codefieldSignature = '';
  document.head.append(link);
}

if (!document.querySelector('link[data-codefield-lyra]')) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = LYRA_STYLESHEET.href;
  link.dataset.codefieldLyra = '';
  document.head.append(link);
}

const TIERS = [
  [1580, 'cinema'],
  [1240, 'studio'],
  [980, 'desk'],
  [700, 'tablet'],
  [0, 'compact']
];

function applyTier() {
  const width = window.innerWidth;
  const tier = TIERS.find(([minimum]) => width >= minimum)?.[1] || 'compact';
  const root = document.documentElement;
  if (root.dataset.sigTier !== tier) root.dataset.sigTier = tier;
}
applyTier();
window.addEventListener('resize', applyTier, {passive: true});
window.addEventListener('orientationchange', applyTier, {passive: true});

const DOC_HOSTS = new Set([
  'docs.ruby-lang.org',
  'developer.mozilla.org',
  'doc.rust-lang.org',
  'en.cppreference.com',
  'docs.python.org',
  'learn.microsoft.com',
  'docs.oracle.com',
  'go.dev',
  'pkg.go.dev',
  'hexdocs.pm',
  'elixir.hexdocs.pm',
  'dev.java',
  'crystal-lang.org'
]);

function hostOf(url) {
  try { return new URL(url, location.href).hostname.replace(/^www\./, ''); }
  catch { return ''; }
}

function isDocsLink(anchor) {
  if (!anchor || anchor.closest('.doc-reader')) return false;
  if (anchor.dataset.docLink === 'off') return false;
  if (anchor.hasAttribute('download')) return false;
  const url = anchor.getAttribute('href') || '';
  if (!/^https?:/i.test(url)) return false;
  return anchor.dataset.docLink === 'on'
    || anchor.classList.contains('method-docs-link')
    || DOC_HOSTS.has(hostOf(url));
}

function decentTitle(anchor) {
  const explicit = anchor.dataset.docTitle?.trim();
  if (explicit) return explicit;
  const text = (anchor.textContent || '').replace(/[↗→]/g, '').replace(/\s+/g, ' ').trim();
  if (text && !/^(?:official docs|read official documentation|documentation|reference)$/i.test(text)) return text;
  const heading = anchor.closest('article,section,li,.lesson-main')?.querySelector('h1,h2,h3,h4,strong');
  if (heading && heading.textContent.trim().length < 120) return heading.textContent.trim();
  return `${hostOf(anchor.href)} documentation`;
}

async function openDocsFromLink(anchor) {
  const {openDocReader} = await import('./doc-reader.js');
  const url = anchor.href;
  openDocReader({
    title: decentTitle(anchor),
    subtitle: anchor.dataset.docSubtitle || 'Official documentation · opens inside Codefield',
    url,
    signature: anchor.dataset.docSignature || '',
    summary: anchor.dataset.docSummary || '',
    example: anchor.dataset.docExample || '',
    source: anchor.dataset.docSource || hostOf(url)
  });
}

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target.closest?.('a[href]');
  if (!isDocsLink(anchor)) return;
  event.preventDefault();
  openDocsFromLink(anchor).catch(() => { location.href = anchor.href; });
}, true);

const LANGUAGE_DOCS = {
  ruby: ['Ruby documentation', 'https://docs.ruby-lang.org/en/4.0/'],
  javascript: ['JavaScript reference', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference'],
  python: ['Python documentation', 'https://docs.python.org/3/'],
  rust: ['Rust standard library', 'https://doc.rust-lang.org/std/'],
  c: ['C reference', 'https://en.cppreference.com/w/c'],
  cpp: ['C++ reference', 'https://en.cppreference.com/w/'],
  csharp: ['C# documentation', 'https://learn.microsoft.com/dotnet/csharp/'],
  java: ['Java documentation', 'https://docs.oracle.com/en/java/'],
  go: ['Go documentation', 'https://go.dev/doc/'],
  elixir: ['Elixir documentation', 'https://hexdocs.pm/elixir/'],
  crystal: ['Crystal documentation', 'https://crystal-lang.org/reference/']
};

function docsForLanguage(language) {
  return LANGUAGE_DOCS[String(language || '').toLowerCase()] || LANGUAGE_DOCS.ruby;
}

async function openLanguageDocs(language) {
  const [title, url] = docsForLanguage(language);
  const {openDocReader} = await import('./doc-reader.js');
  openDocReader({
    title,
    subtitle: 'Official documentation · opens inside Codefield',
    url,
    source: hostOf(url)
  });
}

function button(className, text, onClick, title = '') {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  node.textContent = text;
  if (title) node.title = title;
  node.onclick = onClick;
  return node;
}

function addRailTabs() {
  const rail = document.querySelector('body.playground-page .execution-rail');
  if (!rail || rail.querySelector('.sig-rail-tabs')) return;
  const tabs = document.createElement('div');
  tabs.className = 'sig-rail-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Execution panes');
  const panes = [
    ['result', rail.querySelector('.live-preview'), 'Result'],
    ['run', rail.querySelector('.compact-runner-panel'), 'Run'],
    ['methods', rail.querySelector('.method-rail'), 'Methods']
  ].filter(([, element]) => element);
  for (const [id, pane, label] of panes) {
    pane.dataset.sigPane = id;
    const tab = button('sig-rail-tab', label, () => setActive(id));
    tab.dataset.sigTarget = id;
    tab.setAttribute('role', 'tab');
    tabs.append(tab);
  }
  rail.prepend(tabs);
  // The app sets `run` when the saved compiler failure belongs to the code in
  // the editor. Do not infer it from history alone: an old diagnostic from a
  // different program must not take over the rail.
  const requested = rail.dataset.sigActive;
  rail.dataset.sigActive = ['result', 'run', 'methods'].includes(requested) ? requested : 'result';
  setActive(rail.dataset.sigActive);
  function setActive(id) {
    if (!panes.some(([paneId]) => paneId === id)) id = 'result';
    rail.dataset.sigActive = id;
    for (const tab of tabs.querySelectorAll('button')) {
      const active = tab.dataset.sigTarget === id;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    if (id === 'methods') tabs.querySelector('[data-sig-target="methods"]')?.classList.remove('has-update');
  }
  tabs.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const ids = panes.map(([id]) => id);
    const current = ids.indexOf(rail.dataset.sigActive);
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (current + delta + ids.length) % ids.length;
    setActive(ids[next]);
    tabs.querySelector(`[data-sig-target="${ids[next]}"]`)?.focus();
    event.preventDefault();
  });
  // The app owns error reveal: explicit Run selects Run for a compiler failure,
  // while auto-run selects Result. Do not infer the active pane from stale rail
  // classes here; a previous explicit failure must not pull a newer auto-run
  // result back to Run.
  rail.sigSetActive = setActive;
}

function addPlaygroundDocs() {
  if (!document.body.classList.contains('playground-page')) return;
  const tools = document.querySelector('.editor-panel > .editor-tools');
  if (!tools || tools.querySelector('.sig-docs-button')) return;
  const docs = button('sig-docs-button text-button', 'Docs', () => {
    document.dispatchEvent(new CustomEvent('codefield:open-docs'));
  }, 'Open documentation for the selected method');
  const spacer = tools.querySelector('.tool-spacer');
  if (spacer) tools.insertBefore(docs, spacer);
  else tools.append(docs);
}

function addPracticeDocs() {
  if (!document.body.classList.contains('practice-page')) return;
  const head = document.querySelector('.problem-head');
  if (!head || head.querySelector('.sig-docs-button')) return;
  const docs = button('sig-docs-button text-button', 'Docs', () => {
    openLanguageDocs(document.querySelector('#practice-language')?.value || 'ruby');
  }, 'Open official language documentation');
  head.insertBefore(docs, head.querySelector('#problems-toggle') || head.querySelector('.spacer'));
}

function addPracticeCompare() {
  if (!document.body.classList.contains('practice-page')) return;
  const head = document.querySelector('.practice-output-panel #results .results-head');
  if (!head || head.querySelector('.sig-compare-open')) return;
  const compare = button('sig-compare-open text-button', 'Compare', () => {
    window.dispatchEvent(new CustomEvent('codefield:compare-approaches'));
  }, 'Compare valid approaches');
  compare.dataset.sigCompare = 'open';
  head.append(compare);
}

let practiceBrief = null;

/* One visibility owner per band. Above 1050px the column toggle owns the
   statement (default expanded, remembered in localStorage). Below 1050px the
   Study/Code switch owns it, so the toggle is hidden and the statement is
   never left collapsed behind an inactive pane. */
function applyPracticeBriefState() {
  if (!practiceBrief) return;
  const { toggle, statement } = practiceBrief;
  // The split band (761–1049) keeps the statement column, so the toggle is
  // available there too; only the single-pane phone band hands it to the tabs.
  const wide = window.matchMedia('(min-width: 761px)').matches;
  let stored = false;
  try { stored = localStorage.getItem('codefield.brief-collapsed') === '1'; } catch { /* storage can be unavailable */ }
  const collapsed = wide && stored;
  statement.hidden = collapsed;
  toggle.hidden = !wide;
  toggle.setAttribute('aria-pressed', String(!collapsed));
  toggle.title = collapsed ? 'Show the problem statement' : 'Hide the problem statement';
  document.body.classList.toggle('sig-brief-collapsed', collapsed);
}

function setPracticeBrief(collapsed) {
  try { localStorage.setItem('codefield.brief-collapsed', collapsed ? '1' : '0'); } catch { /* storage can be unavailable */ }
  applyPracticeBriefState();
}

function addPracticeBrief() {
  if (!document.body.classList.contains('practice-page')) return;
  const head = document.querySelector('.problem-head');
  const grid = document.querySelector('.problem-grid');
  const statement = grid?.querySelector(':scope > .statement');
  if (!head || !statement) return;
  if (practiceBrief && practiceBrief.toggle.isConnected && practiceBrief.statement === statement) {
    applyPracticeBriefState();
    return;
  }
  practiceBrief?.toggle.remove();
  const toggle = button('sig-brief-toggle pill-button', '▤ Problem', () => {
    setPracticeBrief(!practiceBrief.statement.hidden);
  }, 'Show or hide the problem statement');
  toggle.dataset.sigBrief = 'toggle';
  head.insertBefore(toggle, head.querySelector('#problems-toggle') || head.querySelector('.spacer'));
  practiceBrief = { toggle, statement };
  applyPracticeBriefState();
}

function addLearnDocs() {
  if (!document.body.classList.contains('learn-page')) return;
  const head = document.querySelector('.learn-workbench .workbench-head');
  if (!head || head.querySelector('.sig-docs-button')) return;
  const docs = button('sig-docs-button text-button', 'Docs', () => {
    const language = document.querySelector('#notebook-language')?.value
      || document.querySelector('.lesson-pane select')?.value
      || 'javascript';
    openLanguageDocs(language);
  }, 'Open official language documentation');
  head.append(docs);
}

function addPageLabel() {
  const header = document.querySelector('body > header.top, body > header');
  const active = header?.querySelector('.unified-links a[aria-current="page"]');
  const brand = header?.querySelector('.brand');
  if (!header || !active || !brand || header.querySelector('.sig-page-label')) return;
  const label = document.createElement('span');
  label.className = 'sig-page-label';
  label.textContent = active.textContent.trim();
  brand.after(label);
}

function enhance() {
  applyTier();
  addRailTabs();
  addPlaygroundDocs();
  addPracticeDocs();
  addPracticeCompare();
  addPracticeBrief();
  addLearnDocs();
  addPageLabel();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance, {once: true});
else enhance();

let responsiveJob = 0;
window.addEventListener('resize', () => {
  clearTimeout(responsiveJob);
  responsiveJob = setTimeout(() => {
    addPracticeBrief();
    addPracticeCompare();
    addPracticeDocs();
  }, 60);
}, {passive: true});

// App code can replace a rail when it loads a different workspace. Keep the
// tabs and docs action attached without polling or rerendering the page.
if ('MutationObserver' in window) {
  let queued = 0;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = setTimeout(() => {
      queued = 0;
      addRailTabs();
      addPlaygroundDocs();
      addPracticeDocs();
      addPracticeCompare();
      addPracticeBrief();
      addLearnDocs();
      addPageLabel();
    });
  });
  observer.observe(document.body, {childList: true, subtree: true});
}
