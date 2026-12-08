// Local-only state for the Learning Lab. Nothing here is sent anywhere.

const STORAGE_KEY = 'codefield.learninglab.v1';

function safeStorage() {
  try { return window.localStorage; } catch { return null; }
}

function readState() {
  const storage = safeStorage();
  if (!storage) return {};
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export const state = readState();
state.myth ||= {};
state.interleave ||= {};

let saveTimer = 0;
export function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const storage = safeStorage();
    if (!storage) return;
    try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }, 120);
}
