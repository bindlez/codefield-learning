// Bounded, pure previews. Never evaluates learner code or calls its methods.
const missing=Symbol('unknown');
function literal(text){
  text=text.trim();
  if(text==='true'||text==='True')return true;
  if(text==='false'||text==='False')return false;
  if(text==='nil'||text==='None'||text==='null')return null;
  if(text.length>4000||text.includes('#{'))return missing;
  if(/^"(?:[^"\\]|\\["\\nrt])*"$/.test(text)){try{return JSON.parse(text)}catch{return missing}}
  if(/^'[^'\\]*'$/.test(text))return text.slice(1,-1);
  if(/^-?\d+(?:\.\d+)?$/.test(text))return Number(text);
  if(text.startsWith('{') && text.endsWith('}')){try{const obj=JSON.parse(text);if(Object.keys(obj).length<=100)return obj}catch{}return missing}
  if(text.startsWith('[') && text.endsWith(']')){try{const normalized=text.replace(/'([^'\\]*)'/g,(_,value)=>JSON.stringify(value));const a=JSON.parse(normalized);return Array.isArray(a) && a.length<=200 && a.every(item=>typeof item==='string' || typeof item==='number' && Number.isFinite(item) || typeof item==='boolean' || item===null)?a:missing}catch{return missing}}
  return missing;
}
const names={c:{strlen:'length'},go:{len:'length',Clone:'copy'},elixir:{length:'length',count:'length',reverse:'reverse',sum:'sum'},ruby:{keys:'keys',values:'values',first:'first',last:'last',sum:'sum',min:'min',max:'max',sort:'sort',chars:'chars',tally:'tally',join:'join',reverse:'reverse',uniq:'uniq',length:'length',size:'length',upcase:'upper',downcase:'lower',strip:'strip','empty?':'empty'},python:{len:'length',sorted:'sort',upper:'upper',lower:'lower',copy:'copy',strip:'strip',split:'words',__len__:'length'},javascript:{keys:'keys',values:'values',entries:'entries',length:'length',toReversed:'reverse',from:'copy',toUpperCase:'upper',toLowerCase:'lower',slice:'copy',join:'join',trim:'strip'},rust:{to_uppercase:'upper',to_lowercase:'lower',clone:'copy',len:'length',is_empty:'empty',trim:'strip'},cpp:{size:'length',length:'length',empty:'empty'},java:{toUpperCase:'upper',toLowerCase:'lower',length:'length',isEmpty:'empty'},csharp:{ToUpperInvariant:'upper',ToLowerInvariant:'lower',Length:'length'},crystal:{chars:'chars',reverse:'reverse',uniq:'uniq',size:'length',upcase:'upper',downcase:'lower',strip:'strip'}};
function transform(value,method,language){
  const op=names[language]?.[method];
  const str=typeof value==='string',arr=Array.isArray(value);
  if(str && ['rust','c','go'].includes(language) && op==='length'){
    const text=language==='c'?value.split('\0')[0]:value;
    return new TextEncoder().encode(text).length;
  }
  // Non-ASCII case/length semantics differ by runtime and locale.
  if(str && /[^\x20-\x7e]/.test(value))return missing;
  if(language==='java'&&str&&((op==='upper'&&value.includes('i'))||(op==='lower'&&value.includes('I'))))return missing;
  if(value!==null && typeof value==='object' && !arr){
    if(op==='keys')return Object.keys(value);
    if(op==='values')return Object.values(value);
    if(op==='entries')return Object.entries(value);
  }
  if(arr && value.every(Number.isFinite)){
    if(op==='sum')return value.reduce((a,b)=>a+b,0);
    if(op==='sort')return [...value].sort((a,b)=>a-b);
    if(op==='min')return value.length?Math.min(...value):null;
    if(op==='max')return value.length?Math.max(...value):null;
  }
  if(arr && op==='first')return value[0]??null;
  if(arr && op==='last')return value.at(-1)??null;
  if(op==='upper'&&str)return value.toUpperCase();
  if(op==='lower'&&str)return value.toLowerCase();
  if(op==='strip'&&str)return value.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g,'');
  if(op==='words'&&str){const trimmed=value.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g,'');return trimmed?trimmed.split(/[ \t\r\n\f\v]+/):[];}
  if(op==='chars'&&str)return [...value];
  if(op==='join'&&arr&&value.every(item=>typeof item==='string'||Number.isSafeInteger(item)))return value.join(language==='javascript'?',':'');
  if(op==='reverse'&&(str||arr))return str?[...value].reverse().join(''):[...value].reverse();
  if(op==='length'&&(str||arr))return value.length;
  if(op==='empty'&&(str||arr))return value.length===0;
  if(op==='copy'&&(str||arr))return arr?[...value]:value;
  if(op==='uniq'&&arr)return [...new Set(value)];
  if(op==='tally'&&arr){const counts=Object.create(null);for(const item of value){if(typeof item!=='string')return missing;counts[item]=(counts[item]||0)+1;}return counts;}
  return missing;
}
export function previewKnownValue(value,method,language){
  const after=transform(value,method,language);
  return after===missing?{available:false}:{available:true,before:value,after,label:'Preview from the chosen value'};
}
export function methodPreview({source,caret=source.length,language,receiver,chain=[],method,observed}){
  const unavailable={available:false,reason:'Preview needs a known literal value and a supported call without arguments.'};
  if(!receiver||source.length>100000||chain.length>20)return unavailable;
  const prefix=source.slice(0,caret),lineStart=prefix.lastIndexOf('\n')+1;
  // Do not infer through control flow, aliases, calls, or possible mutations.
  const vars=new Map();
  const hasObservation=observed && Object.hasOwn(observed.values || {},receiver);
  if(hasObservation && /[;=]/.test(prefix.slice(lineStart)))return unavailable;
  if(!hasObservation)for(const line of prefix.slice(0,lineStart).split('\n')){
    if(!line.trim()||/^\s*(?:#|\/\/)/.test(line))continue;
    const m=line.match(/^\s*(?:(?:let|const|var|auto|string|String)\s+(?:mut\s+)?)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*;?\s*$/);
    if(!m)return unavailable;
    const value=literal(m[2]);if(value===missing)return unavailable;vars.set(m[1],value);
  }
  let value=hasObservation?observed.values[receiver]:vars.has(receiver)?vars.get(receiver):literal(receiver);
  if(value===missing)return unavailable;
  // Completion contexts omit arguments; reject any nonempty call to avoid guessing.
  if(/\([^)]*\S[^)]*\)/.test(prefix.slice(lineStart).replace(/\(\s*\)/g,'')))return unavailable;
  for(const step of chain){value=transform(value,step,language);if(value===missing)return unavailable;}
  const before=value,after=transform(value,method,language);
  return after===missing?unavailable:{available:true,before,after,label:hasObservation?'Preview from '+observed.label:'Predicted from literals · code unchanged'};
}
export function previewText(result){return result.available?result.label+'\n'+JSON.stringify(result.before)+' → '+JSON.stringify(result.after):result.reason;}

// Predict only a complete, simple standalone chain using the same bounded rules.
export function expressionPreview(source,caret,language,observed){
  const prefix=source.slice(0,caret),line=prefix.slice(prefix.lastIndexOf('\n')+1).trim();
  if(!/^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*[!?]?(?:\(\))?)+$/.test(line))return null;
  const parts=line.replace(/\(\)/g,'').split('.'),receiver=parts.shift(),method=parts.pop();
  const result=methodPreview({source,caret,language,receiver,chain:parts,method,observed});
  return result.available?{...result,expression:line}:null;
}
// Read literal assignments for display without evaluating the program. Each entry
// describes the written assignment unless a runtime snapshot supplies its value.
export function visibleBindings(source, language, observed) {
  const bindings = new Map();
  for (const line of source.slice(-100000).split('\n')) {
    const cString=language==='c' && line.trim().match(/^(?:const\s+)?char\s*(?:\*\s*(\w+)|\s+(\w+)\s*\[\s*\])\s*=\s*(".*")\s*;\s*$/);
    if(cString){const value=literal(cString[3]);if(value!==missing)bindings.set(cString[1]||cString[2],{known:true,value,origin:'Assigned'});continue;}
    const match = line.trim().match(/^(?:(?:let|const|var|auto|int|string|String|double|int\[\]|vector<int>)\s+(?:mut\s+)?)?([A-Za-z_]\w*)(?:\s*:\s*[\w<>\[\]]+)?\s*(?::=|=(?!=|>))\s*(.*?)\s*;?$/);
    if (!match) continue;
    const name = match[1];
    let rhs = match[2].replace(/;$/, '').trim();
    if (language === 'rust') rhs = rhs.replace(/^vec!\[/, '[');
    if (['go','cpp','csharp','java','crystal'].includes(language)) {
      const list = rhs.match(/^(?:\[\](?:int|string)|new\s+(?:int|string|String)?\[\]|)\s*\{([\d\s,-]*)\}$/);
      if (list && (list[1].trim() || !['crystal'].includes(language))) rhs = '[' + list[1] + ']';
    }
    const value = literal(rhs);
    bindings.set(name, value === missing ? {known:false} : {known:true,value,origin:'Assigned'});
  }
  for (const [name,value] of Object.entries(observed?.values || {})) {
    bindings.set(name,{known:true,value,origin:observed.label || 'Observed'});
  }
  return bindings;
}
