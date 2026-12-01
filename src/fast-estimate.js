// Estimate a small, explicitly recognized subset. Never evaluate user code.
export function estimateProgram(language,source){
  if(!['go','rust','c','cpp','java','csharp','crystal'].includes(language) || source.length>20000)return null;
  let body=source.trim();
  const wrappers={
    go:/^package main\s+import\s+"fmt"\s+func main\(\)\s*\{([\s\S]*)\}$/,
    rust:/^fn main\(\)\s*\{([\s\S]*)\}$/,
    c:/^(?:#include\s*<stdio\.h>\s*)?int main\(\s*(?:void)?\s*\)\s*\{([\s\S]*)\}$/,
    cpp:/^(?:#include\s*<iostream>\s*)?int main\(\)\s*\{([\s\S]*)\}$/,
    java:/^class Main\s*\{\s*(?:public\s+)?static void main\(String\[\] args\)\s*\{([\s\S]*)\}\s*\}$/,
    csharp:/^using System;\s*([\s\S]*)$/
  };
  if(/^(?:package|fn main|#include|int main|class Main|using System)/.test(body)){
    const wrapper=wrappers[language]?.exec(body);if(!wrapper)return null;body=wrapper[1];
  }
  const vars=new Map(),steps=[],output=[];
  function value(expression){
    const text=expression.trim();
    if(vars.has(text))return vars.get(text);
    if(/^(?:0|[1-9]\d{0,8})$/.test(text))return Number(text);
    if(/^"[\x20-\x21\x23-\x5b\x5d-\x7e]*"$/.test(text))return text.slice(1,-1);
    const pair=/^(\w+)\s*([+*-])\s*(\w+)$/.exec(text);
    if(!pair)return undefined;
    const left=value(pair[1]),right=value(pair[3]);
    if(typeof left!=='number'||typeof right!=='number')return undefined;
    const result=pair[2]==='+'?left+right:pair[2]==='-'?left-right:left*right;
    return Number.isSafeInteger(result) && Math.abs(result)<=2147483647?result:undefined;
  }
  for(const raw of body.split('\n')){
    const line=raw.trim().replace(/;$/,'');
    if(!line || line.startsWith('//'))continue;
    const assignment=/^(?:(let mut|let|var|const|auto|int|string|String|long)\s+)?([A-Za-z_]\w*)\s*(:=|=)\s*(.+)$/.exec(line);
    if(assignment){
      if(language==='c' && (assignment[1] && assignment[1]!=='int' || assignment[3]!== '='))return null;
      const [,declaration,name,operator,expr]=assignment;
      if((operator===':=' || declaration)===vars.has(name))return null;
      const result=value(expr);
      if(result===undefined)return null;
      vars.set(name,result);steps.push(name+' = '+JSON.stringify(result));continue;
    }
    const print=/^p\s+(.+)$/.exec(line) || /^fmt\.Println\((.+)\)$/.exec(line) ||
      /^println!\("(?:\{\}|\{:\?\})",\s*(.+)\)$/.exec(line) ||
      /^std::cout\s*<<\s*(.+?)\s*<<\s*std::endl$/.exec(line) ||
      /^(?:System\.out\.println|Console\.WriteLine|puts)\((.+)\)$/.exec(line);
    if(language==='c'){
      const probe=/^p\s+(.+)$/.exec(line)||/^printf\("%d\\n",\s*(.+)\)$/.exec(line);
      if(!probe)return null;
      const n=value(probe[1]);if(!Number.isInteger(n))return null;
      output.push(String(n));steps.push('output → '+n);continue;
    }
    if(!print)return null;
    const result=value(print[1]);if(result===undefined)return null;
    output.push(String(result));steps.push('output → '+String(result));
  }
  if(!output.length)return null;
  return {output:output.join('\n'),steps:steps.slice(-12)};
}
