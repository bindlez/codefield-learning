import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialLessonId, languageStarts } from '../app/learn-initial.js';

const ordered = [
  { id: 'welcome', language: 'javascript', track: 'start' },
  { id: 'arrays-loops', language: 'javascript', track: 'core' },
  { id: 'rust-first-steps', language: 'rust', track: 'rust' },
  { id: 'rust-ownership', language: 'rust', track: 'rust' }
];
const hasLesson = id => ordered.some(lesson => lesson.id === id);

test('a known requested lesson wins over language and saved progress', () => {
  assert.equal(initialLessonId({
    requested: 'arrays-loops', language: 'rust', saved: 'rust-first-steps', ordered, hasLesson
  }), 'arrays-loops');
});

test('a language opens its first lesson when no lesson is requested', () => {
  assert.equal(initialLessonId({
    language: 'rust', saved: 'arrays-loops', ordered, hasLesson
  }), 'rust-first-steps');
});

test('saved progress is used when the requested lesson and language are missing', () => {
  assert.equal(initialLessonId({
    requested: 'not-a-lesson', saved: 'rust-first-steps', ordered, hasLesson
  }), 'rust-first-steps');
});

test('the first ordered lesson is the final fallback', () => {
  assert.equal(initialLessonId({ ordered, hasLesson }), 'welcome');
});

test('language starts keep the ordered first lesson and can filter supported languages', () => {
  assert.deepEqual(languageStarts(ordered), {
    javascript: 'welcome', rust: 'rust-first-steps'
  });
  assert.deepEqual(languageStarts(ordered, { rust: 'Rust' }), {
    rust: 'rust-first-steps'
  });
});
