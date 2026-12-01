import {prefixOperations} from './prefix-operations.js';
import {goOperations} from './go-explorer.js';
import {inferContext,inferExpression} from '../src/inference.js';
import {javascriptCompletion} from './js-methods.js';
import {rustMethods} from './rust-methods.js';
import {cppMethods} from './cpp-methods.js';
import {content} from './content.js';
import {rubyMethods} from './ruby-catalog.js';
import {pythonMethods,pythonGuide} from './python-methods.js';
import {pythonDocs} from './python-catalog.js';

const memberNames = {
  c:{String:['strlen','strchr','strcmp','strcpy','strcspn','strncpy','strpbrk','strrchr','strspn','strstr','strtok'],Array:['sizeof'],int:['abs'],double:['fabs']},
  ruby:{String:['bytes','chars','chomp','downcase','empty?','end_with?','include?','length','lines','reverse','size','split','start_with?','strip','to_s','upcase'],Array:['each_cons','first','join','last','length','push','reverse','size','sort','uniq']},
  csharp:{String:['Length','Contains','EndsWith','IndexOf','Replace','Split','StartsWith','Substring','ToLower','ToUpper','Trim'],Array:['Length','Rank','GetLength','GetValue','SetValue']},
  java:{String:['charAt','contains','endsWith','equals','indexOf','isEmpty','length','replace','split','startsWith','substring','toLowerCase','toUpperCase','trim'],Array:['length','clone']},
  crystal:{String:['chars','downcase','empty?','ends_with?','includes?','reverse','size','split','starts_with?','strip','upcase'],Array:['each','empty?','first','includes?','join','last','map','pop','push','reverse','size','sort']}
};

function resolveContext(language,source,caret,context,bindings) {
  const inferred=inferContext(source,caret,language,context.receiver,context.chain,bindings);
  if (inferred && !inferred.unknown) return inferred;
  if (!bindings[context.receiver]) return inferred;
  const expression=context.receiver+(context.chain || []).map(name=>name.startsWith('[')?name:'.'+name).join('');
  return inferExpression(expression,new Map(Object.entries(bindings)),language);
}

export function sharedCompletion(language, source, caret, context, bindings = {}) {
  const modules={go:{strings:['Contains','Count','Fields','HasPrefix','HasSuffix','Join','ReplaceAll','Split','ToLower','ToUpper','TrimSpace'],fmt:['Print','Printf','Println','Sprint','Sprintf'],slices:['Clone','Contains','Delete','Equal','Index','Insert','Reverse','Sort'],maps:['Clone','Copy','Equal'],strconv:['Atoi','Itoa','ParseFloat','ParseInt']},elixir:{Enum:['all?','any?','at','count','each','filter','find','flat_map','frequencies','group_by','join','map','max','min','reduce','reverse','sort','sum','take','uniq'],String:['contains?','downcase','graphemes','length','replace','reverse','split','trim','upcase'],Map:['delete','fetch','get','has_key?','keys','merge','put','values'],MapSet:['delete','difference','intersection','member?','new','put','size','to_list','union'],IO:['inspect','puts']}};
  if(modules[language]?.[context.receiver])return modules[language][context.receiver].filter(name=>name.startsWith(context.prefix||'')).map(label=>({label,insert:label,detail:context.receiver+' function',receiverType:context.receiver}));

  const inferred = resolveContext(language,source,caret,context,bindings);
  const type = inferred?.type || bindings[context.receiver];
  if (!type || inferred?.unknown) {
    const docs=content[language]?.docs || [];
    const names=new Set(docs.map(doc=>doc.name.split(/[.#]/).at(-1).replace(/\(\)$/,'')));
    if(language==='ruby')for(const name of ['keys','values','fetch','key?','has_key?','merge','delete','each','map','select','size','empty?','include?','push','chars','split','tally'])names.add(name);
    return [...names].filter(name=>name && name.startsWith(context.prefix || '')).sort()
      .map(label=>({label,insert:label,detail:'Reference suggestion · receiver type unknown'}));
  }
  const docs = content[language]?.docs || [];
  const map = language === 'rust' ? rustMethods : language === 'cpp' ? cppMethods : language==='python' ? pythonMethods : memberNames[language] || {};
  const aliases = {String:['String','str'],Array:['Array','list'],Hash:['Hash','dict']};
  const owners = aliases[type] || [type];
  const prefixCalls=(context.chain || []).length ? [] : prefixOperations(language,type,context.receiver).filter(item=>item.label.toLowerCase().startsWith((context.prefix || '').toLowerCase())).map(item=>({label:item.label,insert:item.code,replaceReceiver:true,detail:item.code+' · function',receiverType:type}));
  if(language==='javascript')return [...prefixCalls,...javascriptCompletion({...context,source,caret,bindings})];
  if(language==='go' && !(context.chain || []).length){
    for(const operation of goOperations(type,context.receiver)){
      const match=operation.code.match(/^(?:[A-Za-z]+\.)?([A-Za-z]+)\(/);
      if(match && match[1].toLowerCase().startsWith((context.prefix || '').toLowerCase()))
        prefixCalls.push({label:match[1],insert:operation.code,replaceReceiver:true,detail:operation.code+' · '+operation.description,receiverType:type});
    }
  }
  if (language === 'elixir' || language === 'go') return [...new Map(prefixCalls.map(item=>[item.insert,item])).values()];
  const names = new Set([...(map[type] || []),...docs.filter(doc=>owners.some(owner=>doc.name.startsWith(owner+'#') || doc.name.startsWith(owner+'.'))).map(doc=>doc.name.split(/[.#]/).at(-1).replace(/\(\)$/,''))]);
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
