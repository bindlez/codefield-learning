export function seedDetail(problem) {
  const params = problem.params || [];
  const snippets = {
    javascript: problem.starter || '',
    ruby: '',
    python: '',
    python3: '',
    rust: '',
    c: '',
    cpp: '',
    csharp: '',
    java: '',
    crystal: '',
    go: '',
    elixir: '',
    ...(problem.snippets || {})
  };
  return {
    id: String(problem.number),
    number: problem.number,
    title: problem.title,
    slug: problem.id,
    difficulty: problem.difficulty,
    paidOnly: false,
    content: `<p>${problem.statement}</p>`,
    examples: problem.examples || [],
    hints: problem.hints || [],
    tags: (problem.tags || []).map(name => ({ name, slug: name.toLowerCase().replace(/\s+/g, '-') })),
    snippets,
    meta: JSON.stringify({ name: problem.functionName, params, return: problem.returns }),
    exampleTestcases: '',
    tests: problem.tests,
    functionName: problem.functionName,
    params,
    returns: problem.returns,
    starter: problem.starter,
    solution: problem.solution,
    solutions: problem.solutions || {},
    language: problem.language,
    categoryTitle: 'Codefield practice',
    url: problem.url,
    source: 'seed'
  };
}


export function filterCatalog(questions, {query='', difficulty='', tag='', skip=0, limit=60}) {
  const needle = query.trim().toLowerCase().replace(/\s+/g, '-');
  const wantedTag = String(tag || '').trim().toLowerCase();
  const matches = questions.filter(item => {
    const title = String(item.title || '').toLowerCase().replace(/\s+/g, '-');
    const tagHit = !wantedTag || item.tags.some(topic =>
      String(topic.slug || '').toLowerCase() === wantedTag || String(topic.name || '').toLowerCase().replace(/\s+/g, '-') === wantedTag
    );
    const queryHit = !needle || item.id === needle || item.slug.includes(needle) || title.includes(needle) ||
      item.tags.some(topic => String(topic.slug || '').includes(needle) || String(topic.name || '').toLowerCase().replace(/\s+/g, '-').includes(needle));
    return (!difficulty || item.difficulty.toLowerCase() === difficulty.toLowerCase()) && tagHit && queryHit;
  });
  const offset = Number(skip);
  return {total:matches.length, questions:matches.slice(offset, offset + Number(limit)), source:'snapshot'};
}
