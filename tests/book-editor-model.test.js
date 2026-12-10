import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createChapter,
  createCheckpointSection,
  createCodeSection,
  createProseSection,
  filterLibrary,
  moveChapter,
  moveSection,
  removeChapter,
  removeSection,
  renumberChapters,
  searchBook
} from '../app/book-editor-model.js';

function book() {
  return {
    id: 'sample',
    title: 'Sample Book',
    language: 'ruby',
    chapters: [
      {
        id: 'chapter-1',
        number: 1,
        title: 'Hello, World!',
        summary: 'A first program.',
        sections: [
          { id: 'p1', type: 'prose', title: 'Start', text: 'Read the page, then run it.' },
          { id: 'c1', type: 'code', caption: 'Listing 1.1', language: 'ruby', code: 'puts "hello"', runnable: true },
          { id: 'e1', type: 'checkpoint', prompt: 'Print ok.', hints: ['Use a string.'], language: 'ruby', verification: 'manual' }
        ]
      },
      {
        id: 'chapter-2',
        number: 2,
        title: 'Strings',
        sections: [{ id: 'p2', type: 'prose', text: 'Strings are ordered characters.' }]
      }
    ]
  };
}

test('new chapters and sections get stable unique ids', () => {
  const source = book();
  const chapter = createChapter(source);
  assert.equal(chapter.id, 'chapter-3');
  assert.equal(chapter.number, 3);
  assert.equal(chapter.sections[0].type, 'prose');
  assert.equal(chapter.sections[0].id, 'section-1');
  const second = createChapter(source, { extraChapters: [chapter] });
  assert.equal(second.id, 'chapter-4');
  assert.equal(second.sections[0].id, 'section-2');
  const prose = createProseSection(source, { extraSections: [chapter.sections[0], second.sections[0]] });
  assert.equal(prose.id, 'section-3');
  const listing = createCodeSection(source, { language: 'ruby', extraSections: [chapter.sections[0], second.sections[0], prose] });
  assert.equal(listing.id, 'section-4');
  assert.equal(listing.type, 'code');
  assert.equal(listing.code, '# New listing');
  assert.equal(createCodeSection(source, { language: 'javascript' }).code, '// New listing');
  const exercise = createCheckpointSection(source, { extraSections: [chapter.sections[0], second.sections[0], prose, listing] });
  assert.equal(exercise.id, 'section-5');
  assert.equal(exercise.type, 'checkpoint');
  assert.equal(exercise.prompt, 'New exercise');
});

test('chapters move and renumber without losing data', () => {
  const moved = moveChapter(book().chapters, 'chapter-2', -1);
  assert.deepEqual(moved.map(chapter => chapter.id), ['chapter-2', 'chapter-1']);
  assert.deepEqual(moved.map(chapter => chapter.number), [1, 2]);
  assert.equal(moved[0].sections[0].id, 'p2');
  assert.deepEqual(moveChapter(book().chapters, 'chapter-1', -1).map(chapter => chapter.id), ['chapter-1', 'chapter-2']);
  assert.equal(removeChapter(book().chapters, 'chapter-1').length, 1);
  assert.equal(removeChapter(book().chapters, 'missing').length, 2);
  const one = [{ id: 'only', title: 'Only' }];
  assert.deepEqual(removeChapter(one, 'only'), one);
  assert.deepEqual(renumberChapters([{ title: 'x' }, { title: 'y' }]).map(chapter => chapter.number), [1, 2]);
});

test('sections move and keep the last section safe', () => {
  const sections = book().chapters[0].sections;
  assert.deepEqual(moveSection(sections, 'e1', -1).map(section => section.id), ['p1', 'e1', 'c1']);
  assert.deepEqual(moveSection(sections, 'p1', -1).map(section => section.id), ['p1', 'c1', 'e1']);
  assert.equal(removeSection(sections, 'c1').length, 2);
  assert.deepEqual(removeSection([sections[0]], 'p1'), [sections[0]]);
});

test('book search finds chapters, prose, listings, and exercises', () => {
  const source = book();
  assert.ok(searchBook(source, 'hello').some(result => result.sectionId === 'c1'));
  assert.ok(searchBook(source, 'first program').some(result => result.type === 'chapter' && result.chapterId === 'chapter-1'));
  assert.ok(searchBook(source, 'ordered characters').some(result => result.sectionId === 'p2'));
  assert.ok(searchBook(source, 'listing 1.1').some(result => result.sectionId === 'c1'));
  assert.ok(searchBook(source, 'USE A STRING').some(result => result.sectionId === 'e1'));
  assert.equal(searchBook(source, 'nothing here').length, 0);
  assert.equal(searchBook(source, '   ').length, 0);
  assert.equal(searchBook(source, 'e', { limit: 2 }).length, 2);
});

test('library filtering matches title, author, and language', () => {
  const records = [
    { id: 'a', book: { title: 'Ruby Notes', authors: ['A. Writer'], language: 'ruby' } },
    { id: 'b', book: { title: 'Python Path', authors: ['B. Coder'], language: 'python' } }
  ];
  assert.deepEqual(filterLibrary(records, 'ruby').map(record => record.id), ['a']);
  assert.deepEqual(filterLibrary(records, 'writer').map(record => record.id), ['a']);
  assert.deepEqual(filterLibrary(records, 'PYTHON').map(record => record.id), ['b']);
  assert.equal(filterLibrary(records, '').length, 2);
  assert.equal(filterLibrary(records, 'missing').length, 0);
});
