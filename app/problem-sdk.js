/** Validate and normalize a portable Codefield problem definition. */
export function defineProblem(input) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Problem must be an object.');
  const required = ['id', 'title', 'statement', 'functionName', 'difficulty'];
  for (const key of required) if (typeof input[key] !== 'string' || !input[key].trim()) errors.push(key + ' is required');
  if (typeof input.id === 'string' && !/^[a-z][a-z0-9-]*$/.test(input.id)) errors.push('id must be a lowercase slug');
  if (typeof input.functionName === 'string' && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(input.functionName)) errors.push('functionName must be an identifier');
  if (!['Easy', 'Medium', 'Hard'].includes(input.difficulty)) errors.push('difficulty must be Easy, Medium, or Hard');
  if (!Array.isArray(input.params)) errors.push('params must be an array');
  else if (input.params.some(p => !p || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(p.name || '') || typeof p.type !== 'string' || !p.type.trim())) errors.push('each parameter needs a name and type');
  if (!input.returns || typeof input.returns.type !== 'string' || !input.returns.type.trim()) errors.push('return type is required');
  if (!Array.isArray(input.tags) || input.tags.some(t => typeof t !== 'string' || !t.trim())) errors.push('tags must be an array of names');
  if (!Array.isArray(input.tests) || input.tests.length === 0) errors.push('at least one test is required');
  else for (const [index, test] of input.tests.entries()) {
    if (!test || !Array.isArray(test.args) || test.args.length !== input.params?.length || !Object.hasOwn(test, 'expected')) errors.push('test ' + (index + 1) + ' needs one argument per parameter and an expected value');
  }
  if (errors.length) throw new TypeError(errors.join('; '));
  return {...input, id:input.id.trim(), title:input.title.trim(), tags:[...input.tags], params:input.params.map(p=>({...p})), tests:input.tests.map(t=>({...t, args:[...t.args]}))};
}

export function defineProblemSet(items) {
  if (!Array.isArray(items)) throw new TypeError('Problem set must be an array.');
  const problems = items.map(defineProblem), ids = new Set();
  for (const problem of problems) {
    if (ids.has(problem.id)) throw new TypeError('Duplicate problem id: ' + problem.id);
    ids.add(problem.id);
  }
  return problems;
}
export const PROBLEM_PACK_VERSION = 1;
export function makeProblemPack(problems) {
  return {format:'codefield-problem-pack',version:PROBLEM_PACK_VERSION,problems:defineProblemSet(problems)};
}
export function readProblemPack(pack) {
  if (!pack || pack.format !== 'codefield-problem-pack' || pack.version !== PROBLEM_PACK_VERSION) throw new TypeError('Expected a Codefield problem pack, version 1.');
  return makeProblemPack(pack.problems);
}
