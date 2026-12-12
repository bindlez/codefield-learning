// One policy for the lesson Learn opens before any pack has loaded. The early
// preload in learn.html reads the generated languageStarts map, so keep that
// map derived from the same ordered list as this selector.

export function firstLessonForLanguage(ordered, language) {
  if (!language) return null;
  return ordered.find(lesson => lesson.language === language) || null;
}

export function initialLessonId({
  requested = '',
  language = '',
  saved = '',
  ordered = [],
  hasLesson = () => false
} = {}) {
  if (requested && hasLesson(requested)) return requested;
  const languageStart = firstLessonForLanguage(ordered, language);
  if (languageStart) return languageStart.id;
  if (saved && hasLesson(saved)) return saved;
  return ordered[0]?.id || '';
}

export function languageStarts(ordered, supported = null) {
  const starts = {};
  for (const lesson of ordered) {
    if (!lesson.language) continue;
    if (supported && !Object.hasOwn(supported, lesson.language)) continue;
    if (!Object.hasOwn(starts, lesson.language)) starts[lesson.language] = lesson.id;
  }
  return starts;
}
