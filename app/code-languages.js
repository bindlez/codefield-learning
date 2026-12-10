// One vocabulary for the editor, the runner and Book Studio. The runner's
// language map is the source of truth; Book Studio keeps its preferred order.
export const CODE_LANGUAGES = Object.freeze({
  javascript: 'JavaScript',
  ruby: 'Ruby',
  python: 'Python',
  go: 'Go',
  rust: 'Rust',
  c: 'C',
  cpp: 'C++',
  csharp: 'C#',
  java: 'Java',
  crystal: 'Crystal',
  elixir: 'Elixir'
});

const BOOK_LANGUAGE_ORDER = ['ruby', 'javascript', 'python', 'rust', 'go', 'c', 'cpp', 'csharp', 'java', 'crystal', 'elixir'];

export const CODE_LANGUAGE_OPTIONS = Object.freeze(
  BOOK_LANGUAGE_ORDER.filter(id => CODE_LANGUAGES[id]).map(id => [id, CODE_LANGUAGES[id]])
);
