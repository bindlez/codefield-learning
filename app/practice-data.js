import {filterCatalog, seedDetail} from './catalog.js';
import {problems} from './problems.js';
import {defineProblem} from './problem-sdk.js';
import { originalProblems } from './original-problems.js';
import { problemIds } from './content/problem-index.js';


let index;
export async function catalogIndex() {
  if (!index) {
    index = fetch(new URL('./catalog.json', import.meta.url)).then(async response => {
      if (!response.ok) throw Error('Could not read the bundled catalog.');
      return (await response.json()).questions;
    }).catch(error => { index = null; throw error; });
  }
  return index;
}

export async function practiceData(route, parameters, signal) {
  const query = new URLSearchParams(parameters);
  if (route !== 'problems') {
    const slug = (query.get('slug') || query.get('q') || '').trim();
    const fromOriginal = originalProblems.find(p=>p.id===slug);
    // The generated index keeps this check cheap: only a known content problem
    // pays for the curriculum import. A broken pack must not break the catalog.
    let bundledProblems = [];
    if (!fromOriginal && problemIds.has(slug)) {
      try { bundledProblems = (await import('./content/index.js')).bundledProblems; }
      catch { bundledProblems = []; }
    }
    const authored = fromOriginal || bundledProblems.find(p=>p.id===slug);
    if(authored){const detail=seedDetail(authored);return {...detail,id:authored.id,slug:authored.id,source:fromOriginal?'authored':'sdk'};}
    try { const stored = JSON.parse(localStorage.getItem('codefield.authored.problems.v1') || '[]'); const found = stored.find(p => p.id === slug); if (found) { const problem = defineProblem(found); const detail = seedDetail(problem); return {...detail, id:problem.id, slug:problem.id, source:'authored', content:'<p>'+problem.statement.replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/\n/g,'<br>')+'</p>'}; } } catch {}
  }
  try {
    const response = await fetch('/api/leetcode/' + route + '?' + query, {signal});
    if (response.ok && response.headers.get('content-type')?.includes('application/json')) return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
  }
  const questions = await catalogIndex();
  if (route === 'problems') return filterCatalog(questions, Object.fromEntries(query));
  const input = (query.get('slug') || query.get('q') || '').trim().toLowerCase();
  const slug = input.match(/^https?:\/\/(?:www\.)?leetcode\.com\/problems\/([\w-]+)/)?.[1] || input;
  const item = questions.find(entry => entry.slug === slug || entry.id === slug);
  if (!item) throw Error('No matching problem. Try its number, slug or LeetCode URL.');
  const seed = problems.find(problem => problem.id === item.slug);
  if (seed) return seedDetail(seed);
  const content = item.paidOnly ? 'Open this problem on LeetCode with your Premium account.' :
    'Open on LeetCode to read the statement. Run the Codefield workspace server for live statement imports.';
  return {...item, source:'snapshot', content, url:'https://leetcode.com/problems/' + item.slug + '/'};
}
