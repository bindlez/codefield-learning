import {compareValues} from './judge.js';
import {runProgram} from './languages.js';
import {mapResultWithOfficial} from '../src/official-error.js';
import {compiledScript} from './compiled-practice.js';
import {interpretedExample} from './interpreted-examples.js';

export function describeExampleTrace(result, test, returnType, unordered = false) {
  const lines=(result.output || '').split(/\r?\n/);
  const marker=lines.findIndex(line=>line.startsWith('__CODEFIELD_CASE__'));
  let verdict=result.ok?'Example ran':'Execution failed';
  let summary='';
  if(marker>=0){
    try {
      const actual=JSON.parse(lines[marker].slice('__CODEFIELD_CASE__'.length));
      const passed=test.known===false ? null : compareValues(actual,test.expected,returnType,unordered);
      verdict=passed===null?'Self-check':passed?'Example passes ✓':'Example does not pass';
      summary='Returned  '+JSON.stringify(actual)+(passed===null?'':'\nExpected  '+JSON.stringify(test.expected));
      lines.splice(marker,1);
    } catch { verdict='Could not read the returned value'; }
  }
  return {verdict,text:['Input  '+JSON.stringify(test.args),lines.join('\n').trim(),summary,result.error].filter(Boolean).join('\n\n').slice(0,16000)};
}

export function describeExamplesTrace(result, tests, returnType, unordered = false) {
  const lines=(result.output || '').split(/\r?\n/), results=[], trace=[];
  for(const line of lines){
    if(!line.startsWith('__CODEFIELD_CASE__')) { if(line)trace.push(line); continue; }
    const test=tests[results.length];
    if(!test)continue;
    try {
      const actual=JSON.parse(line.slice('__CODEFIELD_CASE__'.length));
      const passed=test.known===false?null:compareValues(actual,test.expected,returnType,unordered);
      results.push({actual,passed,expected:test.expected,input:test.args});
    } catch { return {verdict:'Could not read example output',text:trace.join('\n')}; }
  }
  const known=results.filter(row=>row.passed!==null), passed=known.filter(row=>row.passed).length;
  const verdict=result.ok ? `${passed}/${known.length} known examples pass${results.length<tests.length?' · incomplete':''}` : 'Execution failed';
  const cases=results.map((row,i)=>`Example ${i+1} · ${row.passed===null?'self-check':row.passed?'passes':'needs work'}\nInput ${JSON.stringify(row.input)}\nReturned ${JSON.stringify(row.actual)}${row.passed===null?'':'\nExpected '+JSON.stringify(row.expected)}`).join('\n\n');
  return {verdict,text:[cases,trace.join('\n'),result.error].filter(Boolean).join('\n\n').slice(0,24000),results};
}

export function buildScript(language, code, plan, trace = false) {
  if (['rust','c','cpp','csharp','java','crystal','go','elixir'].includes(language)) return compiledScript(language,code,plan,trace);
  return interpretedExample(language,code,plan,{trace:false});
}

function sourceLineOffset(generated, code) {
  if (!generated || !code) return 0;
  const exact = generated.indexOf(code);
  if (exact >= 0) return generated.slice(0, exact).split('\n').length - 1;
  // Java moves imports and changes `public class`; Python/Ruby may rewrite a
  // probe. Match a stable interior line and carry its offset when the whole
  // source is not verbatim.
  const sourceLines = code.split('\n');
  const noise = /^\s*(?:import|from|#include|using|package|require|use)\b/;
  for (let index = sourceLines.length - 1; index >= 0; index -= 1) {
    const line = sourceLines[index].trim();
    if (line.length < 12 || noise.test(line)) continue;
    // Prefer a unique user line. Java's generated preamble contains
    // `import java.util.*` too, which made the first-match heuristic return 0.
    const at = generated.indexOf(line);
    if (at < 0 || generated.indexOf(line, at + line.length) >= 0) continue;
    const generatedLine = generated.slice(0, at).split('\n').length - 1;
    return Math.max(0, generatedLine - index);
  }
  return 0;
}

export function buildScriptWithMap(language, code, plan, trace = false) {
  const source = buildScript(language, code, plan, trace);
  return source ? {source, lineOffset: sourceLineOffset(source, code)} : null;
}

function officialFields(result) {
  return result?.officialRaw ? {officialRaw:result.officialRaw, officialMapped:result.officialMapped, official:result.official} : {};
}

export async function runExamples(language, code, plan, {signal} = {}) {
  const built = buildScriptWithMap(language, code, plan);
  if (!built) return null;
  const raw = await runProgram(language, built.source, {signal});
  const result = mapResultWithOfficial(raw, built.lineOffset, language);
  if (!result.ok) return {error:result.error || result.stderr || 'Execution failed.', output:result.output || '', stderr:result.stderr || '', phase:result.phase || '', diagnostics:result.diagnostics, errorInfo:result.errorInfo, ...officialFields(result), results:[]};
  const lines = (result.output || '').split(/\r?\n/).filter(line => line.startsWith('__CODEFIELD_CASE__'));
  if (lines.length !== plan.tests.length) return {error:'The program did not return all example results.',output:(result.output || '').split(/\r?\n/).filter(line=>!line.startsWith('__CODEFIELD_CASE__')).join('\n'),stderr:result.stderr || '',phase:result.phase || '',diagnostics:result.diagnostics,errorInfo:result.errorInfo,...officialFields(result),results:[]};
  try {
    return {output:(result.output || '').split(/\r?\n/).filter(line=>!line.startsWith('__CODEFIELD_CASE__')).join('\n'), stderr:result.stderr || '', phase:result.phase || '', diagnostics:result.diagnostics, errorInfo:result.errorInfo, ...officialFields(result), results:lines.map((line,index) => {
      const actual = JSON.parse(line.slice('__CODEFIELD_CASE__'.length));
      const test = plan.tests[index];
      return {index,input:JSON.stringify(test.args),actual,expected:test.expected,passed:test.known === false ? null : compareValues(actual,test.expected,plan.returns?.type,plan.unordered===true)};
    })};
  } catch(error) { return {error:'Could not read example results: ' + error.message,output:result.output || '',stderr:result.stderr || '',diagnostics:result.diagnostics,errorInfo:result.errorInfo,results:[]}; }
}
