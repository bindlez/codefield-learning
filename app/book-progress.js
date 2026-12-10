const KEY = 'codefield.books.progress.v1';
export const BOOK_PROGRESS_EVENT = 'codefield:book-progress';

function storage() {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

export function readBookProgress(bookId) {
  const fallback = { completedChapters: [], completedCheckpoints: [], lastChapterId: '', updatedAt: '' };
  const store = storage();
  if (!store) return fallback;
  try {
    const all = JSON.parse(store.getItem(KEY) || '{}');
    const value = all && typeof all === 'object' ? all[bookId] : null;
    if (!value || typeof value !== 'object') return fallback;
    return {
      completedChapters: Array.isArray(value.completedChapters) ? [...new Set(value.completedChapters.filter(item => typeof item === 'string'))] : [],
      completedCheckpoints: Array.isArray(value.completedCheckpoints) ? [...new Set(value.completedCheckpoints.filter(item => typeof item === 'string'))] : [],
      lastChapterId: typeof value.lastChapterId === 'string' ? value.lastChapterId : '',
      updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : ''
    };
  } catch {
    return fallback;
  }
}

export function writeBookProgress(bookId, progress) {
  const store = storage();
  if (!store) return progress;
  const next = {
    completedChapters: [...new Set((progress?.completedChapters || []).filter(item => typeof item === 'string'))],
    completedCheckpoints: [...new Set((progress?.completedCheckpoints || []).filter(item => typeof item === 'string'))],
    lastChapterId: typeof progress?.lastChapterId === 'string' ? progress.lastChapterId : '',
    updatedAt: new Date().toISOString()
  };
  let all = {};
  try { all = JSON.parse(store.getItem(KEY) || '{}') || {}; } catch {}
  all[bookId] = next;
  store.setItem(KEY, JSON.stringify(all));
  try { window.dispatchEvent(new CustomEvent(BOOK_PROGRESS_EVENT, { detail: { bookId, progress: next } })); } catch {}
  return next;
}

export function toggleChapterProgress(bookId, chapterId) {
  const progress = readBookProgress(bookId);
  const set = new Set(progress.completedChapters);
  if (set.has(chapterId)) set.delete(chapterId); else set.add(chapterId);
  return writeBookProgress(bookId, { ...progress, completedChapters: [...set], lastChapterId: chapterId });
}

export function toggleCheckpointProgress(bookId, checkpointId) {
  const progress = readBookProgress(bookId);
  const set = new Set(progress.completedCheckpoints);
  if (set.has(checkpointId)) set.delete(checkpointId); else set.add(checkpointId);
  return writeBookProgress(bookId, { ...progress, completedCheckpoints: [...set] });
}

export function setLastChapter(bookId, chapterId) {
  const progress = readBookProgress(bookId);
  return writeBookProgress(bookId, { ...progress, lastChapterId: chapterId });
}

export function isFrontMatterChapter(chapter) {
  const title = String(chapter?.title || '').trim();
  return /^(?:Preface|Foreword|Acknowledg(?:e)?ments?|About the Author|Dedication|Contents|Copyright|Title Page|Praise for\b)/i.test(title);
}

export function pruneBookProgress(book, progress = {}) {
  const chapters = book?.chapters || [];
  const chapterIds = new Set(chapters.map(chapter => chapter.id).filter(Boolean));
  const checkpointIds = new Set(chapters.flatMap(chapter =>
    (chapter.sections || []).filter(section => section.type === 'checkpoint').map(section => section.id)
  ).filter(Boolean));
  const completedChapters = [...new Set((progress?.completedChapters || []).filter(id => chapterIds.has(id)))];
  const completedCheckpoints = [...new Set((progress?.completedCheckpoints || []).filter(id => checkpointIds.has(id)))];
  return {
    completedChapters,
    completedCheckpoints,
    lastChapterId: chapterIds.has(progress?.lastChapterId) ? progress.lastChapterId : '',
    updatedAt: typeof progress?.updatedAt === 'string' ? progress.updatedAt : ''
  };
}

export function bookProgressPercent(book, progress) {
  const chapters = book?.chapters || [];
  const tracked = chapters.filter(chapter => !isFrontMatterChapter(chapter));
  const chapterIds = (tracked.length ? tracked : chapters).map(chapter => chapter.id);
  if (!chapterIds.length) return 0;
  const done = new Set(progress?.completedChapters || []);
  return Math.round(chapterIds.filter(id => done.has(id)).length / chapterIds.length * 100);
}
