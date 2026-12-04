// Language Reference UI.
//
// A tree of official documentation on the left, the official page in a
// sandboxed same-origin reader, and a real Codefield editor beside it. Code
// blocks in the docs load into the editor; the curated shelf gives every
// language a runnable starting point.

import {createEditor} from './workspace-editor.js';
import {tokenizers, languages, runProgram} from './languages.js';
import {content} from './content.js';
import {REFERENCE_LANGUAGES, REFERENCE_ORDER, referenceFor} from './reference-docs.js';
import {MANUAL_METHOD_GROUPS, manualFor} from './language-manuals.js';
import {instanceMembers} from './shared-completion.js';
import {methodInfo} from './method-info.js';
import {documentationUrl} from './documentation.js';

const $ = selector => document.querySelector(selector);
const storageKey = 'codefield.reference.v1';
const params = new URLSearchParams(location.search);

let saved = {language: 'javascript', drafts: {}, pages: {}};
try {
  const raw = JSON.parse(localStorage.getItem(storageKey) || '{}');
  saved = {
    ...saved,
    ...raw,
    drafts: raw.drafts || {},
    pages: raw.pages || {}
  };
} catch {}

const initialLanguage = REFERENCE_ORDER.includes(params.get('language')) ? params.get('language') : saved.language;
let language = initialLanguage;
let page = null;
let editor = null;
let readerAvailable = null;
let wiredDoc = null;
let readerTimer = null;
let pageRequest = 0;

function save() {
  saved.language = language;
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
}

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function button(text, className, action) {
  const item = node('button', className, text);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function manualPages(id) {
  return [
    {title: 'Core language guide', url: 'codefield://manual', kind: 'manual'},
    {title: 'Full method index', url: 'codefield://methods', kind: 'methods'}
  ];
}

function manualPage(id, url) {
  return manualPages(id).find(page => page.url === url) || null;
}

function pageInLanguage(id, url) {
  if (!url) return null;
  return manualPage(id, url) || referenceFor(id).groups.flatMap(group => group.pages).find(item => item.url === url) || null;
}

function firstPageFor(id) {
  return manualPages(id)[0];
}

function firstOfficialPageFor(id) {
  const reference = referenceFor(id);
  return reference.groups[0]?.pages[0] || {title: reference.name, url: reference.official};
}

function starterFor(id) {
  return content[id]?.starter || `// Try an example from the documentation, then change one value.\n`;
}

function setStatus(text) {
  $('#lr-status').textContent = text;
}

function setReaderState(state) {
  const reader = $('#lr-reader');
  if (!reader) return;
  reader.dataset.state = state;
  reader.setAttribute('aria-busy', String(state === 'loading'));
  clearTimeout(readerTimer);
  if (state === 'loading') {
    readerTimer = setTimeout(() => {
      if (reader.dataset.state === 'loading') setStatus('Reader is taking longer than usual…');
    }, 10000);
  }
}

function flashButton(item, label = 'Loaded ✓', succeeded = true) {
  if (!item) return;
  if (!item.dataset.restingLabel) item.dataset.restingLabel = item.textContent;
  item.textContent = label;
  item.classList.toggle('is-done', succeeded);
  clearTimeout(item.feedbackTimer);
  item.feedbackTimer = setTimeout(() => {
    item.textContent = item.dataset.restingLabel;
    item.classList.remove('is-done');
  }, 1600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = node('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    field.remove();
    return copied;
  }
}

function scrollToEditor() {
  const target = $('#lr-editor');
  if (!target) return;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth'});
}

function showFallback(show) {
  const fallback = $('#lr-fallback');
  const manualVisible = !$('#lr-manual').hidden;
  fallback.hidden = !show || manualVisible;
  $('#lr-frame').hidden = show || manualVisible;
  const badge = $('#lr-reader-badge');
  badge.textContent = manualVisible ? 'field guide' : show ? 'needs local server' : 'ready';
  badge.classList.toggle('is-off', show);
  $('#lr-reader-note').textContent = manualVisible
    ? 'You are reading an original Codefield field guide. Official pages remain one click away in the tree.'
    : show
      ? 'In-page docs need the local server. The tree opens official pages in a new tab; the editor and examples still run.'
      : 'Official pages are read through the local Codefield server so they can sit beside your editor.';
  if (show) document.body.dataset.docTheme = '';
  setReaderState(show ? 'offline' : $('#lr-manual').hidden ? 'ready' : 'manual');
}

function showManual(show) {
  const manual = $('#lr-manual');
  manual.hidden = !show;
  if (show) {
    $('#lr-frame').hidden = true;
    $('#lr-fallback').hidden = true;
    document.body.dataset.docTheme = '';
    showFallback(false);
  }
}

async function probeReader() {
  if (readerAvailable !== null) return readerAvailable;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch('/api/docs?url=' + encodeURIComponent(firstOfficialPageFor(language).url), {
      method: 'HEAD',
      signal: controller.signal
    });
    readerAvailable = response.ok && String(response.headers.get('content-type') || '').includes('text/html');
  } catch {
    readerAvailable = false;
  } finally {
    clearTimeout(timer);
  }
  showFallback(!readerAvailable);
  return readerAvailable;
}

function renderTree() {
  const reference = referenceFor(language);
  const tree = $('#lr-tree');
  const restoreFocus = tree.contains(document.activeElement);
  tree.replaceChildren();
  tree.setAttribute('role', 'tree');
  tree.setAttribute('aria-label', 'Documentation pages');
  const groups = [{title: 'Codefield manual', pages: manualPages(language)}, ...reference.groups];
  for (const group of groups) {
    const section = node('section', 'lr-group');
    section.setAttribute('role', 'group');
    section.append(node('h2', undefined, group.title));
    const list = node('div', 'lr-page-list');
    for (const item of group.pages) {
      const choice = button('', 'lr-page' + (page?.url === item.url ? ' is-current' : ''), () => openPage(item));
      choice.append(node('span', 'lr-page-mark', page?.url === item.url ? '●' : '○'), node('span', undefined, item.title));
      choice.title = item.url;
      choice.setAttribute('role', 'treeitem');
      choice.setAttribute('aria-current', page?.url === item.url ? 'page' : 'false');
      choice.tabIndex = page?.url === item.url ? 0 : -1;
      list.append(choice);
    }
    section.append(list);
    tree.append(section);
  }
  const current = tree.querySelector('.lr-page.is-current');
  if (current) current.tabIndex = 0;
  else {
    const first = tree.querySelector('.lr-page');
    if (first) first.tabIndex = 0;
  }
  if (restoreFocus) requestAnimationFrame(() => tree.querySelector('.lr-page.is-current')?.focus());
}

function renderExamples() {
  const reference = referenceFor(language);
  const list = $('#lr-example-list');
  list.replaceChildren();
  if (!reference.examples.length) {
    list.append(node('p', 'lr-empty', 'The curated shelf is still growing for this language. Use the starter and the documentation blocks above.'));
    return;
  }
  for (const example of reference.examples) {
    const item = button('', 'lr-example', () => {
      loadIntoEditor(example.code, example.title);
      setStatus('Example loaded · press Run');
    });
    item.append(node('strong', undefined, example.title), node('small', undefined, example.caption));
    list.append(item);
  }
}

function wireTreeKeyboard() {
  const tree = $('#lr-tree');
  if (!tree || tree.dataset.keyboard === '1') return;
  tree.dataset.keyboard = '1';
  tree.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    const items = [...tree.querySelectorAll('.lr-page')];
    if (!items.length) return;
    const current = Math.max(0, items.indexOf(document.activeElement));
    let next = current;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = Math.min(items.length - 1, current + 1);
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = Math.max(0, current - 1);
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    event.preventDefault();
    items.forEach((item, index) => { item.tabIndex = index === next ? 0 : -1; });
    items[next].focus();
  });
}

function manualHeading(article, kicker, title, intro) {
  const head = node('header', 'lr-manual-head');
  head.append(node('p', 'lr-manual-kicker', kicker), node('h2', 'lr-manual-title', title));
  if (intro) head.append(node('p', 'lr-manual-intro', intro));
  article.append(head);
}

function renderManual(page) {
  const host = $('#lr-manual');
  const manual = manualFor(language);
  const reference = referenceFor(language);
  host.replaceChildren();
  host.scrollTop = 0;
  const article = node('article', 'lr-manual-article');
  if (page.kind === 'methods') {
    renderMethodIndex(article);
  } else {
    manualHeading(article, 'CODEFIELD FIELD GUIDE · ' + reference.name.toUpperCase(), manual.title, manual.intro);
    const factsList = node('dl', 'lr-manual-facts');
    for (const fact of manual.facts || []) {
      factsList.append(node('dt', undefined, fact.label), node('dd', undefined, fact.value));
    }
    article.append(factsList);
    for (const [index, item] of manual.sections.entries()) {
      const section = node('section', 'lr-manual-section');
      section.id = 'lr-manual-section-' + (index + 1);
      section.append(node('p', 'lr-manual-number', String(index + 1).padStart(2, '0')), node('h3', undefined, item.title));
      if (item.lead) section.append(node('p', undefined, item.lead));
      if (item.points?.length) {
        const list = node('ul', 'lr-manual-points');
        for (const point of item.points) list.append(node('li', undefined, point));
        section.append(list);
      }
      if (item.code) {
        const codeWrap = node('div', 'lr-manual-code');
        const pre = node('pre');
        const code = node('code', undefined, item.code);
        pre.append(code);
        const load = button('Load into editor', 'lr-manual-load', () => {
          loadIntoEditor(item.code, item.title, load);
          setStatus('Field-guide example loaded');
        });
        const copy = button('Copy', 'lr-manual-copy', async () => {
          const copied = await copyText(item.code);
          setStatus(copied ? 'Field-guide example copied' : 'Copy failed — select the code manually');
          flashButton(copy, copied ? 'Copied ✓' : 'Try again', copied);
        });
        const actions = node('div', 'lr-manual-code-actions');
        actions.append(load, copy);
        codeWrap.append(pre, actions);
        section.append(codeWrap);
      }
      article.append(section);
    }
    const methodLink = button('Open the full method index', 'lr-manual-method-link', () => {
      openPage(manualPages(language)[1]);
    });
    article.append(methodLink);
    article.append(node('p', 'lr-manual-foot', 'This field guide is original Codefield material. The official pages in the tree remain the authority for exact signatures and edge cases.'));
  }
  host.append(article);
}

function renderMethodIndex(article) {
  const reference = referenceFor(language);
  const groups = MANUAL_METHOD_GROUPS[language] || [];
  const rows = [];
  for (const group of groups) {
    const names = [...new Set(instanceMembers(language, group.type))].sort((a, b) => a.localeCompare(b));
    const methods = names.map(name => ({name, info: methodInfo(language, group.type, name, null)})).filter(entry => entry.name);
    if (methods.length) rows.push({...group, methods});
  }
  const total = rows.reduce((sum, group) => sum + group.methods.length, 0);
  const functionLanguage = ['c', 'go', 'elixir'].includes(language);
  const callableKind = language === 'c' ? 'C standard-library functions' : language === 'go' ? 'Go functions and package callables' : language === 'elixir' ? 'Elixir functions and module callables' : 'instance methods';
  manualHeading(article, 'CODEFIELD METHOD INDEX · ' + reference.name.toUpperCase(), reference.name + (functionLanguage ? ' callable catalogue' : ' method catalogue') + ', in one place', callableKind[0].toUpperCase() + callableKind.slice(1) + ' from the local ' + reference.name + ' catalogue, with their call shape and a plain-language summary. Expand a type, or filter the index. Static helpers and interchangeable aliases stay on the official reference, which is the final authority.');
  const tools = node('div', 'lr-manual-tools');
  const filter = document.createElement('input');
  filter.type = 'search';
  filter.placeholder = 'Filter ' + total + ' entries…';
  filter.setAttribute('aria-label', 'Filter method catalogue');
  filter.autocomplete = 'off';
  const count = node('span', 'lr-manual-count', total + ' entries · ' + rows.length + ' types');
  count.setAttribute('role', 'status');
  count.setAttribute('aria-live', 'polite');
  const clear = button('Clear', 'lr-manual-clear', () => {
    filter.value = '';
    applyFilter();
    filter.focus();
  });
  clear.hidden = true;
  clear.setAttribute('aria-label', 'Clear method filter');
  tools.append(filter, clear, count);
  article.append(tools);
  if (!rows.length) {
    article.append(node('p', 'lr-empty', 'No local method catalogue is available for this language yet. Use the official pages in the tree.'));
    return;
  }
  const groupNodes = [];
  for (const [index, group] of rows.entries()) {
    const details = document.createElement('details');
    details.className = 'lr-method-group';
    details.open = index === 0;
    details.dataset.group = group.label.toLowerCase();
    const summary = document.createElement('summary');
    summary.append(node('span', undefined, group.label), node('small', undefined, group.methods.length + (functionLanguage ? ' callables' : ' methods')));
    details.append(summary);
    const table = node('div', 'lr-method-table');
    for (const method of group.methods) {
      const row = node('div', 'lr-method-row');
      const name = node('code', 'lr-method-name', method.name);
      const signature = node('code', 'lr-method-signature', method.info.signature || group.type + '.' + method.name);
      const copy = node('p', 'lr-method-copy', method.info.description || 'Open the official reference for this method.');
      const link = document.createElement('a');
      link.className = 'lr-method-source';
      link.href = method.info.url || documentationUrl(language, group.type, method.name);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `Open ${group.label}.${method.name} in the official reference`);
      link.textContent = 'Official ↗';
      row.append(name, signature, copy, link);
      row.dataset.search = (group.label + ' ' + method.name + ' ' + method.info.signature + ' ' + method.info.description).toLowerCase();
      table.append(row);
    }
    details.append(table);
    article.append(details);
    groupNodes.push(details);
  }
  const empty = node('p', 'lr-empty', 'No method matches that filter.');
  empty.hidden = true;
  article.append(empty);
  function applyFilter() {
    const query = filter.value.trim().toLowerCase();
    let visible = 0;
    for (const group of groupNodes) {
      let groupVisible = 0;
      for (const row of group.querySelectorAll('.lr-method-row')) {
        const match = !query || row.dataset.search.includes(query);
        row.hidden = !match;
        if (match) groupVisible++;
      }
      group.hidden = groupVisible === 0;
      visible += groupVisible;
      if (query && groupVisible) group.open = true;
    }
    count.textContent = query ? visible + ' matching entries' : total + ' entries · ' + rows.length + ' types';
    empty.hidden = visible !== 0;
    clear.hidden = !filter.value;
  }
  filter.addEventListener('input', applyFilter);
  filter.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !filter.value) return;
    filter.value = '';
    applyFilter();
    event.preventDefault();
  });
  article.append(node('p', 'lr-manual-foot', 'The index is generated from the same catalogue as editor completion. Runtime-only methods may appear in the editor after the language worker starts.'));
}

function updateToolbar() {
  if (!page) return;
  const local = Boolean(page.kind);
  $('#lr-page-title').textContent = page.title;
  $('#lr-original').href = local ? '#' : page.url;
  $('#lr-original').hidden = local;
  if ($('#lr-fallback-open')) $('#lr-fallback-open').href = local ? '#' : page.url;
  $('#lr-page-kicker').textContent = local
    ? `CODEFIELD FIELD GUIDE · ${referenceFor(language).name.toUpperCase()}`
    : `OFFICIAL DOCUMENTATION · ${referenceFor(language).name.toUpperCase()}`;
}

function frameUrl(target) {
  return '/api/docs?url=' + encodeURIComponent(target.url);
}

async function openPage(next, {initial = false, historyMode = 'push'} = {}) {
  if (!next) return;
  const request = ++pageRequest;
  page = next;
  saved.pages[language] = next.url;
  save();
  renderTree();
  updateToolbar();
  const url = new URL(location.href);
  url.searchParams.set('language', language);
  url.searchParams.set('doc', next.url);
  if (historyMode !== 'none') {
    const method = initial || historyMode === 'replace' || url.toString() === location.href ? 'replaceState' : 'pushState';
    history[method](null, '', url);
  }
  document.title = `${next.title} — Codefield reference`;

  if (next.kind) {
    showManual(true);
    renderManual(next);
    setStatus('Local field guide');
    return;
  }
  showManual(false);
  const available = await probeReader();
  if (request !== pageRequest) return;
  if (!available) {
    showFallback(true);
    if (!initial) window.open(next.url, '_blank', 'noopener,noreferrer');
    setStatus('Open in a new tab');
    return;
  }
  showFallback(false);
  setReaderState('loading');
  setStatus('Reading…');
  $('#lr-frame').src = frameUrl(next);
}

function wireFrame() {
  const frame = $('#lr-frame');
  let doc;
  try { doc = frame.contentDocument; } catch { return; }
  if (!doc?.body) return;
  setReaderState('ready');
  if (doc === wiredDoc) return;
  wiredDoc = doc;
  document.body.dataset.docTheme = doc.body.dataset.theme || '';
  const heading = doc.querySelector('h1');
  const headingText = heading?.textContent?.replace(/¶/g, '').replace(/\s+/g, ' ').trim().slice(0, 140) || '';
  if (headingText) $('#lr-page-title').textContent = headingText;
  const original = doc.body.dataset.sourceUrl || doc.querySelector('.doc-source-footer a')?.getAttribute('href') || '';
  if (/^https:\/\//.test(original)) {
    page = {title: headingText || page?.title || 'Official documentation', url: original};
    saved.pages[language] = original;
    save();
    updateToolbar();
    document.title = `${page.title} — Codefield reference`;
  }
  if (doc.body.dataset.cfWired === '1') return;
  doc.body.dataset.cfWired = '1';
  doc.addEventListener('click', event => {
    const pre = event.target.closest?.('pre');
    if (!pre) return;
    const code = pre.innerText || '';
    if (!code.trim()) return;
    event.preventDefault();
    if (code.length > 12000) {
      setStatus('That block is too large for the editor');
      return;
    }
    loadIntoEditor(code, 'From the docs');
    setStatus('Docs block loaded · press Run');
    scrollToEditor();
  });
  setReaderState('ready');
  setStatus('Official page');
}

function mountEditor() {
  editor?.destroy();
  const host = $('#lr-editor');
  const reference = referenceFor(language);
  $('#lr-lang-label').textContent = languages[language] || reference.name;
  $('#lr-run-note').textContent = ['javascript', 'python', 'ruby'].includes(language)
    ? 'Runs locally in a fresh worker. Edit the example before running it; the worker is not a security sandbox.'
    : language === 'elixir'
      ? 'Elixir execution is unavailable here. Editing and the official docs still work.'
      : 'For Rust, C, C++ and Go, pressing Run uses a local toolchain when one is installed. Other compiled languages send this code to the public execution service when Run is pressed. Do not run anything private.';
  editor = createEditor(host, {ctrlEnter:'run',
    language,
    surface: 'documentation',
    value: saved.drafts[language] ?? starterFor(language),
    label: `${reference.name} reference editor`,
    tokenize: tokenizers[language],
    autoIndent: true,
    modelOpen: true,
    onChange: value => {
      saved.drafts[language] = value;
      save();
    }
  });
}

function loadIntoEditor(code, label = 'Example', sourceButton = null) {
  if (!editor) return;
  editor.setValue(String(code || ''));
  saved.drafts[language] = editor.getValue();
  save();
  if (sourceButton) flashButton(sourceButton);
  setStatus(`${label} loaded`);
  editor.focus?.();
}

function loadStarter() {
  loadIntoEditor(starterFor(language), 'Starter', $('#lr-load-starter'));
  setStatus('Starter loaded · press Run');
}

function clearOutput() {
  $('#lr-output').textContent = 'Output appears here.';
  $('#lr-output').classList.remove('is-error');
  setStatus('Output cleared');
}

async function run() {
  if (!editor) return;
  const buttonRun = $('#lr-run');
  const output = $('#lr-output');
  buttonRun.disabled = true;
  output.textContent = 'Running…';
  setStatus('Running…');
  let result;
  try {
    result = await runProgram(language, editor.getValue());
  } catch (error) {
    result = {ok: false, error: error.message, output: ''};
  }
  buttonRun.disabled = false;
  output.textContent = result.ok
    ? [result.output, result.value && result.value !== 'undefined' ? `⇒ ${result.value}` : ''].filter(Boolean).join('\n') || '(no output)'
    : [result.error, result.output].filter(Boolean).join('\n') || 'The program failed.';
  output.classList.toggle('is-error', !result.ok);
  setStatus(result.ok ? 'Finished' : 'Run failed');
}

function refreshLanguage(next) {
  if (!REFERENCE_ORDER.includes(next) || next === language) return;
  language = next;
  saved.language = next;
  save();
  const picker = $('#lr-language');
  if (picker) picker.value = next;
  $('#lr-blurb').textContent = referenceFor(next).blurb;
  page = pageInLanguage(next, saved.pages[next]) || firstPageFor(next);
  renderTree();
  renderExamples();
  updateToolbar();
  mountEditor();
}

function setLanguage(next) {
  if (!REFERENCE_ORDER.includes(next) || next === language) return;
  refreshLanguage(next);
  openPage(page, {historyMode: 'push'});
}

function applyLocation() {
  const current = new URL(location.href);
  const requested = current.searchParams.get('language');
  const nextLanguage = REFERENCE_ORDER.includes(requested) ? requested : language;
  if (nextLanguage !== language) refreshLanguage(nextLanguage);
  const nextPage = pageInLanguage(nextLanguage, current.searchParams.get('doc')) || firstPageFor(nextLanguage);
  page = nextPage;
  openPage(nextPage, {initial: true, historyMode: 'none'});
}

function buildLanguagePicker() {
  const select = $('#lr-language');
  select.replaceChildren();
  for (const id of REFERENCE_ORDER) {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = REFERENCE_LANGUAGES[id].name;
    select.append(option);
  }
  select.value = language;
  select.addEventListener('change', () => setLanguage(select.value));
}

function boot() {
  buildLanguagePicker();
  const reference = referenceFor(language);
  $('#lr-blurb').textContent = reference.blurb;
  page = pageInLanguage(language, params.get('doc')) || pageInLanguage(language, saved.pages[language]) || firstPageFor(language);
  renderTree();
  renderExamples();
  updateToolbar();
  mountEditor();
  showFallback(false);
  if (page.kind) {
    openPage(page, {initial: true, historyMode: 'replace'});
  }
  $('#lr-frame').addEventListener('load', () => {
    setReaderState('ready');
    wireFrame();
  });
  wireTreeKeyboard();
  $('#lr-run').addEventListener('click', run);
  $('#lr-load-starter').addEventListener('click', loadStarter);
  $('#lr-clear-output').addEventListener('click', clearOutput);
  $('#lr-retry-reader').addEventListener('click', () => {
    readerAvailable = null;
    showFallback(false);
    setReaderState('loading');
    setStatus('Checking the docs reader…');
    probeReader().then(available => {
      if (!available) {
        showFallback(true);
        setStatus('Reader offline');
        return;
      }
      openPage(page, {initial: true, historyMode: 'none'});
    });
  });
  $('#lr-reload').addEventListener('click', () => {
    if (page.kind) {
      renderManual(page);
      setStatus('Field guide refreshed');
      return;
    }
    if (readerAvailable === false) {
      window.open(page.url, '_blank', 'noopener,noreferrer');
      return;
    }
    setReaderState('loading');
    setStatus('Reloading…');
    $('#lr-frame').src = frameUrl(page) + '&t=' + Date.now();
  });
  window.addEventListener('popstate', applyLocation);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && event.target.closest?.('#lr-editor')) {
      event.preventDefault();
      run();
    }
  });
  probeReader().then(available => {
    if (!available) {
      setStatus('Reader offline');
      showFallback(true);
      return;
    }
    if (!page.kind) openPage(page, {initial: true, historyMode: 'replace'});
  });
}

boot();
