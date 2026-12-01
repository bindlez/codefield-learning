import {observeCIntegers} from './c-observations.js';
// LeetCode's one-dimensional C ABI passes a length after each array
// argument and takes an output-length pointer for an array result.
const types={integer:'int',boolean:'bool',double:'double',string:'char *'};
const headers='#include <stdio.h>\n#include <stdbool.h>\n#include <string.h>\n#include <stdlib.h>\n#include <math.h>\n';
function shape(type){
  const array=type?.endsWith('[]'),base=array?type.slice(0,-2):type;
  return Object.hasOwn(types,base)?{base,array,type:types[base]+(array?' *':'')}:null;
}
function signature(plan){
  if(!Array.isArray(plan?.params)||!shape(plan.returns?.type))return '';
  const id=/^[A-Za-z_]\w*$/;
  if(!id.test(plan.functionName)||plan.params.some(p=>!id.test(p.name)||!shape(p.type)))return '';
  const params=plan.params.flatMap(p=>shape(p.type).array?[shape(p.type).type+' '+p.name,'int '+p.name+'Size']:[shape(p.type).type+' '+p.name]);
  if(shape(plan.returns.type).array)params.push('int *returnSize');
  return shape(plan.returns.type).type+' '+plan.functionName+'('+(params.join(', ')||'void')+')';
}
export function cStarter(plan){
  const sig=signature(plan);
  return sig?headers+'\n'+sig+' {\n    '+(shape(plan.returns.type).array?'*returnSize = 0;\n    ':'')+'return 0;\n}':'';
}
function literal(type,value){
  if(type==='integer'&&Number.isInteger(value)&&value>=-2147483648&&value<=2147483647)return String(value);
  if(type==='double'&&Number.isFinite(value))return String(value);
  if(type==='boolean'&&typeof value==='boolean')return String(value);
  if(type==='string'&&typeof value==='string'&&!value.includes('\0'))return '"'+Array.from(new TextEncoder().encode(value),b=>'\\'+b.toString(8).padStart(3,'0')).join('')+'"';
  return null;
}
const jsonString=String.raw`static void cf_string(const char *s) {
    if (!s) { fputs("null", stdout); return; }
    putchar('"');
    for (const unsigned char *p=(const unsigned char *)s; *p; ++p) {
        if (*p < 32) printf("\\u%04x", (unsigned)*p);
        else { if (*p=='"' || *p=='\\') putchar('\\'); putchar(*p); }
    }
    putchar('"');
}`;
function emit(base,expr){
  if(base==='string')return 'cf_string('+expr+');';
  if(base==='boolean')return 'fputs('+expr+' ? "true" : "false",stdout);';
  return 'printf("'+(base==='double'?'%.17g':'%d')+'",'+expr+');';
}
export function cExamples(source,plan,trace=false){
  if(!signature(plan)||!plan.tests?.length||!new RegExp('\\b'+plan.functionName+'\\s*\\(').test(source))return null;
  const ret=shape(plan.returns.type),cases=[];
  for(const test of plan.tests){
    if(test.args?.length!==plan.params.length)return null;
    const lines=[],args=[];
    for(const [i,param] of plan.params.entries()){
      const {base,array}=shape(param.type),arg='arg'+i,input=test.args[i];
      if(array&&!Array.isArray(input))return null;
      const values=(array?input:[input]).map(v=>literal(base,v));
      if(values.includes(null))return null;
      // Writable storage also supports solutions that modify their string inputs.
      if(base==='string'){
        values.forEach((v,j)=>lines.push('char '+arg+'s'+j+'[] = '+v+';'));
        values.forEach((_,j)=>values[j]=arg+'s'+j);
      }
      lines.push(types[base]+' '+arg+(array?'[] = {'+(values.join(',')||'0')+'}':' = '+values[0])+';');
      args.push(arg);
      if(array)args.push(String(values.length));
    }
    if(ret.array){lines.push('int size=0;');args.push('&size');}

    lines.push(ret.type+' result='+plan.functionName+'('+args.join(',')+');','puts("");','fputs("__CODEFIELD_CASE__",stdout);');
    if(ret.array)lines.push('if(size<0 || (size && !result))return 1;', 'putchar(91); for(int j=0;j<size;++j){if(j)putchar(44);'+emit(ret.base,'result[j]')+'} putchar(93);');
    else lines.push(emit(ret.base,'result'));
    cases.push('{\n'+lines.join('\n')+'\nputs("");\n}');
  }
  const instrumented=trace?observeCIntegers(source):source;
  return headers+instrumented+'\n'+(ret.base==='string'?jsonString:'')+'\nint main(void){\n'+cases.join('\n')+'\n}\n';
}
