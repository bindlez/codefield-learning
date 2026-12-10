import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookProgressPercent, isFrontMatterChapter, pruneBookProgress } from '../app/book-progress.js';

const book = {
  chapters: [
    { id: 'preface', title: 'Preface' },
    { id: 'author', title: 'About the Author' },
    { id: 'chapter-1', title: 'Hello, World!' },
    { id: 'chapter-2', title: 'Strings' }
  ]
};

test('front matter is displayable but does not count as reading progress', () => {
  assert.equal(isFrontMatterChapter(book.chapters[0]), true);
  assert.equal(isFrontMatterChapter(book.chapters[1]), true);
  assert.equal(isFrontMatterChapter(book.chapters[2]), false);
  assert.equal(isFrontMatterChapter({ title: 'Introduction' }), false);
  assert.equal(bookProgressPercent(book, { completedChapters: [] }), 0);
  assert.equal(bookProgressPercent(book, { completedChapters: ['preface'] }), 0);
  assert.equal(bookProgressPercent(book, { completedChapters: ['chapter-1'] }), 50);
  assert.equal(bookProgressPercent(book, { completedChapters: ['chapter-1', 'chapter-2'] }), 100);
});

test('progress drops ids that the current book no longer contains', () => {
  const progressBook = {
    chapters: [
      { id: 'chapter-1', title: 'One', sections: [{ id: 'checkpoint-1', type: 'checkpoint' }] },
      { id: 'chapter-2', title: 'Two', sections: [] }
    ]
  };
  const pruned = pruneBookProgress(progressBook, {
    completedChapters: ['chapter-1', 'removed-chapter'],
    completedCheckpoints: ['checkpoint-1', 'removed-checkpoint'],
    lastChapterId: 'removed-chapter'
  });
  assert.deepEqual(pruned.completedChapters, ['chapter-1']);
  assert.deepEqual(pruned.completedCheckpoints, ['checkpoint-1']);
  assert.equal(pruned.lastChapterId, '');
});

