import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { rustlingsPack } from '../app/content/rustlings-path.js';
import { rustProgram } from '../app/rust-snippet.js';
import { compiledScript } from '../app/compiled-practice.js';
import { compareValues } from '../app/judge.js';

const hasRust = spawnSync('rustc', ['--version'], {encoding:'utf8'}).status === 0;
if (!hasRust) { console.log('rustc unavailable'); process.exit(0); }
const marker = '__CODEFIELD_RUSTLINGS_PASS__';
const failures = [];
let checks = 0;
function run(source) {
  const dir = mkdtempSync(join(tmpdir(), 'cf-rl-'));
  try {
    writeFileSync(join(dir, 'main.rs'), source);
    const exe = process.platform === 'win32' ? 'main.exe' : 'main';
    const build = spawnSync('rustc', ['--edition=2021', '--color=never', 'main.rs', '-o', exe], {cwd: dir, encoding:'utf8', timeout: 90000, windowsHide:true});
    if (build.status !== 0) return {ok:false, error: build.stderr.slice(0, 700)};
    const out = spawnSync(join(dir, exe), [], {cwd: dir, encoding:'utf8', timeout: 30000, windowsHide:true});
    return {ok: out.status === 0, output: out.stdout || '', error: out.stderr.slice(0,700)};
  } finally {
    try { rmSync(dir, {recursive:true, force:true, maxRetries:8, retryDelay:100}); } catch {}
  }
}
function check(label, source, expected, match) {
  checks++;
  const prepared = rustProgram(source).code;
  const result = run(prepared);
  if (!result.ok) { failures.push({label, phase:'run', error:result.error}); return; }
  if (match === 'contains') {
    if (!result.output.includes(expected)) failures.push({label, phase:'marker', output:result.output.slice(0,300)});
  } else if (result.output.trim() !== String(expected).trim()) {
    failures.push({label, phase:'output', expected:String(expected).slice(0,300), output:result.output.slice(0,300)});
  }
}
const rebuilt = rustlingsPack.paths.find(p => p.id === 'rustlings-rebuilt').tutorialIds;
const original = rustlingsPack.paths.find(p => p.id === 'rustlings-original').tutorialIds;
const byId = new Map(rustlingsPack.tutorials.map(t => [t.id, t]));
for (const id of rebuilt) {
  const t = byId.get(id);
  for (const [i,s] of t.sections.entries()) {
    if (s.type === 'lab') {
      check(`${id}#lab${i} solution`, s.solution, s.expected, s.match);
      checks++;
      const starter = run(rustProgram(s.starter).code);
      if (starter.ok && s.match === 'exact' && (starter.output || '').trim() === s.expected.trim()) failures.push({label:`${id}#lab${i} starter passes`, phase:'starter'});
    } else if (s.type === 'code' && s.runnable !== false) {
      checks++;
      const result = run(rustProgram(s.code).code);
      if (!result.ok) failures.push({label:`${id}#code${i}`, phase:'compile', error:result.error});
    }
  }
  const c = t.checkpoint;
  if (c) check(`${id} checkpoint`, c.solution, c.expect.value, c.expect.kind);
}
for (const id of original) {
  const t = byId.get(id);
  for (const [i,s] of t.sections.entries()) {
    if (s.type === 'lab') {
      check(`${id}#lab${i} solution`, s.solution, s.expected, s.match);
      checks++;
      const starter = run(s.starter);
      if (id !== 'rlo-00-intro' && starter.ok && (starter.output || '').includes(marker)) failures.push({label:`${id}#lab${i} starter passes`, phase:'starter'});
    }
  }
  const c = t.checkpoint;
  if (c) check(`${id} checkpoint`, c.solution, c.expect.kind === 'contains' ? c.expect.values[0] : c.expect.value, c.expect.kind);
}
for (const problem of rustlingsPack.problems) {
  checks++;
  const plan = {functionName: problem.functionName, params: problem.params, returns: problem.returns, tests: problem.tests.map(t => ({args:t.args, expected:t.expected, known:true}))};
  const source = compiledScript('rust', problem.solutions.rust, plan);
  if (!source) { failures.push({label:problem.id, phase:'harness'}); continue; }
  const result = run(source);
  if (!result.ok) { failures.push({label:problem.id, phase:'compile', error:result.error}); continue; }
  const lines = (result.output||'').split(/\r?\n/).filter(l=>l.startsWith('__CODEFIELD_CASE__'));
  if (lines.length !== problem.tests.length) { failures.push({label:problem.id, phase:'cases', got:lines.length}); continue; }
  for (const [index,line] of lines.entries()) {
    let actual; try { actual = JSON.parse(line.slice('__CODEFIELD_CASE__'.length)); } catch { failures.push({label:`${problem.id}#${index}`, phase:'json'}); continue; }
    if (!compareValues(actual, problem.tests[index].expected, problem.returns.type)) failures.push({label:`${problem.id}#${index}`, phase:'expected', actual, expected:problem.tests[index].expected});
  }
}
console.log(JSON.stringify({checks, failures}, null, 2));
process.exitCode = failures.length ? 1 : 0;
