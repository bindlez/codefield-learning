/**
 * Codefield Book Pack.
 *
 * A book is not a lesson with a longer title. It has a title, authorship,
 * front matter, chapters, page anchors, prose, listings and exercises. This
 * module keeps that model portable and dependency-free so the browser, the
 * importer and future sharing tools can agree on one format.
 *
 * The format deliberately does not contain a source PDF or EPUB. Source files
 * stay in the reader's local store; exported packs contain only the edited,
 * reusable book.
 */

export const BOOK_FORMAT = 'codefield-book';
export const BOOK_VERSION = 1;

export const BOOK_SECTION_TYPES = Object.freeze(['prose', 'code', 'checkpoint']);
export const BOOK_SOURCE_FORMATS = Object.freeze(['pdf', 'epub', 'manual']);

const LANGUAGE_PATTERN = /^[a-z][a-z0-9+#.-]*$/;
const MAX_ISSUES = 40;

export class BookPackError extends Error {
  constructor(message, issues = []) {
    super(message);
    this.name = 'BookPackError';
    this.issues = issues;
  }
}

function plainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function string(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function toBookSlug(value, fallback = 'book') {
  const slug = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return slug || fallback;
}

function uniqueId(ids, wanted, fallback) {
  const base = toBookSlug(wanted, fallback);
  let id = base;
  let number = 2;
  while (ids.has(id)) {
    id = `${base}-${number}`;
    number += 1;
  }
  ids.add(id);
  return id;
}

function arrayOfStrings(value) {
  if (!Array.isArray(value)) return [];
  return value.map(item => string(item)).filter(Boolean);
}

function sectionText(section) {
  if (section.type === 'code') return string(section.code);
  if (section.type === 'checkpoint') return [section.prompt, section.starter, section.expected].map(string).join(' ');
  return [section.title, section.text].map(string).join(' ');
}

export function validateBookPack(input) {
  const issues = [];
  const add = (path, message) => {
    if (issues.length < MAX_ISSUES) issues.push({ path, message });
  };
  if (!plainObject(input)) {
    add('$', 'A book pack must be a JSON object.');
    return { ok: false, issues };
  }
  if (input.format !== undefined && input.format !== BOOK_FORMAT) {
    add('format', `Expected "${BOOK_FORMAT}".`);
  }
  if (input.version !== undefined && input.version !== BOOK_VERSION) {
    add('version', `Expected version ${BOOK_VERSION}.`);
  }
  if (!string(input.id)) add('id', 'A book needs a stable id.');
  if (!string(input.title)) add('title', 'A book needs a title.');
  if (input.language !== undefined && !LANGUAGE_PATTERN.test(string(input.language))) {
    add('language', 'Use a lowercase language id such as ruby, javascript or python.');
  }
  if (input.source !== undefined && !plainObject(input.source)) add('source', 'Source metadata must be an object.');

  if (!Array.isArray(input.chapters) || !input.chapters.length) {
    add('chapters', 'A book needs at least one chapter.');
    return { ok: issues.length === 0, issues };
  }

  const chapterIds = new Set();
  const sectionIds = new Set();
  const ids = new Set();
  input.chapters.forEach((chapter, chapterIndex) => {
    const chapterPath = `chapters[${chapterIndex}]`;
    if (!plainObject(chapter)) {
      add(chapterPath, 'A chapter must be an object.');
      return;
    }
    const chapterId = string(chapter.id);
    if (!chapterId) add(`${chapterPath}.id`, 'A chapter needs an id.');
    else if (chapterIds.has(chapterId)) add(`${chapterPath}.id`, `Duplicate chapter id "${chapterId}".`);
    else chapterIds.add(chapterId);
    if (!string(chapter.title)) add(`${chapterPath}.title`, 'A chapter needs a title.');
    if (chapter.sections !== undefined && !Array.isArray(chapter.sections)) {
      add(`${chapterPath}.sections`, 'Chapter sections must be an array.');
      return;
    }
    for (const [sectionIndex, section] of (Array.isArray(chapter.sections) ? chapter.sections : []).entries()) {
      const sectionPath = `${chapterPath}.sections[${sectionIndex}]`;
      if (!plainObject(section)) {
        add(sectionPath, 'A section must be an object.');
        continue;
      }
      const sectionId = string(section.id);
      if (!sectionId) add(`${sectionPath}.id`, 'A section needs an id.');
      else if (sectionIds.has(sectionId)) add(`${sectionPath}.id`, `Duplicate section id "${sectionId}".`);
      else sectionIds.add(sectionId);
      if (!BOOK_SECTION_TYPES.includes(section.type)) {
        add(`${sectionPath}.type`, `Section type must be one of: ${BOOK_SECTION_TYPES.join(', ')}.`);
        continue;
      }
      if (section.type === 'prose') {
        if (!string(section.text) && !string(section.title)) add(sectionPath, 'A prose section needs text or a title.');
      } else if (section.type === 'code') {
        if (!string(section.code)) add(`${sectionPath}.code`, 'A code section needs code.');
        if (section.language !== undefined && !LANGUAGE_PATTERN.test(string(section.language))) {
          add(`${sectionPath}.language`, 'Use a lowercase language id such as ruby or javascript.');
        }
      } else {
        if (!string(section.prompt)) add(`${sectionPath}.prompt`, 'A checkpoint needs a prompt.');
        if (section.expected !== undefined && typeof section.expected !== 'string') {
          add(`${sectionPath}.expected`, 'Expected output must be a string when present.');
        }
        if (section.hints !== undefined && (!Array.isArray(section.hints) || section.hints.some(hint => typeof hint !== 'string'))) {
          add(`${sectionPath}.hints`, 'Hints must be an array of strings.');
        }
        if (section.verification !== undefined && !['output', 'manual'].includes(section.verification)) {
          add(`${sectionPath}.verification`, 'Verification must be "output" or "manual".');
        }
      }
      if (section.source !== undefined && !plainObject(section.source)) {
        add(`${sectionPath}.source`, 'Section source metadata must be an object.');
      }
    }
  });

  return { ok: issues.length === 0, issues };
}

export function assertBookPack(input) {
  const result = validateBookPack(input);
  if (!result.ok) {
    const first = result.issues[0];
    throw new BookPackError(`Invalid book pack${first ? ` at ${first.path}: ${first.message}` : '.'}`, result.issues);
  }
  return input;
}

export function readBookPack(source) {
  let value = source;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch (error) {
      throw new BookPackError(`The book pack is not valid JSON: ${error.message}`);
    }
  }
  const normalized = normalizeBookPack(value);
  assertBookPack(normalized);
  return normalized;
}

function normalizeSource(source, { importedAt } = {}) {
  const raw = plainObject(source) ? source : {};
  const format = BOOK_SOURCE_FORMATS.includes(raw.format) ? raw.format : 'manual';
  const pageCount = Number.isInteger(raw.pageCount) && raw.pageCount > 0 ? raw.pageCount : (Number.isInteger(raw.pages) && raw.pages > 0 ? raw.pages : null);
  return {
    format,
    fileName: string(raw.fileName),
    title: string(raw.title),
    author: string(raw.author),
    pageCount,
    importedAt: string(raw.importedAt) || importedAt || '',
    rights: raw.rights === 'shared' ? 'shared' : 'private',
    provenance: string(raw.provenance)
  };
}

function normalizeGuide(raw) {
  if (!plainObject(raw)) return null;
  const chapters = (Array.isArray(raw.chapters) ? raw.chapters : []).slice(0, 60).map(entry => {
    const item = plainObject(entry) ? entry : {};
    return {
      chapterId: string(item.chapterId),
      focus: string(item.focus).slice(0, 700),
      objectives: arrayOfStrings(item.objectives).slice(0, 6).map(value => value.slice(0, 240)),
      question: string(item.question).slice(0, 500),
      answer: string(item.answer).slice(0, 1200)
    };
  }).filter(entry => entry.chapterId);
  const overview = string(raw.overview).slice(0, 1600);
  if (!overview && !chapters.length) return null;
  return {
    version: 1,
    source: raw.source === 'agent' ? 'agent' : 'local',
    ...(string(raw.model) ? { model: string(raw.model).slice(0, 160) } : {}),
    overview,
    promise: string(raw.promise).slice(0, 700),
    level: ['beginner', 'intermediate', 'advanced', 'guided'].includes(string(raw.level)) ? string(raw.level) : 'guided',
    goals: arrayOfStrings(raw.goals).slice(0, 8).map(value => value.slice(0, 240)),
    chapters,
    nextSteps: arrayOfStrings(raw.nextSteps).slice(0, 8).map(value => value.slice(0, 240)),
    createdAt: string(raw.createdAt) || new Date().toISOString()
  };
}

function normalizeSection(section, ids, chapterId, index, bookLanguage) {
  const raw = plainObject(section) ? section : {};
  const type = BOOK_SECTION_TYPES.includes(raw.type) ? raw.type : (string(raw.code) ? 'code' : string(raw.prompt) ? 'checkpoint' : 'prose');
  const wantedId = string(raw.id) || `${chapterId}-${type}-${index + 1}`;
  const id = uniqueId(ids, wantedId, `${chapterId}-${type}-${index + 1}`);
  const source = plainObject(raw.source) ? {
    page: Number.isInteger(raw.source.page) && raw.source.page > 0 ? raw.source.page : null,
    pageEnd: Number.isInteger(raw.source.pageEnd) && raw.source.pageEnd > 0 ? raw.source.pageEnd : null
  } : undefined;
  const base = {
    id,
    type,
    ...(source && (source.page || source.pageEnd) ? { source } : {})
  };
  if (type === 'code') {
    const language = string(raw.language) || bookLanguage;
    const code = string(raw.code).replace(/^\n+|\n+$/g, '');
    return {
      ...base,
      ...(string(raw.caption) ? { caption: string(raw.caption) } : {}),
      language: LANGUAGE_PATTERN.test(language) ? language : bookLanguage,
      runnable: raw.runnable === true,
      ...(raw.runnable === false ? { runnable: false } : {}),
      code
    };
  }
  if (type === 'checkpoint') {
    const expected = typeof raw.expected === 'string' ? raw.expected : '';
    return {
      ...base,
      prompt: string(raw.prompt),
      ...(string(raw.title) ? { title: string(raw.title) } : {}),
      ...(string(raw.starter) ? { starter: string(raw.starter).replace(/^\n+|\n+$/g, '') } : {}),
      ...(expected ? { expected } : {}),
      ...(Array.isArray(raw.hints) ? { hints: arrayOfStrings(raw.hints) } : {}),
      language: LANGUAGE_PATTERN.test(string(raw.language)) ? string(raw.language) : bookLanguage,
      verification: expected ? 'output' : 'manual'
    };
  }
  return {
    ...base,
    ...(string(raw.title) ? { title: string(raw.title) } : {}),
    text: string(raw.text)
  };
}

/**
 * Return a deeply normalized copy. Normalization is for authoring and import:
 * it adds ids and trims fields, while validation remains a separate operation.
 */
export function normalizeBookPack(input, options = {}) {
  if (!plainObject(input)) throw new BookPackError('A book pack must be a JSON object.');
  if (input.format !== undefined && input.format !== BOOK_FORMAT) {
    throw new BookPackError(`Expected a ${BOOK_FORMAT} document.`);
  }
  const title = string(input.title) || 'Untitled book';
  const id = toBookSlug(string(input.id) || title, 'book');
  const language = LANGUAGE_PATTERN.test(string(input.language)) ? string(input.language) : 'javascript';
  const chapterIds = new Set();
  const sectionIds = new Set();
  const chapters = (Array.isArray(input.chapters) ? input.chapters : []).map((chapter, chapterIndex) => {
    const raw = plainObject(chapter) ? chapter : {};
    const wantedId = string(raw.id) || `chapter-${chapterIndex + 1}`;
    const chapterId = uniqueId(chapterIds, wantedId, `chapter-${chapterIndex + 1}`);
    const sections = (Array.isArray(raw.sections) ? raw.sections : []).map((section, sectionIndex) =>
      normalizeSection(section, sectionIds, chapterId, sectionIndex, language)
    );
    return {
      id: chapterId,
      number: Number.isInteger(raw.number) && raw.number > 0 ? raw.number : chapterIndex + 1,
      title: string(raw.title) || `Chapter ${chapterIndex + 1}`,
      ...(string(raw.summary) ? { summary: string(raw.summary) } : {}),
      ...(plainObject(raw.source) ? {
        source: {
          pageStart: Number.isInteger(raw.source.pageStart) ? raw.source.pageStart : null,
          pageEnd: Number.isInteger(raw.source.pageEnd) ? raw.source.pageEnd : null
        }
      } : {}),
      sections
    };
  });
  const guide = plainObject(input.metadata) ? normalizeGuide(input.metadata.guide) : null;
  const metadata = plainObject(input.metadata) ? {
    ...(string(input.metadata.description) ? { description: string(input.metadata.description) } : {}),
    ...(Array.isArray(input.metadata.tags) ? { tags: arrayOfStrings(input.metadata.tags) } : {}),
    ...(string(input.metadata.rightsNote) ? { rightsNote: string(input.metadata.rightsNote) } : {}),
    ...(guide ? { guide } : {})
  } : {};
  return {
    format: BOOK_FORMAT,
    version: BOOK_VERSION,
    id,
    title,
    ...(string(input.subtitle) ? { subtitle: string(input.subtitle) } : {}),
    authors: arrayOfStrings(input.authors),
    language,
    source: normalizeSource(input.source, options),
    chapters,
    metadata
  };
}

export function createBookPackDraft({ title = 'Untitled book', author = '', language = 'javascript' } = {}) {
  return normalizeBookPack({
    title,
    authors: author ? [author] : [],
    language,
    source: { format: 'manual' },
    chapters: [{
      title: 'Chapter 1',
      sections: [{ type: 'prose', title: 'Start here', text: '' }]
    }]
  });
}

export function bookPackStats(pack) {
  const chapters = Array.isArray(pack?.chapters) ? pack.chapters : [];
  let sections = 0;
  let code = 0;
  let checkpoints = 0;
  let words = 0;
  let codeLines = 0;
  for (const chapter of chapters) {
    for (const section of Array.isArray(chapter.sections) ? chapter.sections : []) {
      sections += 1;
      if (section.type === 'code') {
        code += 1;
        codeLines += String(section.code || '').split('\n').length;
        words += String(section.caption || '').split(/\s+/).filter(Boolean).length;
      } else if (section.type === 'checkpoint') {
        checkpoints += 1;
        words += [section.prompt, ...(section.hints || [])].join(' ').split(/\s+/).filter(Boolean).length;
      } else {
        words += [section.title, section.text].join(' ').split(/\s+/).filter(Boolean).length;
      }
    }
  }
  return {
    chapters: chapters.length,
    sections,
    code,
    checkpoints,
    words,
    codeLines,
    minutes: Math.max(1, Math.round(words / 200))
  };
}

export function bookPackOutline(pack) {
  return (Array.isArray(pack?.chapters) ? pack.chapters : []).map(chapter => {
    const sections = Array.isArray(chapter.sections) ? chapter.sections : [];
    return {
      id: chapter.id,
      number: chapter.number,
      title: chapter.title,
      summary: chapter.summary || '',
      sections: sections.length,
      code: sections.filter(section => section.type === 'code').length,
      checkpoints: sections.filter(section => section.type === 'checkpoint').length
    };
  });
}

export function exportBookPack(pack) {
  const normalized = normalizeBookPack(pack);
  assertBookPack(normalized);
  return JSON.stringify(normalized, null, 2) + '\n';
}

export function bookPackFileName(pack) {
  return `${toBookSlug(pack?.id || pack?.title || 'book')}.book.json`;
}

