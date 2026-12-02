import {prefixOperations} from './prefix-operations.js';
import {goOperations, goModules} from './go-explorer.js';
import {elixirModuleMembers, elixirOperations} from './elixir-operations.js';
import {cOperations} from './c-operations.js';
import {inferContext,inferExpression} from '../src/inference.js';
import {javascriptCompletion,jsMethods} from './js-methods.js';
import {rustMethods} from './rust-methods.js';
import {cppMethods} from './cpp-methods.js';
import {content} from './content.js';
import {rubyMethods} from './ruby-catalog.js';
import {pythonMethods,pythonGuide} from './python-methods.js';
import {pythonDocs} from './python-catalog.js';
import {csharpMethods,csharpProperties,csharpTypeAliases} from './csharp-methods.js';
import {javaMethods,javaTypeAliases} from './java-methods.js';
import {crystalMethods,crystalTypeAliases} from './crystal-methods.js';

const operationNames = operations => [...new Set(operations.map(item => item.label))];
const cNames = type => operationNames(cOperations(type, 'value'));
const elixirNames = type => operationNames(elixirOperations(type, 'value'));
const goNames = type => operationNames(goOperations(type, 'value').filter(item => /^(?:[A-Za-z_]\w*\.)?[A-Za-z_]\w*\(/.test(item.code)));

// Languages whose methods come from local catalogues instead of a runtime.
const memberNames = {
  c: {String:cNames('String'),Array:cNames('Array'),int:cNames('int'),double:cNames('double'),float:cNames('float'),long:cNames('long'),size_t:cNames('size_t'),Character:cNames('Character'),bool:cNames('bool')},
  ruby: {String:['bytes','chars','chomp','downcase','empty?','end_with?','include?','length','lines','reverse','size','split','start_with?','strip','to_s','upcase'],Array:['each_cons','first','join','last','length','push','reverse','size','sort','uniq']},
  go: {string:goNames('string'),Array:goNames('Array'),'[]string':goNames('[]string'),'[]int':goNames('[]int'),'[]float64':goNames('[]float64'),'[]byte':goNames('[]byte'),'map[string]int':goNames('map[string]int'),int:goNames('int'),float64:goNames('float64'),uint64:goNames('uint64')},
  elixir: {String:elixirNames('String'),List:elixirNames('List'),Array:elixirNames('Array'),Range:elixirNames('Range'),Map:elixirNames('Map'),MapSet:elixirNames('MapSet'),Integer:elixirNames('Integer'),Float:elixirNames('Float'),Boolean:elixirNames('Boolean'),Tuple:elixirNames('Tuple')}
};
const catalogs = {
  rust: rustMethods,
  cpp: cppMethods,
  python: pythonMethods,
  csharp: csharpMethods,
  java: javaMethods,
  crystal: crystalMethods,
  ...memberNames
};
const typeAliases = {csharp:csharpTypeAliases,java:javaTypeAliases,crystal:crystalTypeAliases,rust:{str:'&str'}};
const properties = {csharp:csharpProperties};
// Python calls its list/dict types `list`/`dict` in the documentation.
const docOwners = {
  python: {String:['String','str'],Array:['Array','list'],Hash:['Hash','dict'],Set:['Set']},
  rust: {String:['String','str','&str'],Vec:['Vec','Array']},
  ruby: {String:['String'],Array:['Array'],Hash:['Hash']}
};
const genericNames = {string:'String',array:'Array',list:'List',hash:'Hash',map:'Map',dict:'Dictionary',integer:'Integer',int:'Integer',float:'Float',double:'Double',boolean:'Boolean',number:'Number',object:'Object'};

function catalogKeyFor(language,type){
  const map = catalogs[language] || {};
  const alias = typeAliases[language] || {};
  if (alias[type]) return alias[type];
  if (map[type]) return type;
  return genericNames[type] || type;
}

/**
 * The complete local member list for a type. This is the single source used by
 * both the editor's suggestions and the playground's method explorer.
 */
export function memberMethods(language, type, {docs=true} = {}) {
  if (!type) return [];
  const map = catalogs[language] || {};
  const key = catalogKeyFor(language, type);
  const names = new Set(map[key] || []);
  if (language === 'rust' && key === 'String') for (const name of map['&str'] || []) names.add(name);
  if (language === 'rust' && key === 'Vec') for (const name of map.Array || []) names.add(name);
  for (const name of properties[language]?.[key] || []) names.add(name);
  if (language === 'javascript') for (const entry of jsMethods[key] || []) names.add(entry.name);
  if (docs) {
    const owners = docOwners[language]?.[key] || [key];
    for (const doc of content[language]?.docs || []) {
      const owner = doc.name.split(/[.#]/)[0];
      if (!owners.includes(owner)) continue;
      const name = doc.name.split(/[.#]/).at(-1).replace(/\(\)$/,'');
      if (name) names.add(name);
    }
  }
  return [...names].filter(Boolean).sort();
}

const callLanguages = new Set(['rust', 'cpp', 'csharp', 'java', 'python', 'javascript']);
const noArgMethods = new Set(['as_bytes','as_mut_str','as_slice','as_str','back','begin','bytes','c_str','capacity','chars','clear','clone','count','empty','end','enumerate','first','front','is_ascii','is_empty','iter','iter_mut','last','len','length','lines','next','pop','pop_back','reverse','rev','size','sort','shift','entries','valueOf','to_lowercase','to_owned','to_string','to_uppercase','trim','trim_end','trim_start','upper','lower','strip','lstrip','rstrip','capitalize','title','swapcase','casefold','isdigit','isalpha','isalnum','isspace','islower','isupper','keys','values','items','copy','popitem','toString','getClass','hashCode','toUpperCase','toLowerCase','ToUpper','ToLower','ToUpperInvariant','ToLowerInvariant','Trim','TrimStart','TrimEnd','ToCharArray','toCharArray','isBlank','isEmpty']);

/**
 * How a member should be inserted for this language. C#/Java need `()` for
 * methods, while C# properties and Java's array `length` field stay bare.
 */
export function methodInsert(language, type, label) {
  if (!callLanguages.has(language)) return null;
  const key = catalogKeyFor(language, type);
  if (language === 'csharp' && (csharpProperties[key] || []).includes(label)) return null;
  if (language === 'java' && key === 'Array' && label === 'length') return null;
  if (language === 'javascript' && ((key === 'String' || key === 'Array') && label === 'length' || (key === 'Set' || key === 'Map') && label === 'size')) return null;
  return { insert: `${label}()`, cursorOffset: label.length + (noArgMethods.has(label) ? 2 : 1) };
}

function resolveContext(language,source,caret,context,bindings) {
  const inferred=inferContext(source,caret,language,context.receiver,context.chain,bindings);
  if (inferred && !inferred.unknown) return inferred;
  if (!bindings[context.receiver]) return inferred;
  const expression=context.receiver+(context.chain || []).map(name=>name.startsWith('[')?name:'.'+name).join('');
  return inferExpression(expression,new Map(Object.entries(bindings)),language);
}

export function sharedCompletion(language, source, caret, context, bindings = {}) {
  const modules={go:goModules,elixir:elixirModuleMembers};
  if(modules[language]?.[context.receiver]){
    const parens=!/^[ \t]*\(/.test(source.slice(caret));
    return modules[language][context.receiver].filter(name=>name.startsWith(context.prefix||'')).map(label=>({label,insert:label+(parens?'()':''),cursorOffset:label.length+(parens?1:0),detail:context.receiver+' function',receiverType:context.receiver}));
  }

  const inferred = resolveContext(language,source,caret,context,bindings);
  const type = inferred?.type || bindings[context.receiver];
  if (!type || inferred?.unknown) {
    const docs=content[language]?.docs || [];
    if(['c','go','elixir'].includes(language)){
      const receiver=context.receiver||'value';
      const suggestions=docs.map(doc=>{
        const full=doc.name.replace(/\(\)$/,'');
        const parts=full.split(/[.#]/);
        const label=parts.at(-1);
        return {label,insert:(parts.length>1?parts[0]+'.'+label:label)+'('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'};
      });
      if(language==='go')suggestions.push({label:'len',insert:'len('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'},{label:'Println',insert:'fmt.Println('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'});
      if(language==='elixir')suggestions.push({label:'inspect',insert:'IO.inspect('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'},{label:'puts',insert:'IO.puts('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'});
      if(language==='c')suggestions.push({label:'sizeof',insert:'sizeof('+receiver+')',replaceReceiver:true,detail:'Reference suggestion · receiver type unknown'});
      return [...new Map(suggestions.filter(item=>item.label && item.label.startsWith(context.prefix||'')).map(item=>[item.label,item])).values()];
    }
    const names=new Set(docs.map(doc=>doc.name.split(/[.#]/).at(-1).replace(/\(\)$/,'')));
    if(language==='ruby')for(const name of ['keys','values','fetch','key?','has_key?','merge','delete','each','map','select','size','empty?','include?','push','chars','split','tally'])names.add(name);
    return [...names].filter(name=>name && name.startsWith(context.prefix || '')).sort().map(label=>({label,insert:label,detail:'Reference suggestion · receiver type unknown'}));
  }
  const prefixCalls=(context.chain || []).length ? [] : prefixOperations(language,type,context.receiver).filter(item=>item.label.toLowerCase().startsWith((context.prefix || '').toLowerCase())).map(item=>({label:item.label,insert:item.code,replaceReceiver:true,detail:item.description?item.code+' · '+item.description:item.code+' · function',receiverType:type}));
  if(language==='javascript')return [...prefixCalls,...javascriptCompletion({...context,source,caret,bindings})];
  if(language==='go' && !(context.chain || []).length){
    for(const operation of goOperations(type,context.receiver)){
      const match=operation.code.match(/^(?:[A-Za-z_]\w*\.)?([A-Za-z_]\w*)\(/);
      if(match && match[1].toLowerCase().startsWith((context.prefix || '').toLowerCase()))
        prefixCalls.push({label:match[1],insert:operation.code,replaceReceiver:true,detail:operation.code+' · '+operation.description,receiverType:type});
    }
  }
    if(language==='elixir' || language==='go') return [...new Map(prefixCalls.map(item=>[item.insert,item])).values()];
  // C functions are always calls; never offer their bare names.
  if(language==='c') return [...new Map(prefixCalls.map(item=>[item.label,item])).values()];
  const names = new Set(memberMethods(language,type));
  if(language==='ruby' && type==='Hash')for(const name of ['keys','values','fetch','key?','has_key?','merge','delete','each','map','select','size','empty?','include?','default','default='])names.add(name);
  if (language==='ruby' && type==='Set') for(const name of ['add','add?','include?','member?','delete','delete?','merge','subtract','union','intersection','difference','to_a','to_set','size','empty?','each','clear']) names.add(name);
  if (language==='ruby' && ['Array','Hash','Set'].includes(type)) for(const name of ['tally','map','select','filter','find','count','each','reduce','group_by','any?','all?','none?']) names.add(name);
  return [...prefixCalls,...[...names].filter(name=>name.startsWith(context.prefix || '')).sort().map(label=>({label,insert:label,detail:language==='python'?pythonGuide(label).description:type+' method',receiverType:type}))];
}

export async function completeWithRuntime(language,source,caret,context,bindings={}) {
  const fallback=sharedCompletion(language,source,caret,context,bindings);
  if(language==='python'){
    const inferred=resolveContext(language,source,caret,context,bindings);
    const type=inferred?.type || bindings[context.receiver];
    if(!type || inferred?.unknown)return fallback;
    try{
      const docs=await Promise.race([pythonDocs(type),new Promise(resolve=>setTimeout(()=>resolve(null),1000))]);
      if(!docs)return fallback;
      return [...fallback.filter(item=>item.replaceReceiver),...Object.keys(docs).filter(name=>name.startsWith(context.prefix || '')).sort().map(label=>({label,insert:label,detail:docs[label].split('\n')[0] || type+' method',receiverType:type}))];
    }catch{return fallback;}
  }
  if(language!=='ruby') return fallback;
  const inferred=resolveContext(language,source,caret,context,bindings);
  const type=inferred?.type || bindings[context.receiver];
  if(!type || inferred?.unknown) return fallback;
  try {
    const names=await Promise.race([rubyMethods(type),new Promise(resolve=>setTimeout(()=>resolve(null),1000))]);
    if(!names) return fallback;
    return [...fallback.filter(item=>item.replaceReceiver),...names.filter(name=>name.startsWith(context.prefix || '')).map(label=>({label,insert:label,detail:type+' method',receiverType:type}))];
  } catch { return fallback; }
}
