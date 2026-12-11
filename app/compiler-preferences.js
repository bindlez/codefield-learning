// The compiler surface should stay quiet by default. Rust always shows its
// exact diagnostic; every other language gets a short human message until the
// learner opts in to the full compiler text.
const KEY = 'codefield.compiler.plainAll';

export function plainCompilerMessages() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setPlainCompilerMessages(enabled) {
  try {
    localStorage.setItem(KEY, enabled ? '1' : '0');
  } catch {}
}

export function compilerFirstFor(language) {
  return String(language || '').toLowerCase() === 'rust' || plainCompilerMessages();
}
