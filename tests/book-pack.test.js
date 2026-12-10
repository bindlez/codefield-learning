import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOK_FORMAT,
  BookPackError,
  bookPackFileName,
  bookPackOutline,
  bookPackStats,
  createBookPackDraft,
  exportBookPack,
  normalizeBookPack,
  readBookPack,
  toBookSlug,
  validateBookPack
} from '../sdk/book-pack/index.js';

function sample(overrides = {}) {
  return {
    format: BOOK_FORMAT,
    version: 1,
    id: 'learn-enough-ruby',
    title: 'Learn Enough Ruby to Be Dangerous',
    authors: ['Michael Hartl'],
    language: 'ruby',
    source: { format: 'pdf', fileName: 'hartl.pdf', pageCount: 825, rights: 'private' },
    chapters: [{
      id: 'chapter-1',
      number: 1,
      title: 'Hello, World!',
      sections: [
        { id: 'chapter-1-prose', type: 'prose', title: 'Ruby in a REPL', text: 'A REPL reads, evaluates, and prints.' },
        { id: 'chapter-1-code', type: 'code', caption: 'Listing 1.1', language: 'ruby', code: 'puts "hello, world!"', runnable: true },
        { id: 'chapter-1-exercise', type: 'checkpoint', prompt: 'What does puts return?', hints: ['It is not the string.'], verification: 'manual', language: 'ruby' }
      ]
    }],
    ...overrides
  };
}

test('book pack normalization keeps a stable portable shape', () => {
  const pack = normalizeBookPack(sample());
  assert.equal(pack.format, BOOK_FORMAT);
  assert.equal(pack.version, 1);
  assert.equal(pack.id, 'learn-enough-ruby');
  assert.equal(pack.chapters[0].id, 'chapter-1');
  assert.equal(pack.chapters[0].sections[1].type, 'code');
  assert.equal(pack.chapters[0].sections[1].language, 'ruby');
  assert.equal(pack.source.rights, 'private');
  assert.deepEqual(pack.authors, ['Michael Hartl']);
});

test('book pack validates chapter and section ids and explicit fields', () => {
  assert.deepEqual(validateBookPack(sample()), { ok: true, issues: [] });
  const duplicate = sample();
  duplicate.chapters[0].sections[1].id = 'chapter-1-prose';
  const invalid = validateBookPack(duplicate);
  assert.equal(invalid.ok, false);
  assert.match(invalid.issues.map(issue => issue.message).join(' '), /Duplicate section id/);
  assert.throws(() => normalizeBookPack({ ...sample(), format: 'not-a-book' }), BookPackError);
});

test('readBookPack parses JSON and export is valid JSON', () => {
  const pack = normalizeBookPack(sample());
  const text = exportBookPack(pack);
  assert.match(text, /"format": "codefield-book"/);
  const reread = readBookPack(text);
  assert.equal(reread.title, pack.title);
  assert.equal(bookPackFileName(reread), 'learn-enough-ruby.book.json');
});

test('book stats and outline count prose, code, and exercises', () => {
  const pack = normalizeBookPack(sample());
  const stats = bookPackStats(pack);
  assert.equal(stats.chapters, 1);
  assert.equal(stats.sections, 3);
  assert.equal(stats.code, 1);
  assert.equal(stats.checkpoints, 1);
  assert.ok(stats.words > 5);
  assert.equal(stats.minutes, 1);
  const outline = bookPackOutline(pack);
  assert.deepEqual(outline[0], {
    id: 'chapter-1',
    number: 1,
    title: 'Hello, World!',
    summary: '',
    sections: 3,
    code: 1,
    checkpoints: 1
  });
});

test('normalization removes blank sections and gives unique ids', () => {
  const pack = normalizeBookPack(sample({
    chapters: [{
      title: 'One',
      sections: [
        { type: 'prose', text: 'First' },
        { type: 'prose', text: 'Second' }
      ]
    }]
  }));
  assert.equal(pack.chapters[0].sections.length, 2);
  assert.notEqual(pack.chapters[0].sections[0].id, pack.chapters[0].sections[1].id);
});

test('a book without chapters is invalid and the starter draft is usable', () => {
  const empty = validateBookPack({ id: 'empty', title: 'Empty', chapters: [] });
  assert.equal(empty.ok, false);
  const draft = createBookPackDraft({ title: 'My Book', author: 'A. Reader', language: 'python' });
  assert.equal(validateBookPack(draft).ok, true);
  assert.equal(draft.language, 'python');
  assert.equal(draft.authors[0], 'A. Reader');
});

test('a study guide survives normalization and export', () => {
  const pack = normalizeBookPack(sample({
    metadata: {
      guide: {
        source: 'agent',
        overview: 'A guided path through the book.',
        goals: ['Run one listing.'],
        chapters: [{
          chapterId: 'chapter-1',
          focus: 'Read the first program.',
          objectives: ['Predict the output.'],
          question: 'What does puts return?',
          answer: 'nil'
        }]
      }
    }
  }));
  assert.equal(pack.metadata.guide.source, 'agent');
  assert.equal(pack.metadata.guide.chapters[0].chapterId, 'chapter-1');
  assert.match(pack.metadata.guide.chapters[0].answer, /nil/);
  assert.equal(readBookPack(exportBookPack(pack)).metadata.guide.goals[0], 'Run one listing.');
});

test('slugging is portable and predictable', () => {
  assert.equal(toBookSlug('Learn Enough Ruby to Be Dangerous'), 'learn-enough-ruby-to-be-dangerous');
  assert.equal(toBookSlug('C++ & C#'), 'c-c');
  assert.equal(toBookSlug(''), 'book');
});
