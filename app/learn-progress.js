// One owner for the Learn progress key and its local-only serialization.
// The Learning Lab reads the same record to show completed lessons.

export const LEARN_PROGRESS_KEY = 'codefield.learn.v1';

export function readLearnProgress(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(LEARN_PROGRESS_KEY) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

export function writeLearnProgress(progress, storage = globalThis.localStorage) {
  try {
    storage?.setItem(LEARN_PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}