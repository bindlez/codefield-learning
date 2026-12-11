import {createEditor} from './workspace-editor.js';
import {runProgram} from './languages.js';
import {
  buildRailsHarness,
  buildSinatraHarness,
  defaultFiles,
  frameDocument,
  matchPath,
  matchRailsRoute,
  parseRailsRoutes,
  parseSinatraRoutes,
  projectFor,
  routeSummary
} from './framework-preview.js';

const params = new URLSearchParams(location.search);
const lesson = params.get('lesson');
const frameworkFromUrl = params.get('framework');
const storageKey = framework => `codefield.weblab.${framework}.v1`;
const projectVersion = 2;

const state = {
  framework: frameworkFromUrl === 'sinatra' ? 'sinatra' : 'rails',
  files: {},
  currentFile: '',
  books: null,
  deletedFiles: [],
  editor: null,
  path: '/',
  method: 'GET',
  history: [],
  historyIndex: -1,
  busy: false,
  saveTimers: {}
};

const $ = selector => document.querySelector(selector);
const frame = $('#preview-frame');
const address = $('#address');
const log = $('#request-log');
const status = $('#preview-status');
const runButton = $('#run-preview');
const editorHost = $('#app-editor');
const fileTabs = $('#file-tabs');
const fileDialog = $('#file-dialog');
const fileForm = $('#file-dialog-form');
const fileDialogTitle = $('#file-dialog-title');
const fileDialogCopy = $('#file-dialog-copy');
const fileDialogField = $('#file-dialog-field');
const fileDialogInput = $('#file-dialog-input');
const fileDialogHelp = $('#file-dialog-help');
const fileDialogError = $('#file-dialog-error');
const fileDialogSubmit = $('#file-dialog-submit');
const flowTrack = $('#flow-track');
const flowSummary = $('#flow-summary');
let fileDialogMode = 'create';

function setStatus(label, kind = '') {
  status.textContent = label;
  status.className = 'weblab-status' + (kind ? ` is-${kind}` : '');
}

function setMobileTab(tab) {
  document.body.dataset.weblabTab = tab;
  for (const button of document.querySelectorAll('[data-weblab-tab]')) {
    button.setAttribute('aria-selected', String(button.dataset.weblabTab === tab));
  }
}

function markBusy(busy) {
  state.busy = busy;
  runButton.disabled = busy;
  runButton.textContent = busy ? 'Running…' : '▶  Preview';
  for (const button of document.querySelectorAll('[data-framework], #reset-project')) {
    button.disabled = busy;
  }
}

function loadSaved(framework) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(framework)) || 'null');
    if (!saved || typeof saved !== 'object' || !saved.files || typeof saved.files !== 'object') return null;
    if (!saved.files['app.rb'] && framework === 'sinatra') return null;
    if (!saved.files['config/routes.rb'] && framework === 'rails') return null;
    const deletedFiles = Array.isArray(saved.deletedFiles)
      ? saved.deletedFiles.filter(name => typeof name === 'string')
      : [];
    saved.deletedFiles = deletedFiles.filter(name => !Object.hasOwn(saved.files, name));
    // Keep older saved projects usable when a new starter file ships (for
    // example the Rails edit view). Existing edits and explicit deletions win.
    for (const [name, content] of Object.entries(defaultFiles(framework))) {
      if (!Object.hasOwn(saved.files, name) && !saved.deletedFiles.includes(name)) saved.files[name] = content;
    }
    // v2 removed a sandbox-blocked confirm() from the generated edit view.
    // Migrate only that known starter line; user edits are left alone.
    const editView = saved.files['app/views/books/edit.html.erb'];
    if ((saved.starterVersion || 1) < projectVersion && framework === 'rails' && editView?.includes(`onsubmit="return confirm('Delete this book?')"`)) {
      saved.files['app/views/books/edit.html.erb'] = editView.replace(` onsubmit="return confirm('Delete this book?')"`, '');
    }
    saved.starterVersion = projectVersion;
    return saved;
  } catch {
    return null;
  }
}

function persist(framework = state.framework, files = state.files, books = state.books, deletedFiles = state.deletedFiles) {
  // Capture the framework and its files now. A delayed write that reads live
  // state would save the new project under the old framework after a switch.
  clearTimeout(state.saveTimers[framework]);
  state.saveTimers[framework] = setTimeout(() => {
    try {
      localStorage.setItem(storageKey(framework), JSON.stringify({files, books, deletedFiles, starterVersion: projectVersion}));
    } catch { /* Storage may be unavailable; the lab still works. */ }
  }, 240);
}

function setFileOrder(files, framework) {
  const preferred = framework === 'rails'
    ? ['config/routes.rb', 'app/controllers/books_controller.rb']
    : ['app.rb'];
  return Object.keys(files).sort((left, right) => {
    const leftIndex = preferred.indexOf(left);
    const rightIndex = preferred.indexOf(right);
    if (leftIndex !== -1 || rightIndex !== -1) return (leftIndex === -1 ? 99 : leftIndex) - (rightIndex === -1 ? 99 : rightIndex);
    const leftErb = left.endsWith('.erb');
    const rightErb = right.endsWith('.erb');
    if (leftErb !== rightErb) return leftErb ? -1 : 1;
    return left.localeCompare(right);
  });
}

function fileKind(name) {
  if (name.endsWith('.erb')) return 'erb';
  if (name.includes('routes')) return 'routes';
  return 'ruby';
}

function renderTabs() {
  fileTabs.replaceChildren();
  for (const name of setFileOrder(state.files, state.framework)) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'weblab-tab';
    tab.dataset.file = name;
    tab.dataset.kind = fileKind(name);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(name === state.currentFile));
    const dot = document.createElement('i');
    dot.className = 'file-dot';
    dot.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = name.split('/').pop();
    label.title = name;
    tab.append(dot, label);
    tab.onclick = () => openFile(name);
    fileTabs.append(tab);
  }
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'weblab-tab weblab-tab-add';
  add.id = 'new-file';
  add.title = 'Add a file';
  add.setAttribute('aria-label', 'Add a file');
  add.textContent = '＋';
  add.onclick = openNewFileDialog;
  fileTabs.append(add);

  const rename = document.createElement('button');
  rename.type = 'button';
  rename.className = 'weblab-tab weblab-tab-rename';
  rename.title = state.currentFile === projectFor(state.framework).entry
    ? 'The entry file cannot be renamed'
    : 'Rename the current file';
  rename.setAttribute('aria-label', 'Rename the current file');
  rename.textContent = '✎';
  rename.disabled = state.currentFile === projectFor(state.framework).entry;
  rename.onclick = openRenameFileDialog;
  fileTabs.append(rename);

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'weblab-tab weblab-tab-remove';
  remove.title = 'Delete the current file';
  remove.setAttribute('aria-label', 'Delete the current file');
  remove.textContent = '−';
  remove.disabled = state.currentFile === projectFor(state.framework).entry || Object.keys(state.files).length <= 1;
  remove.onclick = openDeleteFileDialog;
  fileTabs.append(remove);
}

function normalizeFilePath(value) {
  return String(value || '').trim().replace(/^\.\//, '');
}

function filePathProblem(name) {
  if (!name) return 'Enter a project path.';
  if (name.length > 160) return 'Keep the project path under 160 characters.';
  if (name.includes('..')) return 'Project paths cannot contain “..”.';
  if (!/^[a-z0-9][a-z0-9_./-]*\.(?:rb|erb|html)$/i.test(name)) {
    return 'Use a path ending in .rb, .erb, or .html.';
  }
  if (state.framework === 'sinatra') {
    if (name !== 'app.rb' && !name.startsWith('views/')) {
      return 'Sinatra files live at app.rb or under views/.';
    }
  } else if (!/^(?:app|config|db)\//.test(name)) {
    return 'Rails files live under app/, config/, or db/.';
  }
  return '';
}

function suggestFilePath(base) {
  if (!Object.hasOwn(state.files, base)) return base;
  const dot = base.lastIndexOf('.');
  const stem = base.slice(0, dot);
  const extension = base.slice(dot);
  for (let index = 2; index < 100; index += 1) {
    const candidate = `${stem}-${index}${extension}`;
    if (!Object.hasOwn(state.files, candidate)) return candidate;
  }
  return base;
}

function setFileDialogError(message = '') {
  fileDialogError.textContent = message;
  fileDialogError.hidden = !message;
  fileDialogInput.setAttribute('aria-invalid', String(Boolean(message)));
}

function closeFileDialog() {
  if (fileDialog.open) fileDialog.close();
}

function openFileDialog(mode) {
  if (state.busy || !state.currentFile) return;
  const entry = projectFor(state.framework).entry;
  if (mode === 'rename' && state.currentFile === entry) return;
  if (mode === 'delete' && (state.currentFile === entry || Object.keys(state.files).length <= 1)) return;
  if (mode === 'create' && state.editor) state.files[state.currentFile] = state.editor.getValue();
  if (mode === 'rename' && state.editor) state.files[state.currentFile] = state.editor.getValue();
  fileDialogMode = mode;
  setFileDialogError();
  const deleting = mode === 'delete';
  const renaming = mode === 'rename';
  fileDialogField.hidden = deleting;
  fileDialogInput.disabled = deleting;
  fileDialogInput.required = !deleting;
  fileDialogInput.value = deleting
    ? ''
    : renaming
      ? state.currentFile
      : suggestFilePath(state.framework === 'rails' ? 'app/views/books/hello.html.erb' : 'views/hello.erb');
  fileDialogTitle.textContent = deleting ? 'Delete file' : renaming ? 'Rename file' : 'New file';
  fileDialogCopy.textContent = deleting
    ? `Delete ${state.currentFile} from this browser project? This cannot be undone.`
    : renaming
      ? 'Move this file to a new path. Its contents stay with it; route strings that name the old file are not rewritten.'
      : `Add a file to the ${state.framework === 'rails' ? 'Rails' : 'Sinatra'} project.`;
  fileDialogHelp.textContent = state.framework === 'rails'
    ? 'Use app/views/…, app/controllers/…, config/, or db/.'
    : 'Use app.rb or a path under views/, such as views/hello.erb.';
  fileDialogSubmit.textContent = deleting ? 'Delete file' : renaming ? 'Rename file' : 'Create file';
  fileDialogSubmit.classList.toggle('is-danger', deleting);
  fileDialogSubmit.classList.toggle('is-primary', !deleting);
  fileDialog.showModal();
  queueMicrotask(() => {
    if (deleting) {
      $('#file-dialog-cancel').focus();
    } else {
      fileDialogInput.focus();
      fileDialogInput.select();
    }
  });
}

function openNewFileDialog() {
  openFileDialog('create');
}

function openRenameFileDialog() {
  openFileDialog('rename');
}

function openDeleteFileDialog() {
  openFileDialog('delete');
}

function createFileAt(name) {
  state.deletedFiles = state.deletedFiles.filter(entry => entry !== name);
  state.files[name] = name.endsWith('.erb') || name.endsWith('.html')
    ? '<h1>New page</h1>\n<p>Edit this view, then preview the route that renders it.</p>'
    : name.endsWith('routes.rb')
      ? 'Rails.application.routes.draw do\n  # root "books#index"\nend'
      : '# New Ruby file\n';
  persist();
  closeFileDialog();
  openFile(name);
}

function renameCurrentFile(name) {
  const previous = state.currentFile;
  if (!previous || !Object.hasOwn(state.files, previous) || name === previous) {
    closeFileDialog();
    return;
  }
  state.files[name] = state.files[previous];
  delete state.files[previous];
  state.deletedFiles = state.deletedFiles.filter(entry => entry !== name);
  if (!state.deletedFiles.includes(previous)) state.deletedFiles.push(previous);
  state.currentFile = name;
  persist();
  closeFileDialog();
  renderTabs();
  renderRouteMap();
  mountEditor();
}

function deleteCurrentFile() {
  const name = state.currentFile;
  const entry = projectFor(state.framework).entry;
  if (!name || name === entry || Object.keys(state.files).length <= 1) {
    closeFileDialog();
    return;
  }
  if (!state.deletedFiles.includes(name)) state.deletedFiles.push(name);
  delete state.files[name];
  state.currentFile = state.files[entry] ? entry : Object.keys(state.files)[0];
  persist();
  closeFileDialog();
  renderTabs();
  renderRouteMap();
  mountEditor();
}

function renderRouteMap() {
  const routes = routeSummary(state.framework, state.files);
  $('#route-count').textContent = `${routes.length} ${routes.length === 1 ? 'route' : 'routes'}`;
  const list = $('#route-list');
  list.replaceChildren();
  const currentPath = normalizePath(state.path).path;
  const parsed = routes.map(route => {
    const [method, path] = route.split(' ');
    return {route, method, path};
  });
  const exact = parsed.some(route => route.method === state.method && route.path === currentPath);
  const matches = (pattern, path) => {
    const left = String(pattern).split('/');
    const right = String(path).split('/');
    return left.length === right.length && left.every((part, index) => part.startsWith(':') || part === right[index]);
  };
  for (const route of routes) {
    const code = document.createElement('code');
    code.className = 'weblab-route';
    code.textContent = route;
    const [method, path] = route.split(' ');
    if (method === state.method && (path === currentPath || (!exact && matches(path, currentPath)))) {
      code.classList.add('is-match');
    }
    list.append(code);
  }
}

function requestFlow(method, path) {
  const verb = String(method || 'GET').toUpperCase();
  const target = normalizePath(path).path;
  if (state.framework === 'rails') {
    const routes = parseRailsRoutes(state.files['config/routes.rb'] || '');
    const matched = matchRailsRoute(routes, verb, target);
    if (!matched) {
      return {verb, path: target, routeLabel: `No route for ${verb} ${target}`, controller: 'Not dispatched', viewLabel: 'Not rendered', viewReady: false, ok: false};
    }
    const controller = matched.route.controller || 'books';
    const action = matched.route.action || 'index';
    const candidates = [
      `app/views/${controller}/${action}.html.erb`,
      `app/views/${controller}/${action}.erb`,
      `app/views/${controller}/${action}.html`
    ];
    const view = candidates.find(name => Object.hasOwn(state.files, name)) || candidates[0];
    return {
      verb,
      path: target,
      routeLabel: `${matched.route.method} ${matched.route.path}`,
      controller: `${controller}#${action}`,
      viewLabel: Object.hasOwn(state.files, view) ? view : `Missing view: ${view}`,
      viewReady: Object.hasOwn(state.files, view),
      ok: true
    };
  }
  const routes = parseSinatraRoutes(state.files['app.rb'] || '');
  const matched = routes.find(route => route.method === verb && matchPath(route.path, target));
  if (!matched) {
    return {verb, path: target, routeLabel: `No route for ${verb} ${target}`, controller: 'Not dispatched', viewLabel: 'Not rendered', viewReady: false, ok: false};
  }
  return {
    verb,
    path: target,
    routeLabel: `${matched.method} ${matched.path}`,
    controller: 'app.rb route block',
    viewLabel: 'ERB template',
    viewReady: true,
    ok: true
  };
}

function flowStages(flow, response = null, phase = 'done') {
  const stages = [
    {key: 'browser', label: 'Browser', value: `${flow.verb} ${flow.path}`},
    {key: 'route', label: 'Route', value: flow.routeLabel},
    {key: 'controller', label: 'Controller', value: flow.controller},
    {key: 'view', label: 'View', value: flow.viewLabel}
  ];
  if (phase === 'running') {
    return stages.map((stage, index) => ({...stage, state: index === 0 ? 'done' : index === 1 ? 'active' : 'idle'}));
  }
  if (!response) return stages.map(stage => ({...stage, state: 'idle'}));
  const ok = Number(response.status) < 400;
  const redirected = Boolean(response.redirect);
  return stages.map((stage, index) => {
    if (index === 0) return {...stage, state: 'done'};
    if (!flow.ok) return {...stage, state: index === 1 ? 'miss' : 'skip'};
    if (index === 1) return {...stage, state: 'done'};
    if (index === 2) return {...stage, state: ok ? 'done' : 'miss'};
    return {
      ...stage,
      value: redirected ? `Redirect → ${response.redirect}` : stage.value,
      state: redirected ? 'done' : ok ? (flow.viewReady ? 'done' : 'miss') : 'skip'
    };
  });
}

function renderFlow(flow, response = null, phase = 'done') {
  if (!flowTrack) return;
  const stages = flowStages(flow, response, phase);
  if (flowSummary) {
    const suffix = response ? ` · ${response.status}` : phase === 'running' ? ' · running' : ' · waiting';
    flowSummary.textContent = `${flow.verb} ${flow.path}${suffix}`;
  }
  for (const stage of stages) {
    const row = flowTrack.querySelector(`[data-stage="${stage.key}"]`);
    if (!row) continue;
    row.dataset.state = stage.state;
    const value = row.querySelector('small');
    if (value) value.textContent = stage.value;
    if (stage.state === 'active') row.setAttribute('aria-current', 'step');
    else row.removeAttribute('aria-current');
  }
}

function mountEditor() {
  state.editor?.destroy();
  editorHost.replaceChildren();
  const source = state.files[state.currentFile] ?? '';
  state.editor = createEditor(editorHost, {ctrlEnter:'run',
    language: 'ruby',
    surface: 'popout',
    value: source,
    label: `Edit ${state.currentFile}`,
    autoIndent: true,
    formatOnEnter: true,
    onChange: value => {
      state.files[state.currentFile] = value;
      persist();
      if (state.currentFile === 'app.rb' || state.currentFile === 'config/routes.rb') {
        renderRouteMap();
      }
    }
  });
  state.editor.focus?.();
}

function openFile(name) {
  if (!Object.hasOwn(state.files, name)) return;
  if (state.editor) state.files[state.currentFile] = state.editor.getValue();
  state.currentFile = name;
  renderTabs();
  mountEditor();
  renderRouteMap();
}

function updateProjectChrome() {
  const project = projectFor(state.framework);
  $('#project-title').textContent = project.title;
  $('#weblab-subtitle').textContent = project.description + ' Everything executes in this browser.';
  $('#framework-badge').textContent = state.framework.toUpperCase();
  for (const button of document.querySelectorAll('[data-framework]')) {
    button.setAttribute('aria-pressed', String(button.dataset.framework === state.framework));
  }
  const subtitle = state.framework === 'sinatra'
    ? 'Sinatra routes, params, and ERB execute in Ruby WASM. This is a learning runtime, not a production server.'
    : 'A Rails-shaped route, controller, view, and in-memory model. This is a learning runtime, not a production server.';
  $('#editor-hint').textContent = subtitle + ' Press Preview to make a request.';
}

function switchFramework(framework) {
  if (framework === state.framework || state.busy) return;
  if (state.editor) state.files[state.currentFile] = state.editor.getValue();
  persist(state.framework, state.files, state.books, state.deletedFiles);
  state.framework = framework;
  const saved = loadSaved(framework);
  state.files = saved?.files || defaultFiles(framework);
  state.books = saved?.books || null;
  state.deletedFiles = Array.isArray(saved?.deletedFiles) ? saved.deletedFiles : [];
  state.currentFile = state.files[projectFor(framework).entry] ? projectFor(framework).entry : Object.keys(state.files)[0];
  state.path = '/';
  state.method = 'GET';
  state.history = [];
  state.historyIndex = -1;
  // Keep the deep link shareable/reloadable after a switch.
  try {
    const url = new URL(location.href);
    url.searchParams.set('framework', framework);
    history.replaceState(null, '', url);
  } catch { /* A file:// URL may not support search params; state still works. */ }
  updateProjectChrome();
  renderTabs();
  renderRouteMap();
  mountEditor();
  preview({path: '/', method: 'GET', record: true});
}

function normalizePath(input, base = state.path) {
  const raw = String(input || '').trim() || '/';
  try {
    const url = new URL(raw, `http://preview.local${base.startsWith('/') ? base : '/' + base}`);
    const query = {};
    for (const [key, value] of url.searchParams) query[key] = value;
    return {path: url.pathname, search: url.search, query};
  } catch {
    return {path: raw.split('?')[0] || '/', search: raw.includes('?') ? '?' + raw.split('?').slice(1).join('?') : '', query: {}};
  }
}

function parseForm(entries = []) {
  const root = {};
  for (const [rawKey, value] of entries) {
    const keys = String(rawKey).replace(/\]/g, '').split('[').filter(Boolean);
    if (!keys.length) continue;
    let cursor = root;
    for (let index = 0; index < keys.length; index += 1) {
      const key = keys[index];
      if (index === keys.length - 1) {
        cursor[key] = String(value);
      } else {
        cursor = cursor[key] ||= {};
      }
    }
  }
  return root;
}

function pathWithQuery(path, query) {
  const search = new URLSearchParams(query || {}).toString();
  return search ? `${path}?${search}` : path;
}

function addLog(method, path, response, flow, duration = 0) {
  const empty = log.querySelector('.muted');
  if (empty) empty.remove();
  const request = flow || requestFlow(method, path);
  const entry = document.createElement('article');
  entry.className = 'log-entry';
  const row = document.createElement('div');
  row.className = 'log-row' + (response.status >= 500 || !response.status ? ' is-error' : '');
  const code = document.createElement('strong');
  code.textContent = String(response.status || 'ERR');
  const line = document.createElement('span');
  line.textContent = `${method} ${path} · ${request.routeLabel}`;
  const time = document.createElement('time');
  time.textContent = `${Math.max(1, Math.round(duration || 0))} ms`;
  row.append(code, line, time);
  const timeline = document.createElement('div');
  timeline.className = 'log-timeline';
  for (const stage of flowStages(request, response)) {
    const step = document.createElement('span');
    step.className = 'log-step';
    step.dataset.state = stage.state;
    step.textContent = `${stage.label}: ${stage.value}`;
    step.title = step.textContent;
    timeline.append(step);
  }
  entry.append(row, timeline);
  if (response.error) {
    const detail = document.createElement('div');
    detail.className = 'log-detail';
    detail.textContent = response.error;
    entry.append(detail);
  }
  log.append(entry);
  while (log.children.length > 18) log.firstElementChild.remove();
  log.scrollTop = log.scrollHeight;
}

async function request(path, method, body = {}) {
  // A path arriving from the address bar or a form can include a query string
  // that is not part of the route pattern. Keep it in params, not in the path.
  const target = normalizePath(path);
  const code = state.framework === 'sinatra'
    ? buildSinatraHarness({files: state.files, request: {method, path: target.path, query: target.query, body}})
    : buildRailsHarness({files: state.files, request: {method, path: target.path, query: target.query, body}, books: state.books});
  const result = await runProgram('ruby', code);
  if (!result.ok) {
    return {
      status: 0,
      body: `<h1>Preview did not start</h1><pre>${escapeHtml(result.error || 'Ruby could not run this app.')}</pre>`,
      error: result.error || 'Ruby could not run this app.'
    };
  }
  const output = String(result.output || '').trim();
  try {
    return JSON.parse(output);
  } catch {
    return {
      status: 0,
      body: `<h1>Preview output was not a response</h1><pre>${escapeHtml(output || result.error || 'No output.')}</pre>`,
      error: output || result.error || 'No preview output.'
    };
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function showResponse(response, path, method, duration = 0) {
  const flow = requestFlow(method, path);
  const started = performance.now();
  frame.srcdoc = frameDocument(response.body || '', path);
  address.value = path;
  const latency = duration || Math.max(1, performance.now() - started);
  $('#preview-latency').textContent = `${Math.max(1, Math.round(latency))}ms`;
  addLog(method, path, response, flow, latency);
  renderFlow(flow, response);
  const statusCode = Number(response.status);
  setStatus(
    statusCode ? String(statusCode) : 'ERROR',
    statusCode >= 500 || !statusCode ? 'error' : statusCode >= 400 ? 'warning' : ''
  );
  if (response.books) {
    state.books = response.books;
    persist(state.framework, state.files, state.books);
  }
  if (response.error || response.status >= 400) setMobileTab('preview');
}

async function preview({path = state.path, method = 'GET', body = {}, record = true, redirects = 0, reveal = false} = {}) {
  if (state.busy) return;
  const target = normalizePath(path);
  const requestPath = target.path + target.search;
  markBusy(true);
  setStatus('RUNNING', 'running');
  renderFlow(requestFlow(method, requestPath), null, 'running');
  const startedAt = performance.now();
  try {
    const response = await request(requestPath, method, body);
    showResponse(response, requestPath, method, performance.now() - startedAt);
    if (response.redirect && redirects < 4) {
      const next = normalizePath(response.redirect);
      markBusy(false);
      await preview({path: next.path + next.search, method: 'GET', record, redirects: redirects + 1, reveal});
      return;
    }
    state.path = requestPath;
    state.method = method;
    if (record && !response.redirect) {
      const current = state.history[state.historyIndex];
      if (!current || current.path !== requestPath || current.method !== method) {
        state.history = state.history.slice(0, state.historyIndex + 1);
        state.history.push({path: requestPath, method, body});
        state.historyIndex = state.history.length - 1;
      }
    }
    renderRouteMap();
    updateHistoryButtons();
    if (response.error || response.status >= 400 || reveal) {
      setMobileTab('preview');
    }
  } catch (error) {
    showResponse({
      status: 0,
      body: `<h1>Preview error</h1><pre>${escapeHtml(error?.message || error)}</pre>`,
      error: String(error?.message || error)
    }, requestPath, method, performance.now() - startedAt);
    setMobileTab('preview');
  } finally {
    markBusy(false);
  }
}

function updateHistoryButtons() {
  $('#preview-back').disabled = state.historyIndex <= 0;
}

function goBack() {
  if (state.historyIndex <= 0) return;
  state.historyIndex -= 1;
  const previous = state.history[state.historyIndex];
  preview({path: previous.path, method: previous.method, body: previous.body || {}, record: false});
  updateHistoryButtons();
}

function resetProject() {
  if (state.busy) return;
  const project = projectFor(state.framework);
  state.files = defaultFiles(state.framework);
  state.books = null;
  state.deletedFiles = [];
  state.currentFile = project.entry;
  state.path = '/';
  state.method = 'GET';
  state.history = [];
  state.historyIndex = -1;
  clearTimeout(state.saveTimers[state.framework]);
  try { localStorage.removeItem(storageKey(state.framework)); } catch { /* ignore */ }
  renderTabs();
  renderRouteMap();
  mountEditor();
  preview({path: '/', method: 'GET', record: true});
}

function boot() {
  const project = projectFor(state.framework);
  const saved = loadSaved(state.framework);
  state.files = saved?.files || defaultFiles(state.framework);
  state.books = saved?.books || null;
  state.deletedFiles = Array.isArray(saved?.deletedFiles) ? saved.deletedFiles : [];
  state.currentFile = state.files[project.entry] ? project.entry : Object.keys(state.files)[0];
  state.path = '/';
  state.method = 'GET';
  state.history = [{path: '/', method: 'GET', body: {}}];
  state.historyIndex = 0;
  document.body.dataset.weblabTab = 'code';
  if (lesson) {
    const link = $('#lesson-return');
    link.hidden = false;
    link.href = `./learn.html?lesson=${encodeURIComponent(lesson)}`;
  } else {
    $('#lesson-return').hidden = true;
  }
  updateProjectChrome();
  renderTabs();
  renderRouteMap();
  mountEditor();
  updateHistoryButtons();
  preview({path: '/', method: 'GET', record: false});
}

// The preview is sandboxed without same-origin access, so links and forms talk
// to the lab through messages rather than direct DOM access.
window.addEventListener('message', event => {
  if (event.source !== frame.contentWindow) return;
  const data = event.data || {};
  if (data.type === 'codefield:web-navigate') {
    const next = normalizePath(data.path);
    preview({path: next.path + next.search, method: 'GET', record: true, reveal: true});
    return;
  }
  if (data.type === 'codefield:web-submit') {
    const next = normalizePath(data.path);
    const method = String(data.method || 'GET').toUpperCase();
    const body = parseForm(data.data || []);
    if (method === 'GET') {
      const query = Object.fromEntries((data.data || []).map(([key, value]) => [key, String(value)]));
      preview({path: pathWithQuery(next.path, query), method: 'GET', record: true, reveal: true});
    } else {
      preview({path: next.path + next.search, method, body, record: true, reveal: true});
    }
  }
});

$('#address-form').addEventListener('submit', event => {
  event.preventDefault();
  const next = normalizePath(address.value);
  preview({path: next.path + next.search, method: 'GET', record: true, reveal: true});
});

runButton.addEventListener('click', () => {
  const target = address.value || state.path;
  preview({path: normalizePath(target).path + normalizePath(target).search, method: 'GET', record: true, reveal: true});
});

$('#preview-reload').addEventListener('click', () => {
  preview({path: state.path, method: state.method, record: false});
});

$('#preview-back').addEventListener('click', goBack);

$('#reset-project').addEventListener('click', () => {
  resetProject();
});

$('#clear-log').addEventListener('click', () => {
  log.replaceChildren(Object.assign(document.createElement('p'), {className: 'muted', textContent: 'Waiting for the next request.'}));
});

for (const button of document.querySelectorAll('[data-framework]')) {
  button.addEventListener('click', () => switchFramework(button.dataset.framework));
}

for (const button of document.querySelectorAll('[data-weblab-tab]')) {
  button.addEventListener('click', () => setMobileTab(button.dataset.weblabTab));
}

fileForm.addEventListener('submit', event => {
  event.preventDefault();
  if (fileDialogMode === 'delete') {
    deleteCurrentFile();
    return;
  }
  const name = normalizeFilePath(fileDialogInput.value);
  const problem = filePathProblem(name);
  if (problem) {
    setFileDialogError(problem);
    fileDialogInput.focus();
    return;
  }
  if (fileDialogMode === 'rename' && name === state.currentFile) {
    closeFileDialog();
    return;
  }
  if (fileDialogMode === 'rename' && Object.hasOwn(state.files, name)) {
    setFileDialogError('A file already exists at that path.');
    fileDialogInput.focus();
    return;
  }
  if (fileDialogMode === 'create' && Object.hasOwn(state.files, name)) {
    closeFileDialog();
    openFile(name);
    return;
  }
  if (fileDialogMode === 'create') createFileAt(name);
  else renameCurrentFile(name);
});

$('#file-dialog-close').addEventListener('click', closeFileDialog);
$('#file-dialog-cancel').addEventListener('click', closeFileDialog);
fileDialogInput.addEventListener('input', () => {
  if (!fileDialogError.hidden) setFileDialogError();
});
fileDialog.addEventListener('close', () => {
  setFileDialogError();
  fileDialogInput.value = '';
});
fileDialog.addEventListener('click', event => {
  if (event.target === fileDialog) closeFileDialog();
});

editorHost.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    runButton.click();
  }
});

boot();
