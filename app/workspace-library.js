// A browser-local file library shared by the Projects workspace, the compact
// Files dialog, practice, and the LeetCode extension.
//
// Files live in an explicit folder tree instead of a flat list. LeetCode work is
// grouped as one folder per problem, with one canonical file per language and
// previous saves kept as versions of that file. That keeps `two-sum` in Python
// from colliding with `two-sum` in JavaScript, and keeps repeated saves of the
// same language from becoming anonymous timestamped duplicates.

export const LIBRARY_KEY = 'codefield.workspace.library.v2';
export const LIBRARY_VERSION = 2;
export const MAX_VERSIONS = 24;

export const LANGUAGE_EXTENSIONS = {
  javascript: 'js',
  python: 'py',
  ruby: 'rb',
  rust: 'rs',
  cpp: 'cpp',
  csharp: 'cs',
  java: 'java',
  crystal: 'cr',
  go: 'go',
  elixir: 'exs',
  c: 'c',
  typescript: 'ts',
  markdown: 'md',
  json: 'json',
  text: 'txt'
};

const EXTENSION_LANGUAGES = Object.fromEntries(
  Object.entries(LANGUAGE_EXTENSIONS).map(([language, extension]) => [extension, language])
);
EXTENSION_LANGUAGES.jsx = 'javascript';
EXTENSION_LANGUAGES.tsx = 'typescript';
EXTENSION_LANGUAGES.htm = 'text';
EXTENSION_LANGUAGES.html = 'text';
EXTENSION_LANGUAGES.yml = 'text';
EXTENSION_LANGUAGES.yaml = 'text';

const LANGUAGE_NAMES = {
  javascript: 'JavaScript',
  python: 'Python',
  ruby: 'Ruby',
  rust: 'Rust',
  cpp: 'C++',
  csharp: 'C#',
  java: 'Java',
  crystal: 'Crystal',
  go: 'Go',
  elixir: 'Elixir',
  c: 'C',
  typescript: 'TypeScript',
  markdown: 'Markdown',
  json: 'JSON',
  text: 'Text'
};

const PROBLEM_SLUG = /^[a-z0-9][a-z0-9-]*$/;

const now = () => new Date().toISOString();
const newId = () => {
  try { return crypto.randomUUID(); }
  catch { return 'cf-' + Math.random().toString(36).slice(2) + Date.now().toString(36); }
};

export function languageName(language) {
  return LANGUAGE_NAMES[language] || language || 'Text';
}

export function extensionFor(language) {
  return LANGUAGE_EXTENSIONS[language] || 'txt';
}

export function languageFromFileName(name) {
  const extension = String(name ?? '').split('.').pop().toLowerCase();
  return EXTENSION_LANGUAGES[extension] || 'text';
}

export function baseFileName(name) {
  return String(name ?? '').replace(/\.[a-z0-9]+$/i, '');
}

export function hasExtension(name) {
  return /\.[a-z0-9]+$/i.test(String(name ?? ''));
}

export function safeName(value, fallback = 'untitled') {
  let name = String(value ?? '')
    .replace(/[\\/]/g, '-')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+$/, '');
  if (!name || name === '.' || name === '..') name = fallback;
  return name.slice(0, 120);
}

export function safeSlug(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export function prettyProblemName(slug) {
  return String(slug ?? '')
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ') || 'Untitled problem';
}

export function problemFolders(library, slug, variant = false) {
  return (library?.entries || []).filter(entry =>
    entry.type === 'folder' &&
    entry.problem?.slug === slug &&
    Boolean(entry.problem.variant) === Boolean(variant)
  );
}

export function findProblemFolder(library, slug, variant = false) {
  return problemFolders(library, slug, variant)[0] || null;
}

export function emptyLibrary() {
  return {
    version: LIBRARY_VERSION,
    entries: [],
    ui: {activeFileId: '', openTabIds: [], expandedFolderIds: []},
    updatedAt: now()
  };
}

export function normalizeLibrary(raw) {
  const library = emptyLibrary();
  if (!raw || typeof raw !== 'object') return library;
  const sourceEntries = Array.isArray(raw.entries) ? raw.entries : [];
  const ids = new Set();
  const entries = [];

  for (const source of sourceEntries) {
    if (!source || typeof source !== 'object') continue;
    const type = source.type === 'folder' ? 'folder' : source.type === 'file' ? 'file' : '';
    if (!type) continue;
    let id = typeof source.id === 'string' && source.id ? source.id : newId();
    while (ids.has(id)) id = newId();
    ids.add(id);
    const name = safeName(source.name, type === 'folder' ? 'folder' : 'untitled.txt');
    const entry = {
      id,
      type,
      parentId: typeof source.parentId === 'string' && source.parentId ? source.parentId : 'root',
      name,
      createdAt: source.createdAt || now(),
      updatedAt: source.updatedAt || source.createdAt || now()
    };
    if (type === 'file') {
      entry.language = typeof source.language === 'string' && LANGUAGE_EXTENSIONS[source.language]
        ? source.language
        : languageFromFileName(name);
      entry.code = typeof source.code === 'string' ? source.code : '';
      entry.kind = typeof source.kind === 'string' ? source.kind : 'file';
      entry.versions = Array.isArray(source.versions)
        ? source.versions
          .filter(version => version && typeof version.code === 'string')
          .slice(0, MAX_VERSIONS)
          .map(version => ({
            id: typeof version.id === 'string' ? version.id : newId(),
            code: version.code,
            label: typeof version.label === 'string' ? version.label : 'Version',
            createdAt: version.createdAt || now()
          }))
        : [];
      if (typeof source.verified === 'boolean') entry.verified = source.verified;
      if (source.problem && typeof source.problem === 'object') entry.problem = normalizeProblem(source.problem);
    } else if (source.problem && typeof source.problem === 'object') {
      entry.problem = normalizeProblem(source.problem);
    }
    entries.push(entry);
  }

  const folders = new Set(['root', ...entries.filter(entry => entry.type === 'folder').map(entry => entry.id)]);
  for (const entry of entries) {
    if (entry.parentId !== 'root' && (!folders.has(entry.parentId) || !entries.some(item => item.id === entry.parentId && item.type === 'folder'))) {
      entry.parentId = 'root';
    }
  }

  // A malformed parent loop would make the tree disappear. Repair it once.
  for (const entry of entries) {
    const seen = new Set([entry.id]);
    let parent = entry.parentId;
    while (parent && parent !== 'root') {
      if (seen.has(parent)) { entry.parentId = 'root'; break; }
      seen.add(parent);
      parent = entries.find(item => item.id === parent)?.parentId || 'root';
    }
  }

  const names = new Set();
  for (const entry of entries) {
    let name = entry.name;
    let suffix = 2;
    const key = () => entry.parentId + '/' + name.toLowerCase();
    while (names.has(key())) {
      const extension = entry.type === 'file' && hasExtension(name) ? '.' + name.split('.').pop() : '';
      const base = extension ? name.slice(0, -extension.length) : name;
      name = base + '-' + suffix++ + extension;
    }
    entry.name = name;
    names.add(key());
  }

  const fileIds = new Set(entries.filter(entry => entry.type === 'file').map(entry => entry.id));
  const folderIds = new Set(entries.filter(entry => entry.type === 'folder').map(entry => entry.id));
  const ui = raw.ui && typeof raw.ui === 'object' ? raw.ui : {};
  library.entries = entries;
  library.ui = {
    activeFileId: fileIds.has(ui.activeFileId) ? ui.activeFileId : '',
    openTabIds: [...new Set((Array.isArray(ui.openTabIds) ? ui.openTabIds : []).filter(id => fileIds.has(id)))].slice(0, 12),
    expandedFolderIds: [...new Set((Array.isArray(ui.expandedFolderIds) ? ui.expandedFolderIds : []).filter(id => folderIds.has(id)))].slice(0, 200)
  };
  return library;
}

function normalizeProblem(problem) {
  const slug = safeSlug(problem.slug || problem.id || '');
  if (!slug) return null;
  return {
    slug,
    title: String(problem.title || prettyProblemName(slug)).slice(0, 140),
    number: Number.isFinite(Number(problem.number)) ? Number(problem.number) : null,
    difficulty: ['Easy', 'Medium', 'Hard'].includes(problem.difficulty) ? problem.difficulty : '',
    variant: Boolean(problem.variant)
  };
}

function readJSON(storage, key) {
  try { return JSON.parse(storage?.getItem?.(key) || 'null'); }
  catch { return null; }
}

export function migrateLegacy(storage = globalThis.localStorage) {
  const library = emptyLibrary();
  if (!storage?.getItem) return library;

  const projects = readJSON(storage, 'codefield.projects.v1');
  if (projects && Array.isArray(projects.files)) {
    let active = '';
    for (const item of projects.files) {
      if (!item || typeof item.path !== 'string' || typeof item.code !== 'string') continue;
      const pieces = item.path.split('/').filter(Boolean);
      if (!pieces.length || pieces.some(piece => piece === '..' || piece === '.')) continue;
      const file = ensurePathFile(library, pieces, item.code, {kind: 'file', source: 'projects'});
      if (file && projects.active === item.path) active = file.id;
    }
    if (active) library.ui.activeFileId = active;
  }

  const savedFiles = readJSON(storage, 'codefield.editor.files.v1');
  if (Array.isArray(savedFiles)) {
    for (const item of savedFiles) {
      if (!item || typeof item.name !== 'string' || typeof item.code !== 'string') continue;
      const folder = ensureFolder(library, 'Saved', 'root');
      const name = hasExtension(item.name) ? item.name : item.name + '.' + extensionFor(item.language || 'text');
      ensurePathFile(library, ['Saved', name], item.code, {
        kind: item.kind === 'snippet' ? 'snippet' : 'file',
        language: item.language || languageFromFileName(name),
        source: 'saved'
      });
      if (folder) folder.updatedAt = now();
    }
  }

  const studio = readJSON(storage, 'codefield.studio.v1');
  for (const [key, kind] of [['files', 'file'], ['snippets', 'snippet']]) {
    if (!Array.isArray(studio?.[key])) continue;
    for (const item of studio[key]) {
      if (!item || typeof item.name !== 'string' || typeof item.code !== 'string') continue;
      const name = hasExtension(item.name) ? item.name : item.name + '.' + extensionFor(item.language || 'text');
      ensurePathFile(library, ['Saved', name], item.code, {
        kind,
        language: item.language || languageFromFileName(name),
        source: 'studio'
      });
    }
  }

  const practice = readJSON(storage, 'codefield.practice.v1');
  if (practice && typeof practice === 'object') {
    for (const solution of Array.isArray(practice.solutions) ? practice.solutions : []) {
      if (!solution || !solution.slug || typeof solution.code !== 'string' || !solution.code) continue;
      const problem = {
        slug: solution.slug,
        title: solution.title || prettyProblemName(solution.slug),
        variant: Boolean(solution.variant)
      };
      saveProblemCode(library, problem, solution.language || 'javascript', solution.code, {
        kind: 'solution',
        label: solution.name || 'Imported approach',
        createVersion: true,
        verified: Boolean(solution.verified)
      });
    }
    for (const [key, code] of Object.entries(practice.drafts || {})) {
      if (typeof code !== 'string' || !code) continue;
      const parsed = parseDraftKey(key);
      if (!parsed) continue;
      saveProblemCode(library, {
        slug: parsed.slug,
        title: prettyProblemName(parsed.slug),
        variant: parsed.variant
      }, parsed.language, code, {kind: 'draft', createVersion: false});
    }
  }

  // The extension uses codefield.<slug>.<language> for its per-problem drafts.
  if (typeof storage.length === 'number' && typeof storage.key === 'function') {
    const keys = [];
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key) keys.push(key);
    }
    for (const key of keys) {
      const match = /^codefield\.([a-z0-9][a-z0-9-]*)\.([a-z]+)$/.exec(key);
      if (!match || !LANGUAGE_EXTENSIONS[match[2]] || match[1] === 'language') continue;
      const code = storage.getItem(key);
      if (typeof code !== 'string' || !code) continue;
      saveProblemCode(library, {
        slug: match[1],
        title: prettyProblemName(match[1])
      }, match[2], code, {kind: 'draft', createVersion: false});
    }
  }

  library.updatedAt = now();
  return library;
}

function parseDraftKey(key) {
  const parts = String(key).split(':');
  if (!parts.length || !parts[0]) return null;
  const slug = parts[0];
  let language = 'javascript';
  let variant = false;
  if (parts.includes('harder')) variant = true;
  const candidate = parts.find((part, index) => index > 0 && LANGUAGE_EXTENSIONS[part]);
  if (candidate) language = candidate;
  return {slug, language, variant};
}

export function loadLibrary(storage = globalThis.localStorage) {
  try {
    const raw = readJSON(storage, LIBRARY_KEY);
    if (raw && Number(raw.version) === LIBRARY_VERSION) return normalizeLibrary(raw);
    const migrated = migrateLegacy(storage);
    saveLibrary(migrated, storage);
    return migrated;
  } catch {
    return emptyLibrary();
  }
}

export function saveLibrary(library, storage = globalThis.localStorage) {
  try {
    library.updatedAt = now();
    storage?.setItem?.(LIBRARY_KEY, JSON.stringify(library));
    return true;
  } catch {
    return false;
  }
}

export function entriesFor(library, parentId = 'root') {
  return (library?.entries || [])
    .filter(entry => entry.parentId === parentId)
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, {numeric: true});
    });
}

export function findEntry(library, id) {
  return (library?.entries || []).find(entry => entry.id === id) || null;
}

export function childFolder(library, parentId, name) {
  return (library?.entries || []).find(entry => entry.type === 'folder' &&
    entry.parentId === parentId && entry.name.toLowerCase() === String(name).toLowerCase()) || null;
}

export function childFile(library, parentId, name) {
  return (library?.entries || []).find(entry => entry.type === 'file' &&
    entry.parentId === parentId && entry.name.toLowerCase() === String(name).toLowerCase()) || null;
}

export function pathSegments(library, id) {
  const segments = [];
  const seen = new Set();
  let entry = findEntry(library, id);
  while (entry && !seen.has(entry.id)) {
    seen.add(entry.id);
    segments.unshift(entry.name);
    if (entry.parentId === 'root') break;
    entry = findEntry(library, entry.parentId);
  }
  return segments;
}

export function pathFor(library, id) {
  return pathSegments(library, id).join('/');
}

export function findByPath(library, path) {
  const pieces = String(path ?? '').split('/').filter(Boolean);
  let parentId = 'root';
  let entry = null;
  for (const piece of pieces) {
    entry = (library?.entries || []).find(item =>
      item.parentId === parentId && item.name.toLowerCase() === piece.toLowerCase()
    ) || null;
    if (!entry) return null;
    parentId = entry.id;
  }
  return entry;
}

function uniqueChildName(library, parentId, requested, ignoreId = '') {
  let name = safeName(requested);
  const extension = hasExtension(name) ? '.' + name.split('.').pop() : '';
  const base = extension ? name.slice(0, -extension.length) : name;
  let suffix = 2;
  while ((library?.entries || []).some(entry =>
    entry.id !== ignoreId &&
    entry.parentId === parentId &&
    entry.name.toLowerCase() === name.toLowerCase()
  )) {
    name = base + '-' + suffix++ + extension;
  }
  return name;
}

export function createFolder(library, {name, parentId = 'root', problem = null} = {}) {
  const parent = parentId === 'root' ? null : findEntry(library, parentId);
  if (parentId !== 'root' && parent?.type !== 'folder') throw new Error('Choose a folder for the new folder.');
  const clean = safeName(name, 'New folder');
  const entry = {
    id: newId(),
    type: 'folder',
    parentId,
    name: uniqueChildName(library, parentId, clean),
    createdAt: now(),
    updatedAt: now()
  };
  if (problem) entry.problem = normalizeProblem(problem);
  library.entries.push(entry);
  library.ui.expandedFolderIds = [...new Set([...(library.ui.expandedFolderIds || []), parentId === 'root' ? '' : parentId].filter(Boolean))];
  library.updatedAt = now();
  return entry;
}

export function createFile(library, {
  name,
  parentId = 'root',
  language = '',
  code = '',
  kind = 'file',
  problem = null,
  verified = false
} = {}) {
  const parent = parentId === 'root' ? null : findEntry(library, parentId);
  if (parentId !== 'root' && parent?.type !== 'folder') throw new Error('Choose a folder for the new file.');
  let clean = safeName(name, 'untitled.txt');
  // An explicit extension is part of the file's identity. It wins over the
  // language picker so a file named main.js can never be stored as Python.
  const detected = hasExtension(clean) ? languageFromFileName(clean) : (language || 'text');
  if (!hasExtension(clean)) clean += '.' + extensionFor(detected);
  const entry = {
    id: newId(),
    type: 'file',
    parentId,
    name: uniqueChildName(library, parentId, clean),
    language: LANGUAGE_EXTENSIONS[detected] ? detected : 'text',
    code: String(code ?? ''),
    kind,
    createdAt: now(),
    updatedAt: now(),
    versions: []
  };
  if (problem) entry.problem = normalizeProblem(problem);
  if (verified) entry.verified = true;
  library.entries.push(entry);
  if (parentId !== 'root') {
    library.ui.expandedFolderIds = [...new Set([...(library.ui.expandedFolderIds || []), parentId])];
  }
  library.updatedAt = now();
  return entry;
}

export function ensureFolder(library, name, parentId = 'root', problem = null) {
  const existing = childFolder(library, parentId, name);
  if (existing) {
    if (problem) existing.problem = normalizeProblem(problem);
    return existing;
  }
  return createFolder(library, {name, parentId, problem});
}

export function renameEntry(library, id, name) {
  const entry = findEntry(library, id);
  if (!entry) throw new Error('That file no longer exists.');
  const clean = safeName(name, entry.type === 'folder' ? 'folder' : entry.name);
  const next = uniqueChildName(library, entry.parentId, clean, id);
  entry.name = next;
  entry.updatedAt = now();
  library.updatedAt = now();
  return entry;
}

export function isDescendant(library, id, possibleParentId) {
  let current = findEntry(library, possibleParentId);
  const seen = new Set();
  while (current) {
    if (current.id === id) return true;
    if (seen.has(current.id)) return false;
    seen.add(current.id);
    if (current.parentId === 'root') return false;
    current = findEntry(library, current.parentId);
  }
  return false;
}

export function moveEntry(library, id, parentId) {
  const entry = findEntry(library, id);
  if (!entry) throw new Error('That file no longer exists.');
  if (entry.id === parentId) throw new Error('A folder cannot be moved inside itself.');
  if (parentId !== 'root') {
    const parent = findEntry(library, parentId);
    if (!parent || parent.type !== 'folder') throw new Error('Choose an existing folder.');
    if (entry.type === 'folder' && isDescendant(library, entry.id, parentId)) throw new Error('A folder cannot be moved inside itself.');
  }
  entry.name = uniqueChildName(library, parentId, entry.name, id);
  entry.parentId = parentId;
  entry.updatedAt = now();
  library.ui.expandedFolderIds = [...new Set([...(library.ui.expandedFolderIds || []), parentId].filter(Boolean))];
  library.updatedAt = now();
  return entry;
}

export function deleteEntry(library, id) {
  const entry = findEntry(library, id);
  if (!entry) return [];
  const removed = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of library.entries) {
      if (removed.has(item.id)) continue;
      if (removed.has(item.parentId)) { removed.add(item.id); changed = true; }
    }
  }
  library.entries = library.entries.filter(item => !removed.has(item.id));
  library.ui.openTabIds = (library.ui.openTabIds || []).filter(fileId => !removed.has(fileId));
  if (removed.has(library.ui.activeFileId)) library.ui.activeFileId = '';
  library.updatedAt = now();
  return [...removed];
}

export function duplicateEntry(library, id) {
  const source = findEntry(library, id);
  if (!source) throw new Error('That file no longer exists.');
  const copies = new Map();
  const copyOne = (entry, parentId) => {
    const copy = {
      ...entry,
      id: newId(),
      parentId,
      name: uniqueChildName(library, parentId, entry.name),
      createdAt: now(),
      updatedAt: now(),
      versions: Array.isArray(entry.versions) ? entry.versions.map(version => ({...version, id: newId()})) : []
    };
    library.entries.push(copy);
    copies.set(entry.id, copy);
    if (entry.type === 'folder') {
      for (const child of library.entries.filter(item => item.parentId === entry.id && !copies.has(item.id))) {
        copyOne(child, copy.id);
      }
    }
    return copy;
  };
  const copy = copyOne(source, source.parentId);
  if (source.type === 'folder' && source.problem?.slug) {
    // A copied problem folder is new work, not a second claim on the same
    // identity. Give the copy its own slug so later saves cannot land in it by
    // accident when the original problem is opened again.
    let slug = source.problem.slug + '-copy';
    let suffix = 2;
    while (library.entries.some(entry => entry.type === 'folder' && entry.problem?.slug === slug)) {
      slug = source.problem.slug + '-copy-' + suffix++;
    }
    copy.problem = {...copy.problem, slug};
    for (const item of descendants(library, copy.id)) {
      if (item.problem?.slug === source.problem.slug) item.problem = {...item.problem, slug};
    }
  }
  library.updatedAt = now();
  return copy;
}

export function writeFile(library, id, code, {version = false, label = 'Version', touch = true} = {}) {
  const entry = findEntry(library, id);
  if (!entry || entry.type !== 'file') throw new Error('That file no longer exists.');
  const next = String(code ?? '');
  if (next === entry.code && !version) return {entry, changed: false, snapshot: null};
  let snapshot = null;
  if (version && entry.code && entry.code !== next) {
    snapshot = {id: newId(), code: entry.code, label: label || 'Version', createdAt: now()};
    entry.versions = [snapshot, ...(entry.versions || [])].slice(0, MAX_VERSIONS);
  }
  entry.code = next;
  if (touch) entry.updatedAt = now();
  library.updatedAt = now();
  return {entry, changed: true, snapshot};
}

export function saveVersion(library, id, label = 'Manual save') {
  const entry = findEntry(library, id);
  if (!entry || entry.type !== 'file') throw new Error('Open a file before saving a version.');
  const snapshot = {id: newId(), code: entry.code, label: label || 'Manual save', createdAt: now()};
  entry.versions = [snapshot, ...(entry.versions || [])].slice(0, MAX_VERSIONS);
  entry.updatedAt = now();
  library.updatedAt = now();
  return snapshot;
}

export function restoreVersion(library, id, versionId) {
  const entry = findEntry(library, id);
  if (!entry || entry.type !== 'file') throw new Error('That file no longer exists.');
  const version = (entry.versions || []).find(item => item.id === versionId);
  if (!version) throw new Error('That version is no longer available.');
  const result = writeFile(library, id, version.code, {version: true, label: 'Before restore'});
  return result;
}

export function ensureProblemFolder(library, problem, {variant = false} = {}) {
  const normalized = normalizeProblem({...problem, variant: problem?.variant || variant});
  if (!normalized) throw new Error('A problem slug is required.');
  const existing = findProblemFolder(library, normalized.slug, normalized.variant);
  if (existing) {
    // Callers such as the extension may not have a published number,
    // difficulty, or title. Never downgrade metadata an earlier save knew.
    const genericTitle = prettyProblemName(normalized.slug);
    existing.problem = {
      ...existing.problem,
      ...normalized,
      title: normalized.title && normalized.title !== genericTitle
        ? normalized.title
        : existing.problem?.title || normalized.title || normalized.slug,
      number: normalized.number ?? existing.problem?.number ?? null,
      difficulty: normalized.difficulty || existing.problem?.difficulty || ''
    };
    existing.updatedAt = now();
    return existing;
  }
  const root = ensureFolder(library, 'LeetCode', 'root');
  const prefix = normalized.number ? String(normalized.number).padStart(4, '0') + '-' : '';
  const name = prefix + normalized.slug + (normalized.variant ? '-harder' : '');
  const folder = createFolder(library, {name, parentId: root.id, problem: normalized});
  folder.problem = normalized;
  return folder;
}

export function ensureProblemFile(library, problem, language, {variant = false, kind = 'solution'} = {}) {
  const folder = ensureProblemFolder(library, problem, {variant});
  const resolvedLanguage = LANGUAGE_EXTENSIONS[language] ? language : 'text';
  const fileName = kind + '.' + extensionFor(resolvedLanguage);
  let file = childFile(library, folder.id, fileName);
  if (!file) {
    file = createFile(library, {
      name: fileName,
      parentId: folder.id,
      language: resolvedLanguage,
      kind,
      problem: {...folder.problem, variant: Boolean(variant || folder.problem?.variant)}
    });
  } else {
    file.problem = {...folder.problem, variant: Boolean(variant || folder.problem?.variant)};
    file.language = resolvedLanguage;
    file.kind = kind;
  }
  return {folder, file, language: resolvedLanguage};
}

export function saveProblemCode(library, problem, language, code, {
  kind = 'solution',
  label = 'Saved',
  createVersion = true,
  verified = false,
  variant = false
} = {}) {
  const {folder, file} = ensureProblemFile(library, problem, language, {variant, kind});
  const result = writeFile(library, file.id, code, {version: createVersion, label: label || 'Saved'});
  if (verified) file.verified = true;
  file.problem = {...folder.problem};
  file.kind = kind;
  library.updatedAt = now();
  return {folder, file, changed: result.changed, snapshot: result.snapshot};
}

export function saveProblemDraft(library, problem, language, code, options = {}) {
  return saveProblemCode(library, problem, language, code, {
    ...options,
    kind: 'draft',
    createVersion: false
  });
}

export function listProblems(library) {
  return (library?.entries || [])
    .filter(entry => entry.type === 'folder' && entry.problem?.slug)
    .map(folder => {
      const files = descendants(library, folder.id).filter(entry => entry.type === 'file');
      return {
        folder,
        files,
        languages: [...new Set(files.map(file => file.language).filter(Boolean))],
        problem: folder.problem
      };
    })
    .sort((a, b) => (b.folder.updatedAt || '').localeCompare(a.folder.updatedAt || ''));
}

export function descendants(library, id) {
  const result = [];
  const queue = [id];
  const seen = new Set();
  while (queue.length) {
    const current = queue.shift();
    if (seen.has(current)) continue;
    seen.add(current);
    for (const entry of library.entries) {
      if (entry.parentId === current) {
        result.push(entry);
        if (entry.type === 'folder') queue.push(entry.id);
      }
    }
  }
  return result;
}

export function searchLibrary(library, query, scope = 'all') {
  const needle = String(query ?? '').trim().toLowerCase();
  const problemFolders = new Set((library?.entries || [])
    .filter(entry => entry.type === 'folder' && entry.problem?.slug)
    .flatMap(entry => [entry.id, ...descendants(library, entry.id).map(item => item.id)]));
  const matches = new Set();
  for (const entry of library?.entries || []) {
    if (scope === 'problems' && !problemFolders.has(entry.id) && !entry.problem) continue;
    if (scope === 'files' && problemFolders.has(entry.id)) continue;
    const path = pathFor(library, entry.id).toLowerCase();
    const title = entry.problem?.title?.toLowerCase() || '';
    const language = entry.language?.toLowerCase() || '';
    if (!needle || entry.name.toLowerCase().includes(needle) || path.includes(needle) || title.includes(needle) || language.includes(needle)) {
      matches.add(entry.id);
    }
  }
  if (needle) {
    // Keep ancestor folders visible so a matching nested file is reachable.
    for (const id of [...matches]) {
      let entry = findEntry(library, id);
      while (entry && entry.parentId !== 'root') {
        matches.add(entry.parentId);
        entry = findEntry(library, entry.parentId);
      }
    }
  }
  return matches;
}

export function saveNamedFile(name, language, code, storage = globalThis.localStorage) {
  const library = loadLibrary(storage);
  const folder = ensureFolder(library, 'Saved', 'root');
  const clean = safeName(name, 'Untitled');
  const base = baseFileName(clean).toLowerCase();
  const existing = library.entries.find(entry =>
    entry.type === 'file' &&
    entry.parentId === folder.id &&
    entry.language === language &&
    (baseFileName(entry.name).toLowerCase() === base || entry.name.toLowerCase() === clean.toLowerCase())
  );
  let file;
  if (existing) {
    const result = writeFile(library, existing.id, code, {version: true, label: 'Previous save'});
    file = result.entry;
  } else {
    file = createFile(library, {
      name: clean,
      parentId: folder.id,
      language,
      code,
      kind: 'file'
    });
  }
  saveLibrary(library, storage);
  return file;
}

export function findSavedFile(name, language, storage = globalThis.localStorage) {
  const library = loadLibrary(storage);
  const normalized = String(name ?? '').trim().toLowerCase();
  const base = baseFileName(normalized);
  return library.entries
    .filter(entry => entry.type === 'file' && entry.language === language &&
      (entry.name.toLowerCase() === normalized || baseFileName(entry.name).toLowerCase() === base))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
}

export function createProblemWorkspace(library, {
  slug,
  title,
  number = null,
  difficulty = '',
  language = 'javascript',
  code = ''
} = {}) {
  const cleanSlug = safeSlug(slug);
  if (!cleanSlug || !PROBLEM_SLUG.test(cleanSlug)) throw new Error('Use a lowercase problem slug, such as two-sum.');
  const problem = {
    slug: cleanSlug,
    title: String(title || prettyProblemName(cleanSlug)),
    number: Number.isFinite(Number(number)) && Number(number) > 0 ? Number(number) : null,
    difficulty
  };
  const folder = ensureProblemFolder(library, problem);
  const file = ensureProblemFile(library, problem, language, {kind: 'solution'}).file;
  // Opening an existing problem language should never blank out working code.
  if (code || !file.code) writeFile(library, file.id, code, {version: false});
  return {folder, file};
}

export function exportLibrary(library) {
  return JSON.stringify(normalizeLibrary(library), null, 2);
}

export function importLibrary(target, raw, {mode = 'replace'} = {}) {
  const incoming = normalizeLibrary(typeof raw === 'string' ? JSON.parse(raw) : raw);
  if (mode === 'replace') {
    target.entries = incoming.entries;
    target.ui = incoming.ui;
    target.updatedAt = now();
    return target;
  }
  // Merge by path. Existing files keep their versions; imported files with the
  // same path become a version instead of a second ambiguous copy.
  for (const source of incoming.entries.filter(entry => entry.type === 'folder')) {
    const path = pathSegments(incoming, source.id);
    let parentId = 'root';
    for (const segment of path) {
      const folder = ensureFolder(target, segment, parentId, source.problem || null);
      if (source.problem) folder.problem = source.problem;
      parentId = folder.id;
    }
  }
  for (const source of incoming.entries.filter(entry => entry.type === 'file')) {
    const path = pathSegments(incoming, source.id);
    const pieces = path.slice(0, -1);
    let parentId = 'root';
    for (const segment of pieces) parentId = ensureFolder(target, segment, parentId).id;
    let file = childFile(target, parentId, source.name);
    if (file) {
      writeFile(target, file.id, source.code, {version: source.code !== file.code, label: 'Imported'});
      if (source.problem) file.problem = source.problem;
      if (source.verified) file.verified = true;
    } else {
      file = createFile(target, {
        name: source.name,
        parentId,
        language: source.language,
        code: source.code,
        kind: source.kind,
        problem: source.problem,
        verified: source.verified
      });
      file.versions = source.versions || [];
    }
  }
  target.updatedAt = now();
  return target;
}

function ensurePathFile(library, pieces, code, {kind = 'file', language = '', source = ''} = {}) {
  if (!pieces.length) return null;
  let parentId = 'root';
  for (const piece of pieces.slice(0, -1)) {
    parentId = ensureFolder(library, piece, parentId).id;
  }
  const name = pieces[pieces.length - 1];
  let file = childFile(library, parentId, name);
  if (!file) {
    file = createFile(library, {
      name,
      parentId,
      language: language || languageFromFileName(name),
      code,
      kind
    });
  } else {
    writeFile(library, file.id, code);
  }
  if (source) file.source = source;
  return file;
}
