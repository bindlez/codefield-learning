// A tiny, dependency-free highlighter for code that is not inside the editor
// (AI answers, debug notes). It reuses the same token names as the editor so
// the palette the learner picks applies to every piece of code in the app.
const KEYWORDS = new Set(('const let var function return if else for while do switch case break continue '
  + 'class new import from export default async await yield try catch finally throw typeof instanceof in of '
  + 'def end then begin rescue raise ensure module require include extend unless until elsif when next redo '
  + 'fn pub struct enum impl trait use mut ref self super where match loop move dyn unsafe crate mod '
  + 'package func type interface map chan go defer select range fallthrough '
  + 'public private protected static final void int long short byte float double char boolean bool string '
  + 'true false null nil none undefined this echo print lambda with as is not and or pass global '
  + 'val var override abstract sealed record namespace using throws extends implements').split(' '));

const PLAIN_LANGS = new Set(['text', 'txt', 'plain', 'plaintext', 'output', 'console', 'log', 'diff', 'markdown', 'md']);

const escapeHtml = value => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

const isWordStart = ch => /[A-Za-z_$@]/.test(ch);
const isWord = ch => /[A-Za-z0-9_$]/.test(ch);

export function highlightCode(source, language = '') {
  const text = String(source ?? '');
  const lang = String(language || '').toLowerCase();
  if (PLAIN_LANGS.has(lang)) return escapeHtml(text);
  let out = '';
  let i = 0;
  let prev = '';
  const emit = (cls, chunk) => {
    if (!chunk) return;
    out += cls ? `<span class="code-token-${cls}">${escapeHtml(chunk)}</span>` : escapeHtml(chunk);
    const trimmed = chunk.trimEnd();
    if (trimmed) prev = trimmed.slice(-1);
  };
  const until = (marker, from) => {
    const found = text.indexOf(marker, from);
    return found < 0 ? text.length : found + marker.length;
  };
  const lineEnd = from => {
    const found = text.indexOf('\n', from);
    return found < 0 ? text.length : found;
  };
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '/' && next === '/') { const stop = lineEnd(i); emit('comment', text.slice(i, stop)); i = stop; continue; }
    if (ch === '#' && (lang === 'py' || lang === 'python' || lang === 'rb' || lang === 'ruby' || lang === 'sh' || lang === 'bash' || lang === 'shell' || !lang)) { const stop = lineEnd(i); emit('comment', text.slice(i, stop)); i = stop; continue; }
    if (ch === '-' && next === '-') { const stop = lineEnd(i); emit('comment', text.slice(i, stop)); i = stop; continue; }
    if (ch === '/' && next === '*') { const stop = until('*/', i + 2); emit('comment', text.slice(i, stop)); i = stop; continue; }
    if (ch === '"' || ch === "'" || ch === '`') {
      let stop = i + 1;
      while (stop < text.length) {
        if (text[stop] === '\\') { stop += 2; continue; }
        if (text[stop] === ch) { stop += 1; break; }
        if (text[stop] === '\n' && ch !== '`') break;
        stop += 1;
      }
      emit('string', text.slice(i, stop));
      i = stop;
      continue;
    }
    if (/\s/.test(ch)) {
      let stop = i + 1;
      while (stop < text.length && /\s/.test(text[stop])) stop += 1;
      out += escapeHtml(text.slice(i, stop));
      i = stop;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let stop = i + 1;
      while (stop < text.length && /[0-9A-Za-z_.]/.test(text[stop])) stop += 1;
      emit('number', text.slice(i, stop));
      i = stop;
      continue;
    }
    if (isWordStart(ch)) {
      let stop = i + 1;
      while (stop < text.length && isWord(text[stop])) stop += 1;
      const word = text.slice(i, stop);
      const after = text[stop];
      const dotted = prev === '.';
      let cls;
      if (KEYWORDS.has(word)) cls = 'keyword';
      else if (dotted) cls = after === '(' ? 'method-generic' : 'property';
      else if (after === '(') cls = 'function';
      else if (/^[A-Z][A-Z0-9_]+$/.test(word)) cls = 'constant';
      else if (/^[A-Z]/.test(word)) cls = 'type';
      else cls = 'identifier';
      emit(cls, word);
      i = stop;
      continue;
    }
    if ('+-*/%=<>!&|^~?'.includes(ch)) { emit('operator', ch); i += 1; continue; }
    if ('(){}[].,;:'.includes(ch)) { emit('punctuation', ch); i += 1; continue; }
    out += escapeHtml(ch);
    prev = ch;
    i += 1;
  }
  return out;
}
