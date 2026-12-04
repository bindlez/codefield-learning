import {createEditor} from './workspace-editor.js';
import {markdownToText, renderMarkdown} from './markdown.js';
import {
  createFile,
  createFolder,
  createProblemWorkspace,
  deleteEntry,
  descendants,
  duplicateEntry,
  ensureFolder,
  entriesFor,
  exportLibrary,
  extensionFor,
  findByPath,
  findEntry,
  hasExtension,
  importLibrary,
  isDescendant,
  languageFromFileName,
  LANGUAGE_EXTENSIONS,
  languageName,
  listProblems,
  loadLibrary,
  moveEntry,
  pathFor,
  pathSegments,
  prettyProblemName,
  renameEntry,
  restoreVersion,
  safeSlug,
  saveLibrary,
  saveVersion,
  searchLibrary
} from './workspace-library.js';

const $ = selector => document.querySelector(selector);
const treeEl = $('#file-tree');
const tabsEl = $('#file-tabs');
const breadcrumbEl = $('#file-breadcrumb');
const editorHost = $('#file-editor');
const emptyEl = $('#file-empty');
const metaEl = $('#file-meta');
const historyEl = $('#file-history');
const versionsEl = $('#file-versions');
const statusEl = $('#file-status');
const saveStateEl = $('#save-state');
const searchEl = $('#file-search');
const scopeEl = $('#file-scope');
const dialogEl = $('#file-dialog');
const notesListEl = $('#notes-recent');
const previewButton = $('#file-preview');
const previewEl = $('#file-preview-pane');

const languageOptions = Object.entries(LANGUAGE_EXTENSIONS)
  .filter(([language]) => !['markdown', 'json', 'text'].includes(language))
  .map(([value]) => ({value, label: languageName(value)}))
  .concat([{value: 'markdown', label: 'Markdown'}, {value: 'text', label: 'Plain text'}]);

let library = loadLibrary();
let expanded = new Set(library.ui.expandedFolderIds || []);
let tabs = [...(library.ui.openTabIds || [])];
let activeId = library.ui.activeFileId || '';
let selectedId = activeId;
let editor = null;
let mountedId = '';
let saveTimer = 0;
let dirty = false;
let query = '';
let scope = 'all';
let previewing = false;
let draggedId = '';
let notesSignature = '';

function setStatus(text, state = '') {
  statusEl.textContent = text;
  if (state) statusEl.dataset.state = state;
  else delete statusEl.dataset.state;
}

function setSaveState(text) {
  saveStateEl.textContent = text;
}

function validFile(id) {
  const entry = findEntry(library, id);
  return entry?.type === 'file' ? entry : null;
}

function validEntry(id) {
  return findEntry(library, id);
}

function isNoteEntry(entry) {
  return entry?.type === 'file' && (entry.kind === 'note' || entry.language === 'markdown');
}

function noteLabel(file) {
  const heading = String(file.code || '').match(/^#{1,6}\s+(.+)$/m)?.[1]?.trim();
  return heading || file.name.replace(/\.md$/i, '') || 'Untitled note';
}

function noteSnippet(file) {
  const body = String(file.code || '').replace(/^#{1,6}\s+.+$/m, '').trim();
  const text = markdownToText(body).replace(/^#+\s*/, '').trim();
  return text ? text.slice(0, 96) : 'Empty note — start writing';
}

function renderNotes() {
  const notes = library.entries
    .filter(isNoteEntry)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, 4);
  const signature = ['notes', activeId, ...notes.map(note => `${note.id}:${note.parentId}:${note.name}:${note.updatedAt}:${noteLabel(note)}:${noteSnippet(note)}`)].join('|');
  if (signature === notesSignature) return;
  notesSignature = signature;
  notesListEl.replaceChildren();
  if (!notes.length) {
    const empty = document.createElement('p');
    empty.className = 'files-notes-empty';
    empty.textContent = 'No notes yet. Start with a thought, a question, or the thing you want to remember.';
    notesListEl.append(empty);
    return;
  }
  for (const note of notes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'files-note-link';
    button.setAttribute('aria-current', String(note.id === activeId));
    button.title = pathFor(library, note.id);
    const title = document.createElement('strong');
    title.textContent = noteLabel(note);
    const snippet = document.createElement('small');
    snippet.textContent = noteSnippet(note);
    button.append(title, snippet);
    button.onclick = () => openFile(note.id, {focus: true});
    notesListEl.append(button);
  }
}

function syncPreviewControls() {
  const file = validFile(activeId);
  if (!file) {
    previewButton.hidden = true;
    previewEl.hidden = true;
    previewing = false;
    return;
  }
  const canPreview = file.language === 'markdown';
  previewButton.hidden = !canPreview;
  previewButton.disabled = !canPreview;
  if (!canPreview) previewing = false;
  if (previewing) {
    previewEl.innerHTML = renderMarkdown(file.code || '');
    previewEl.hidden = false;
    editorHost.hidden = true;
    previewButton.textContent = 'Edit';
    previewButton.setAttribute('aria-pressed', 'true');
  } else {
    previewEl.hidden = true;
    editorHost.hidden = !editor;
    previewButton.textContent = 'Preview';
    previewButton.setAttribute('aria-pressed', 'false');
  }
}

function expandAncestors(id) {
  let entry = findEntry(library, id);
  while (entry && entry.parentId !== 'root') {
    expanded.add(entry.parentId);
    entry = findEntry(library, entry.parentId);
  }
}

function ensureWelcome() {
  if (!library.entries.length) {
    const file = createFile(library, {
      name: 'welcome.md',
      language: 'markdown',
      code: `# Welcome to Files

This is one local library for every language you work in.

- Use the Explorer to make folders and files.
- Use **New problem folder** for LeetCode work.
- Each problem gets one folder, one file per language, and a version trail.
- The same library powers Practice, the compact **Files** dialog, and the LeetCode extension.

Start by renaming this file, creating a folder, or adding a problem.`
    });
    activeId = file.id;
    tabs = [file.id];
    selectedId = file.id;
  }
  // A shared ?file= URL wins over the last tab. It accepts an entry id or a
  // readable path so links stay useful without exposing storage internals.
  const requested = new URLSearchParams(location.search).get('file');
  const requestedEntry = requested ? findEntry(library, requested) || findByPath(library, requested) : null;
  if (requestedEntry?.type === 'file') { activeId = requestedEntry.id; selectedId = activeId; }
  if (!validFile(activeId)) activeId = library.entries.find(entry => entry.type === 'file')?.id || '';
  tabs = [...new Set(tabs.filter(id => validFile(id)))].slice(0, 12);
  if (activeId && !tabs.includes(activeId)) tabs.unshift(activeId);
  if (!validEntry(selectedId)) selectedId = activeId || library.entries[0]?.id || '';
  if (activeId) expandAncestors(activeId);
}

function persist() {
  library.ui = {
    activeFileId: activeId || '',
    openTabIds: tabs.slice(0, 12),
    expandedFolderIds: [...expanded].filter(id => findEntry(library, id)?.type === 'folder').slice(0, 200)
  };
  if (saveLibrary(library)) return true;
  setStatus('Browser storage is full or unavailable. Export the library before closing.', 'error');
  setSaveState('Not saved');
  return false;
}

function syncUrl() {
  const url = new URL(location.href);
  if (activeId && validFile(activeId)) url.searchParams.set('file', activeId);
  else url.searchParams.delete('file');
  history.replaceState(null, '', url);
}

function scheduleSave() {
  dirty = true;
  setSaveState('Saving…');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushEditor, 550);
}

function flushEditor() {
  clearTimeout(saveTimer);
  const file = validFile(activeId);
  if (!editor || !file) return true;
  if (file.code !== editor.getValue()) {
    file.code = editor.getValue();
    file.updatedAt = new Date().toISOString();
    library.updatedAt = file.updatedAt;
  }
  const saved = persist();
  dirty = false;
  if (saved) {
    setSaveState('Saved locally');
    setStatus('Saved locally', 'success');
    renderNotes();
  }
  return saved;
}

function renderTabs() {
  tabsEl.replaceChildren();
  const open = tabs.map(id => validFile(id)).filter(Boolean);
  if (!open.length) {
    const empty = document.createElement('span');
    empty.className = 'file-tabs-empty';
    empty.textContent = 'No files open';
    tabsEl.append(empty);
    return;
  }
  for (const file of open) {
    const tab = document.createElement('div');
    tab.className = 'file-tab' + (file.id === activeId ? ' is-active' : '');
    tab.setAttribute('role', 'presentation');
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'file-tab-open';
    openButton.textContent = file.name;
    openButton.title = pathFor(library, file.id);
    openButton.setAttribute('role', 'tab');
    openButton.setAttribute('aria-selected', String(file.id === activeId));
    openButton.onclick = () => openFile(file.id);
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'file-tab-close';
    closeButton.textContent = '✕';
    closeButton.setAttribute('aria-label', `Close ${file.name}`);
    closeButton.onclick = event => {
      event.stopPropagation();
      closeTab(file.id);
    };
    tab.append(openButton, closeButton);
    tabsEl.append(tab);
  }
}

function fileCountInFolder(id) {
  return descendants(library, id).filter(entry => entry.type === 'file').length;
}

function visibleIds() {
  const searchScope = scope === 'problems' ? 'problems' : scope === 'files' ? 'files' : 'all';
  const visible = searchLibrary(library, query, searchScope);
  if (scope === 'notes') {
    const needle = query.trim().toLowerCase();
    if (needle) {
      for (const note of library.entries.filter(isNoteEntry)) {
        if (`${noteLabel(note)}\n${note.code || ''}`.toLowerCase().includes(needle)) visible.add(note.id);
      }
    }
    for (const id of [...visible]) {
      const entry = findEntry(library, id);
      const hasNote = entry?.type === 'file'
        ? isNoteEntry(entry)
        : entry?.type === 'folder' && descendants(library, id).some(child => isNoteEntry(child) && visible.has(child.id));
      if (!hasNote) visible.delete(id);
    }
  }
  for (const id of [...visible]) {
    let entry = findEntry(library, id);
    while (entry && entry.parentId !== 'root') {
      visible.add(entry.parentId);
      entry = findEntry(library, entry.parentId);
    }
  }
  return visible;
}

function renderTree() {
  treeEl.replaceChildren();
  const visible = visibleIds();
  const subtreeCache = new Map();
  const hasVisibleSubtree = id => {
    if (subtreeCache.has(id)) return subtreeCache.get(id);
    let found = false;
    for (const child of entriesFor(library, id)) {
      if (visible.has(child.id) || (child.type === 'folder' && hasVisibleSubtree(child.id))) {
        found = true;
        break;
      }
    }
    subtreeCache.set(id, found);
    return found;
  };

  const walk = (parentId, depth) => {
    for (const entry of entriesFor(library, parentId)) {
      const show = visible.has(entry.id) || (entry.type === 'folder' && hasVisibleSubtree(entry.id));
      if (!show) continue;
      treeEl.append(nodeFor(entry, depth, hasVisibleSubtree));
      const isOpen = entry.type === 'folder' && (Boolean(query) || scope === 'notes' || expanded.has(entry.id));
      if (isOpen) walk(entry.id, depth + 1);
    }
  };

  if (library.entries.length && [...visible].length) {
    walk('root', 0);
  }
  if (!treeEl.children.length) {
    const empty = document.createElement('p');
    empty.className = 'file-tree-empty';
    empty.textContent = query || scope !== 'all'
      ? 'No files match this search and filter.'
      : 'No files yet. Create a file or problem folder to begin.';
    treeEl.append(empty);
  }
  updateToolbar();
  renderBreadcrumb();
  renderNotes();
}

const INTERNAL_DRAG = 'application/x-codefield-entry';

function hasInternalDrag(event) {
  return [...(event.dataTransfer?.types || [])].includes(INTERNAL_DRAG);
}

function hasFileDrag(event) {
  return [...(event.dataTransfer?.types || [])].includes('Files');
}

function draggedEntryId(event) {
  return draggedId || event.dataTransfer?.getData(INTERNAL_DRAG) || '';
}

function canMoveInto(id, parentId) {
  const entry = findEntry(library, id);
  if (!entry) return false;
  if (parentId === entry.id) return false;
  if (parentId !== 'root' && findEntry(library, parentId)?.type !== 'folder') return false;
  if (entry.type === 'folder' && isDescendant(library, entry.id, parentId)) return false;
  return true;
}

function beginEntryDrag(event, entry, node) {
  draggedId = entry.id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(INTERNAL_DRAG, entry.id);
    event.dataTransfer.setData('text/plain', pathFor(library, entry.id));
  }
  node.classList.add('is-dragging');
  setStatus(`Move ${entry.name} onto a folder`);
}

function endEntryDrag() {
  draggedId = '';
  treeEl.classList.remove('is-drop-target');
  treeEl.querySelectorAll('.is-dragging, .is-drop-target, .is-drop-blocked').forEach(node => {
    node.classList.remove('is-dragging', 'is-drop-target', 'is-drop-blocked');
  });
}

function handleNodeDragOver(event, node, parentId) {
  const internal = hasInternalDrag(event);
  const files = hasFileDrag(event);
  if (!internal && !files) return;
  const allowed = !internal || canMoveInto(draggedEntryId(event), parentId);
  treeEl.classList.remove('is-drop-target');
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = allowed ? (internal ? 'move' : 'copy') : 'none';
  node.classList.toggle('is-drop-target', allowed);
  node.classList.toggle('is-drop-blocked', !allowed);
}

function moveInto(id, parentId) {
  const entry = findEntry(library, id);
  if (!entry) return;
  if (entry.parentId === parentId) {
    setStatus(`${entry.name} is already in ${parentId === 'root' ? 'the library root' : pathFor(library, parentId)}.`);
    return;
  }
  try {
    moveEntry(library, id, parentId);
    if (parentId !== 'root') expanded.add(parentId);
    selectedId = id;
    persist();
    renderAll();
    const moved = findEntry(library, id) || entry;
    setStatus(`Moved ${moved.name} to ${parentId === 'root' ? 'the library root' : pathFor(library, moved.parentId)}.`, 'success');
  } catch (error) {
    setStatus(error?.message || 'That file could not be moved.', 'error');
  }
}

async function dropInto(event, parentId) {
  event.preventDefault();
  event.stopPropagation();
  const internalId = draggedEntryId(event);
  const files = [...(event.dataTransfer?.files || [])];
  endEntryDrag();
  if (internalId) {
    moveInto(internalId, parentId);
    return;
  }
  if (files.length) {
    try {
      await handleImport(files, parentId);
    } catch (error) {
      setStatus(error?.message || 'Those files could not be imported.', 'error');
    }
  }
}

function nodeFor(entry, depth, hasVisibleSubtree) {
  const node = document.createElement('div');
  node.className = 'file-node' +
    (entry.id === selectedId ? ' is-selected' : '') +
    (entry.id === activeId ? ' is-active' : '') +
    (entry.problem ? ' is-problem' : '');
  node.style.setProperty('--depth', depth);
  node.style.paddingLeft = `${5 + depth * 15}px`;
  node.dataset.id = entry.id;
  node.setAttribute('role', 'treeitem');
  node.setAttribute('aria-level', String(depth + 1));
  node.draggable = true;
  node.title = 'Drag to move ' + entry.name;
  node.addEventListener('dragstart', event => beginEntryDrag(event, entry, node));
  node.addEventListener('dragend', endEntryDrag);
  const dropParent = entry.type === 'folder' ? entry.id : entry.parentId;
  node.addEventListener('dragover', event => handleNodeDragOver(event, node, dropParent));
  node.addEventListener('dragleave', event => {
    if (!node.contains(event.relatedTarget)) node.classList.remove('is-drop-target', 'is-drop-blocked');
  });
  node.addEventListener('drop', event => dropInto(event, dropParent));

  if (entry.type === 'folder') {
    const isOpen = Boolean(query) || expanded.has(entry.id);
    node.setAttribute('aria-expanded', String(isOpen));
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'file-node-toggle';
    toggle.textContent = isOpen ? '▾' : '▸';
    toggle.setAttribute('aria-label', `${isOpen ? 'Collapse' : 'Expand'} ${entry.name}`);
    toggle.onclick = event => {
      event.stopPropagation();
      if (expanded.has(entry.id)) expanded.delete(entry.id);
      else expanded.add(entry.id);
      persist();
      renderTree();
    };
    const icon = document.createElement('span');
    icon.className = 'file-node-icon';
    icon.textContent = '▱';
    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'file-node-main';
    const name = document.createElement('span');
    name.className = 'file-node-name';
    name.textContent = entry.name;
    main.append(name);
    if (entry.problem) {
      const problem = document.createElement('span');
      problem.className = 'file-node-problem';
      problem.textContent = entry.problem.title;
      problem.title = entry.problem.title;
      main.append(problem);
    }
    const count = document.createElement('span');
    count.className = 'file-node-count';
    count.textContent = String(fileCountInFolder(entry.id));
    count.title = `${count.textContent} files`;
    main.append(count);
    main.onclick = () => {
      selectedId = entry.id;
      if (expanded.has(entry.id)) expanded.delete(entry.id);
      else expanded.add(entry.id);
      persist();
      renderTree();
    };
    node.append(toggle, icon, main);
    return node;
  }

  const icon = document.createElement('span');
  icon.className = 'file-node-icon';
  icon.textContent = extensionFor(entry.language).slice(0, 3);
  const main = document.createElement('button');
  main.type = 'button';
  main.className = 'file-node-main';
  main.title = pathFor(library, entry.id) + (entry.problem ? ` · ${entry.problem.title}` : '');
  const name = document.createElement('span');
  name.className = 'file-node-name';
  name.textContent = entry.name;
  const meta = document.createElement('span');
  meta.className = 'file-node-meta';
  meta.textContent = extensionFor(entry.language);
  main.append(name, meta);
  main.onclick = () => openFile(entry.id);
  node.append(icon, main);
  return node;
}

function renderBreadcrumb() {
  const entry = findEntry(library, selectedId) || findEntry(library, activeId);
  breadcrumbEl.replaceChildren();
  if (!entry) {
    const none = document.createElement('span');
    none.textContent = 'No file open';
    breadcrumbEl.replaceChildren(none);
    breadcrumbEl.setAttribute('aria-label', 'No file open');
    return;
  }
  const segments = pathSegments(library, entry.id);
  breadcrumbEl.setAttribute('aria-label', `Current file path: ${segments.join('/')}`);
  for (const segment of segments) {
    const span = document.createElement('span');
    span.textContent = segment;
    breadcrumbEl.append(span);
  }
}

function renderMeta() {
  const file = validFile(activeId);
  metaEl.hidden = !file;
  if (!file) return;
  $('#file-language').textContent = languageName(file.language);
  $('#file-kind').textContent = file.kind || 'file';
  $('#file-problem').textContent = file.problem
    ? `${file.problem.title}${file.problem.number ? ` · #${file.problem.number}` : ''}${file.problem.difficulty ? ` · ${file.problem.difficulty}` : ''}`
    : '';
}

function renderVersions() {
  const file = validFile(activeId);
  versionsEl.replaceChildren();
  if (!file) {
    historyEl.hidden = true;
    return;
  }
  historyEl.hidden = false;
  const versions = file.versions || [];
  $('#version-count').textContent = `${versions.length} version${versions.length === 1 ? '' : 's'}`;
  if (!versions.length) {
    const empty = document.createElement('p');
    empty.className = 'file-tree-empty';
    empty.textContent = 'No versions yet. Save a version after a change, or when a save replaces older code.';
    versionsEl.append(empty);
    return;
  }
  for (const version of versions) {
    const row = document.createElement('div');
    row.className = 'file-version';
    const details = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = version.label || 'Version';
    const date = document.createElement('small');
    date.textContent = version.createdAt ? new Date(version.createdAt).toLocaleString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'}) : 'Unknown time';
    details.append(label, date);
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.className = 'files-button';
    restore.textContent = 'Restore';
    restore.onclick = () => {
      if (!confirm(`Restore “${version.label || 'this version'}”? The current code is kept as a version first.`)) return;
      const result = restoreVersion(library, file.id, version.id);
      editor?.setValue(file.code);
      dirty = false;
      persist();
      renderVersions();
      renderTree();
      setStatus(result.changed ? 'Version restored.' : 'That version is already current.', result.changed ? 'success' : '');
      setSaveState('Saved locally');
    };
    row.append(details, restore);
    versionsEl.append(row);
  }
}

function updateToolbar() {
  const entry = findEntry(library, selectedId);
  $('#file-save-version').disabled = !entry || entry.type !== 'file' || entry.id !== activeId;
  for (const id of ['#file-rename', '#file-move', '#file-duplicate', '#file-delete']) {
    $(id).disabled = !entry;
  }
}

function mountActive() {
  const file = validFile(activeId);
  if (!file) {
    editor?.destroy();
    editor = null;
    mountedId = '';
    previewing = false;
    editorHost.hidden = true;
    editorHost.replaceChildren();
    emptyEl.hidden = false;
    metaEl.hidden = true;
    historyEl.hidden = true;
    renderTabs();
    renderBreadcrumb();
    renderMeta();
    updateToolbar();
    syncPreviewControls();
    return;
  }
  if (mountedId === file.id && editor) {
    renderMeta();
    renderVersions();
    updateToolbar();
    syncPreviewControls();
    return;
  }
  editor?.destroy();
  editor = null;
  mountedId = '';
  previewing = false;
  editorHost.hidden = false;
  editorHost.replaceChildren();
  emptyEl.hidden = true;
  metaEl.hidden = false;
  const leanLanguage = ['markdown', 'text', 'json'].includes(file.language);
  try {
    editor = createEditor(editorHost, {
      language: file.language,
      surface: 'projects',
      minimal: leanLanguage,
      modelOpen: !leanLanguage,
      fileManager: false,
      autoIndent: true,
      label: pathFor(library, file.id),
      value: file.code,
      onChange: value => {
        const current = validFile(activeId);
        if (!current) return;
        current.code = value;
        current.updatedAt = new Date().toISOString();
        library.updatedAt = current.updatedAt;
        scheduleSave();
      }
    });
    mountedId = file.id;
  } catch (error) {
    emptyEl.hidden = false;
    emptyEl.querySelector('h2').textContent = 'Could not open this file';
    emptyEl.querySelector('p:not(.files-eyebrow)').textContent = error?.message || 'The editor could not be created.';
    renderMeta();
    syncPreviewControls();
    return;
  }
  renderMeta();
  renderVersions();
  renderTabs();
  renderBreadcrumb();
  updateToolbar();
  syncPreviewControls();
}

function openFile(id, {focus = false} = {}) {
  const file = validFile(id);
  if (!file) return;
  if (activeId && activeId !== id) flushEditor();
  activeId = id;
  selectedId = id;
  tabs = [id, ...tabs.filter(tabId => tabId !== id)].slice(0, 12);
  expandAncestors(id);
  persist();
  syncUrl();
  renderTabs();
  renderTree();
  mountActive();
  if (focus) editor?.focus();
  setSaveState('Saved locally');
  setStatus(`Opened ${pathFor(library, id)}`, 'success');
}

function closeTab(id) {
  const index = tabs.indexOf(id);
  if (index < 0) return;
  if (activeId === id) flushEditor();
  tabs.splice(index, 1);
  if (activeId === id) {
    activeId = tabs[Math.min(index, tabs.length - 1)] || '';
    selectedId = activeId || library.entries[0]?.id || '';
  }
  persist();
  syncUrl();
  renderTabs();
  renderTree();
  mountActive();
}

function selectEntry(id) {
  if (!findEntry(library, id)) return;
  selectedId = id;
  renderTree();
  renderBreadcrumb();
  updateToolbar();
}

function emptySelection() {
  editor?.destroy();
  editor = null;
  mountedId = '';
  activeId = '';
  tabs = [];
  selectedId = '';
  persist();
  syncUrl();
  renderAll();
}

function renderStats() {
  const files = library.entries.filter(entry => entry.type === 'file');
  const languages = new Set(files.map(file => file.language).filter(Boolean));
  const notes = files.filter(isNoteEntry).length;
  $('#stat-files').textContent = String(files.length).padStart(2, '0');
  $('#stat-problems').textContent = String(listProblems(library).length).padStart(2, '0');
  $('#stat-languages').textContent = String(languages.size).padStart(2, '0');
  $('#stat-notes').textContent = String(notes).padStart(2, '0');
  $('#library-count').textContent = `${files.length} file${files.length === 1 ? '' : 's'}`;
}

function renderAll() {
  if (!validEntry(selectedId)) selectedId = activeId || '';
  renderStats();
  renderTree();
  renderTabs();
  mountActive();
  renderBreadcrumb();
  updateToolbar();
}

function folderOptions({excludeId = '', rootLabel = 'Library root'} = {}) {
  const options = [{value: 'root', label: rootLabel}];
  const folders = library.entries
    .filter(entry => entry.type === 'folder')
    .sort((a, b) => pathFor(library, a.id).localeCompare(pathFor(library, b.id), undefined, {numeric: true}));
  for (const folder of folders) {
    if (excludeId && (folder.id === excludeId || isDescendant(library, excludeId, folder.id))) continue;
    options.push({value: folder.id, label: pathFor(library, folder.id)});
  }
  return options;
}

function openFormDialog({title, description = '', fields, submitLabel = 'Create', onSubmit}) {
  const form = document.createElement('form');
  form.className = 'files-dialog';
  form.noValidate = true;
  const head = document.createElement('div');
  head.className = 'files-dialog-head';
  const heading = document.createElement('div');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'files-eyebrow';
  eyebrow.textContent = 'LOCAL WORKSPACE';
  const headingEl = document.createElement('h2');
  headingEl.id = 'file-dialog-title';
  headingEl.textContent = title;
  heading.append(eyebrow, headingEl);
  if (description) {
    const copy = document.createElement('p');
    copy.className = 'files-dialog-description';
    copy.textContent = description;
    heading.append(copy);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'files-dialog-close';
  close.textContent = '✕';
  close.setAttribute('aria-label', 'Close dialog');
  close.onclick = () => dialogEl.close();
  head.append(heading, close);
  const fieldWrap = document.createElement('div');
  fieldWrap.className = 'files-dialog-fields';
  for (const field of fields) {
    const label = document.createElement('label');
    label.textContent = field.label;
    let control;
    if (field.type === 'select') {
      control = document.createElement('select');
      for (const option of field.options || []) {
        const value = typeof option === 'string' ? option : option.value;
        const text = typeof option === 'string' ? option : option.label;
        control.add(new Option(text, value));
      }
      control.value = field.value ?? '';
    } else {
      control = document.createElement('input');
      control.type = field.type || 'text';
      control.value = field.value ?? '';
      control.placeholder = field.placeholder || '';
      if (field.min !== undefined) control.min = field.min;
      if (field.max !== undefined) control.max = field.max;
    }
    control.name = field.name;
    if (field.required) control.required = true;
    label.append(control);
    if (field.help) {
      const help = document.createElement('small');
      help.textContent = field.help;
      label.append(help);
    }
    fieldWrap.append(label);
  }
  const error = document.createElement('p');
  error.className = 'files-dialog-error';
  error.hidden = true;
  error.setAttribute('role', 'alert');
  const actions = document.createElement('div');
  actions.className = 'files-dialog-actions';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'files-button';
  cancel.textContent = 'Cancel';
  cancel.onclick = () => dialogEl.close();
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'files-button primary';
  submit.textContent = submitLabel;
  actions.append(cancel, submit);
  form.append(head, fieldWrap, error, actions);
  form.onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const closeAfter = onSubmit(values);
      if (closeAfter !== false) dialogEl.close();
    } catch (submitError) {
      error.textContent = submitError?.message || 'That could not be saved.';
      error.hidden = false;
    }
  };
  if (dialogEl.open) dialogEl.close();
  dialogEl.replaceChildren(form);
  dialogEl.showModal();
  queueMicrotask(() => form.querySelector('input, select')?.focus());
}

function newFileDialog() {
  const selected = findEntry(library, selectedId);
  const parent = selected?.type === 'folder' ? selected.id : selected?.type === 'file' ? selected.parentId : 'root';
  openFormDialog({
    title: 'New file',
    description: 'Files save automatically. The extension decides the language, and the folder keeps it out of unrelated work.',
    submitLabel: 'Create file',
    fields: [
      {name: 'name', label: 'File name', required: true, placeholder: 'solution.py', help: 'A missing extension is added from the language.'},
      {name: 'parentId', label: 'Folder', type: 'select', value: parent, options: folderOptions()},
      {name: 'language', label: 'Language', type: 'select', value: 'python', options: languageOptions}
    ],
    onSubmit: values => {
      const name = String(values.name || '').trim();
      if (!name) throw new Error('Give the file a name.');
      const language = hasExtension(name) ? languageFromFileName(name) : values.language;
      const file = createFile(library, {name, parentId: values.parentId, language, code: ''});
      activeId = file.id;
      selectedId = file.id;
      tabs = [file.id, ...tabs].slice(0, 12);
      expanded = new Set([...expanded, values.parentId]);
      persist();
      syncUrl();
      renderAll();
      setStatus(`Created ${pathFor(library, file.id)}`, 'success');
      queueMicrotask(() => mountActive());
    }
  });
}

function newFolderDialog() {
  const selected = findEntry(library, selectedId);
  const parent = selected?.type === 'folder' ? selected.id : selected?.type === 'file' ? selected.parentId : 'root';
  openFormDialog({
    title: 'New folder',
    description: 'Folders group files without changing their language or history. Problem folders are created from the button above.',
    submitLabel: 'Create folder',
    fields: [
      {name: 'name', label: 'Folder name', required: true, placeholder: 'notes'},
      {name: 'parentId', label: 'Inside', type: 'select', value: parent, options: folderOptions()}
    ],
    onSubmit: values => {
      const folder = createFolder(library, {name: values.name, parentId: values.parentId});
      expanded.add(values.parentId === 'root' ? '' : values.parentId);
      selectedId = folder.id;
      persist();
      renderAll();
      setStatus(`Created folder ${pathFor(library, folder.id)}`, 'success');
    }
  });
}

function newProblemDialog() {
  openFormDialog({
    title: 'New problem folder',
    description: 'Problem folders are keyed by slug. Every language gets its own canonical solution file and history.',
    submitLabel: 'Create problem',
    fields: [
      {name: 'title', label: 'Problem title', required: true, placeholder: 'Two Sum'},
      {name: 'slug', label: 'Slug', placeholder: 'two-sum', help: 'Leave blank to derive it from the title. This is the stable identity, even if the title changes.'},
      {name: 'number', label: 'Problem number', type: 'number', min: 1, placeholder: '1'},
      {name: 'difficulty', label: 'Difficulty', type: 'select', value: '', options: [{value: '', label: 'Not set'}, {value: 'Easy', label: 'Easy'}, {value: 'Medium', label: 'Medium'}, {value: 'Hard', label: 'Hard'}]},
      {name: 'language', label: 'First language', type: 'select', value: 'python', options: languageOptions}
    ],
    onSubmit: values => {
      const title = String(values.title || '').trim();
      const slug = safeSlug(values.slug || title);
      if (!title) throw new Error('Give the problem a title.');
      if (!slug) throw new Error('Use a slug such as two-sum.');
      const {file, folder} = createProblemWorkspace(library, {
        slug,
        title,
        number: values.number,
        difficulty: values.difficulty,
        language: values.language,
        code: ''
      });
      expanded.add(folder.parentId);
      expanded.add(folder.id);
      activeId = file.id;
      selectedId = file.id;
      tabs = [file.id, ...tabs.filter(id => id !== file.id)].slice(0, 12);
      persist();
      syncUrl();
      renderAll();
      setStatus(`Problem ready: ${pathFor(library, file.id)}`, 'success');
      queueMicrotask(() => mountActive());
    }
  });
}

function renameDialog() {
  const entry = findEntry(library, selectedId);
  if (!entry) return;
  openFormDialog({
    title: entry.type === 'folder' ? 'Rename folder' : 'Rename file',
    description: 'Renaming keeps the same file, tabs, and version history.',
    submitLabel: 'Rename',
    fields: [{name: 'name', label: 'New name', required: true, value: entry.name}],
    onSubmit: values => {
      const oldLanguage = entry.language;
      renameEntry(library, entry.id, values.name);
      if (entry.type === 'file' && hasExtension(entry.name)) entry.language = languageFromFileName(entry.name);
      persist();
      renderAll();
      if (entry.id === activeId && oldLanguage !== entry.language) {
        mountedId = '';
        mountActive();
      }
      setStatus(`Renamed to ${entry.name}`, 'success');
    }
  });
}

function moveDialog() {
  const entry = findEntry(library, selectedId);
  if (!entry) return;
  const options = folderOptions({excludeId: entry.type === 'folder' ? entry.id : '', rootLabel: 'Library root'});
  openFormDialog({
    title: `Move ${entry.name}`,
    description: 'Moving changes only the path. Language files and versions stay attached.',
    submitLabel: 'Move here',
    fields: [{name: 'parentId', label: 'Destination folder', type: 'select', value: entry.parentId, options}],
    onSubmit: values => {
      moveEntry(library, entry.id, values.parentId);
      if (values.parentId !== 'root') expanded.add(values.parentId);
      persist();
      if (entry.id === activeId) {
        mountedId = '';
        mountActive();
      }
      renderAll();
      setStatus(`Moved to ${pathFor(library, entry.id)}`, 'success');
    }
  });
}

function duplicateSelected() {
  const entry = findEntry(library, selectedId);
  if (!entry) return;
  const copy = duplicateEntry(library, entry.id);
  selectedId = copy.id;
  if (copy.type === 'file') {
    activeId = copy.id;
    tabs = [copy.id, ...tabs.filter(id => id !== copy.id)].slice(0, 12);
    expandAncestors(copy.id);
    persist();
    syncUrl();
    renderAll();
    mountActive();
  } else {
    expanded.add(copy.id);
    persist();
    renderAll();
  }
  setStatus(`Duplicated as ${pathFor(library, copy.id)}`, 'success');
}

function deleteSelected() {
  const entry = findEntry(library, selectedId);
  if (!entry) return;
  const count = entry.type === 'folder' ? fileCountInFolder(entry.id) : 1;
  if (!confirm(`Delete “${entry.name}”${entry.type === 'folder' ? ` and its ${count} file${count === 1 ? '' : 's'}` : ''}? This also removes its versions from this browser.`)) return;
  flushEditor();
  const removed = deleteEntry(library, entry.id);
  tabs = tabs.filter(id => !removed.includes(id));
  if (removed.includes(activeId)) activeId = '';
  if (!activeId) activeId = tabs.find(validFile) || '';
  if (!validEntry(selectedId)) selectedId = activeId || library.entries[0]?.id || '';
  persist();
  syncUrl();
  renderAll();
  setStatus(`Deleted ${removed.length} item${removed.length === 1 ? '' : 's'}.`, 'success');
}

function importPath(path, code) {
  const pieces = String(path).split('/').filter(Boolean);
  if (!pieces.length) return null;
  let parentId = 'root';
  for (const piece of pieces.slice(0, -1)) parentId = ensureFolder(library, piece, parentId).id;
  const name = pieces[pieces.length - 1];
  const existing = library.entries.find(entry =>
    entry.type === 'file' && entry.parentId === parentId && entry.name.toLowerCase() === name.toLowerCase()
  );
  if (existing) {
    existing.code = code;
    existing.updatedAt = new Date().toISOString();
    return existing;
  }
  return createFile(library, {name, parentId, language: languageFromFileName(name), code});
}

async function handleImport(files, targetParentId = null) {
  if (!files.length) return;
  let firstFile = null;
  let imported = 0;
  for (const file of files) {
    if (!file.name.toLowerCase().endsWith('.json')) {
      const selected = findEntry(library, selectedId);
      const parentId = targetParentId || (selected?.type === 'folder' ? selected.id : selected?.type === 'file' ? selected.parentId : 'root');
      const created = createFile(library, {
        name: file.name || 'imported.txt',
        parentId,
        language: languageFromFileName(file.name || 'imported.txt'),
        code: await file.text()
      });
      firstFile ||= created;
      imported += 1;
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setStatus(`${file.name} is not valid JSON.`, 'error');
      continue;
    }
    if (parsed?.version === 2 && Array.isArray(parsed.entries)) {
      const replace = confirm('Replace the whole local library with this export? Choose Cancel to merge it instead.');
      importLibrary(library, parsed, {mode: replace ? 'replace' : 'merge'});
      if (replace) {
        activeId = library.ui.activeFileId || library.entries.find(entry => entry.type === 'file')?.id || '';
        tabs = [...(library.ui.openTabIds || [])];
        expanded = new Set(library.ui.expandedFolderIds || []);
        selectedId = activeId;
      }
      firstFile ||= library.entries.find(entry => entry.type === 'file');
      imported += 1;
      continue;
    }
    if (Array.isArray(parsed?.files)) {
      for (const oldFile of parsed.files) {
        if (typeof oldFile?.path === 'string' && typeof oldFile?.code === 'string') {
          const created = importPath(oldFile.path, oldFile.code);
          firstFile ||= created;
          imported += 1;
        }
      }
      continue;
    }
    setStatus(`${file.name} is not a Codefield export.`, 'error');
  }
  if (firstFile?.type === 'file') {
    activeId = firstFile.id;
    selectedId = firstFile.id;
    if (!tabs.includes(firstFile.id)) tabs.unshift(firstFile.id);
    expandAncestors(firstFile.id);
  }
  mountedId = '';
  persist();
  syncUrl();
  renderAll();
  mountActive();
  setStatus(`Imported ${imported} item${imported === 1 ? '' : 's'} into the library.`, imported ? 'success' : 'error');
}

function newNote() {
  flushEditor();
  const folder = ensureFolder(library, 'Notes', 'root');
  expanded.add(folder.id);
  const note = createFile(library, {
    name: 'Note.md',
    parentId: folder.id,
    language: 'markdown',
    kind: 'note',
    code: '# New note\n\n'
  });
  activeId = note.id;
  selectedId = note.id;
  tabs = [note.id, ...tabs.filter(tabId => tabId !== note.id)].slice(0, 12);
  persist();
  syncUrl();
  renderAll();
  editor?.focus();
  setSaveState('Saved locally');
  setStatus(`Created ${pathFor(library, note.id)} — it saves as you type.`, 'success');
}

function togglePreview() {
  const file = validFile(activeId);
  if (!file || file.language !== 'markdown') return;
  if (!previewing) flushEditor();
  previewing = !previewing;
  syncPreviewControls();
  if (previewing) previewEl.focus();
  else editor?.focus();
}

function exportFiles() {
  flushEditor();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([exportLibrary(library)], {type: 'application/json'}));
  link.download = 'codefield-files.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  setStatus('Exported codefield-files.json.', 'success');
}

// Wire the shell.
ensureWelcome();
persist();
renderStats();
renderTabs();
renderTree();
mountActive();
renderAll();
if (activeId) setStatus(`Opened ${pathFor(library, activeId)}`, 'success');
syncUrl();

$('#new-file').onclick = newFileDialog;
$('#empty-new-file').onclick = newFileDialog;
$('#new-note').onclick = newNote;
$('#empty-new-note').onclick = newNote;
$('#new-folder').onclick = newFolderDialog;
$('#new-problem').onclick = newProblemDialog;
$('#empty-new-problem').onclick = newProblemDialog;
$('#file-rename').onclick = renameDialog;
$('#file-preview').onclick = togglePreview;
$('#file-move').onclick = moveDialog;
$('#file-duplicate').onclick = duplicateSelected;
$('#file-delete').onclick = deleteSelected;
$('#file-save-version').onclick = () => {
  const file = validFile(activeId);
  if (!file) return;
  flushEditor();
  saveVersion(library, file.id, 'Manual save');
  persist();
  renderVersions();
  renderTree();
  setSaveState('Saved locally');
  setStatus('Saved a version in history.', 'success');
};
$('#file-import').onclick = () => $('#file-import-input').click();
$('#file-export').onclick = exportFiles;
$('#file-import-input').onchange = async event => {
  await handleImport([...event.target.files || []]);
  event.target.value = '';
};
searchEl.oninput = () => {
  query = searchEl.value;
  renderTree();
};
scopeEl.onchange = () => {
  scope = scopeEl.value;
  renderTree();
};
treeEl.addEventListener('dragover', event => {
  if (event.target.closest?.('.file-node')) return;
  if (!hasInternalDrag(event) && !hasFileDrag(event)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = hasInternalDrag(event) ? 'move' : 'copy';
  treeEl.classList.add('is-drop-target');
});
treeEl.addEventListener('dragleave', event => {
  if (!treeEl.contains(event.relatedTarget)) treeEl.classList.remove('is-drop-target');
});
treeEl.addEventListener('drop', event => {
  if (event.target.closest?.('.file-node')) return;
  dropInto(event, 'root');
});
treeEl.addEventListener('dragend', endEntryDrag);
document.addEventListener('keydown', event => {
  const combo = event.ctrlKey || event.metaKey;
  if (combo && event.key.toLowerCase() === 's') {
    event.preventDefault();
    $('#file-save-version').click();
  }
  if (combo && event.key.toLowerCase() === 'p') {
    event.preventDefault();
    searchEl.focus();
    searchEl.select();
  }
});
window.addEventListener('beforeunload', () => {
  if (dirty) flushEditor();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && dirty) flushEditor();
});
