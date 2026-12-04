// Voice safety policy for the core command surface.
//
// Speech is easy to trigger by accident, so a spoken edit that replaces or
// deletes code, or that spans more than one line, is never applied on the first
// transcript. The caller shows the proposed edit and confirms it, and this
// module keeps that rule in one testable place.

const DESTRUCTIVE = new Set(['delete', 'replace']);

export function needsVoiceConfirmation(kind = 'insert', text = '') {
  if (DESTRUCTIVE.has(kind)) return true;
  const body = String(text || '').trim();
  return body.includes('\n') || body.length > 240;
}

// Apply a transcript the learner explicitly confirmed, as one undoable edit.
export function confirmVoiceCommand(kind, editor, text) {
  if (!editor || typeof editor.insert !== 'function') return { ok: false, error: 'Open an editor first.' };
  const body = String(text || '');
  if (!body) return { ok: false, error: 'Nothing to confirm.' };
  try {
    editor.insert(body);
    return { ok: true, inserted: body };
  } catch (error) {
    return { ok: false, error: error?.message || 'The edit could not be applied.' };
  }
}

// Map a provider's recognizer result onto the text the grammar should read.
// Providers may report partial results, so the newest transcript wins.
export function transcriptFrom(events = [], index = events.length - 1) {
  const event = events[Math.max(0, index)];
  if (!event) return '';
  const alternative = event.results?.[0]?.[0];
  return String(alternative?.transcript ?? event.transcript ?? '').trim();
}
