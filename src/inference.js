// Conservative static inference for simple local assignments; never evaluates user code.
const rubyTransitions={String:{chars:'Array',bytes:'Array',lines:'Array',split:'Array',upcase:'String',downcase:'String',strip:'String',reverse:'String',chomp:'String',to_s:'String',length:'Integer',size:'Integer'},Array:{each:'Array',map:'Array',collect:'Array',select:'Array',filter:'Array',reject:'Array',tally:'Hash',each_cons:'Enumerator',reverse:'Array',uniq:'Array',compact:'Array',flatten:'Array',sort:'Array',to_a:'Array',to_set:'Set',join:'String',length:'Integer',size:'Integer'},Set:{add:'Set',delete:'Set',to_a:'Array',to_set:'Set',union:'Set',intersection:'Set',difference:'Set'},Enumerator:{each:'Enumerator',map:'Array',collect:'Array',select:'Array',filter:'Array',reject:'Array',to_a:'Array',to_set:'Set'},Hash:{keys:'Array',values:'Array',to_a:'Array',invert:'Hash',compact:'Hash',length:'Integer',size:'Integer'}};
const sharedStrTransitions={to_string:'String',to_owned:'String',trim:'&str',trim_start:'&str',trim_end:'&str',trim_matches:'&str',to_uppercase:'String',to_lowercase:'String',to_ascii_uppercase:'String',to_ascii_lowercase:'String',chars:'Iterator',bytes:'Iterator',lines:'Iterator',split:'Iterator',split_whitespace:'Iterator',splitn:'Iterator',rsplit:'Iterator',matches:'Iterator',match_indices:'Iterator',char_indices:'Iterator',split_once:'Option',rsplit_once:'Option',parse:'Result',len:'usize',is_empty:'bool',contains:'bool',starts_with:'bool',ends_with:'bool',find:'Option',rfind:'Option',repeat:'String',replace:'String',replacen:'String',strip_prefix:'Option',strip_suffix:'Option',to_vec:'Vec'};
const rustTransitions={'&str':sharedStrTransitions,str:sharedStrTransitions,String:{...sharedStrTransitions,as_str:'&str',as_mut_str:'&str',clone:'String',into_bytes:'Vec',clear:'String',push:'String',push_str:'String',insert:'String',insert_str:'String',pop:'Option',remove:'String',truncate:'String',split_off:'String',capacity:'usize',reserve:'String',shrink_to_fit:'String'},HashSet:{insert:'bool',contains:'bool',remove:'bool',len:'usize',is_empty:'bool',iter:'Iterator',clone:'HashSet'},Vec:{len:'usize',is_empty:'bool',iter:'Iterator',iter_mut:'Iterator',into_iter:'Iterator',clone:'Vec',to_vec:'Vec',first:'Option',last:'Option',get:'Option',join:'String',concat:'Vec',contains:'bool',windows:'Iterator',chunks:'Iterator',sort:'Vec',sort_by:'Vec',sort_by_key:'Vec',sort_unstable:'Vec',reverse:'Vec',dedup:'Vec',retain:'Vec',truncate:'Vec',push:'Vec',pop:'Option',remove:'Vec',insert:'Vec',extend:'Vec',resize:'Vec',clear:'Vec',split_off:'Vec',drain:'Iterator',binary_search:'Result',starts_with:'bool',ends_with:'bool'},Array:{len:'usize',is_empty:'bool',iter:'Iterator',iter_mut:'Iterator',first:'Option',last:'Option',get:'Option',to_vec:'Vec',join:'String',contains:'bool',windows:'Iterator',chunks:'Iterator',sort:'Vec',binary_search:'Result'},Iterator:{count:'usize',map:'Iterator',filter:'Iterator',filter_map:'Iterator',flat_map:'Iterator',skip:'Iterator',take:'Iterator',take_while:'Iterator',skip_while:'Iterator',enumerate:'Iterator',rev:'Iterator',zip:'Iterator',chain:'Iterator',cycle:'Iterator',peekable:'Iterator',inspect:'Iterator',step_by:'Iterator',cloned:'Iterator',copied:'Iterator',max:'Option',min:'Option',last:'Option',next:'Option',nth:'Option',find:'Option',position:'Option',all:'bool',any:'bool',reduce:'Option'},Option:{and:'Option',and_then:'Option',filter:'Option',flatten:'Option',map:'Option',ok_or:'Result',ok_or_else:'Result',or:'Option',or_else:'Option',is_some:'bool',is_none:'bool',iter:'Iterator',take:'Option'},Result:{and:'Result',and_then:'Result',map:'Result',map_err:'Result',ok:'Option',err:'Option',is_ok:'bool',is_err:'bool'},HashMap:{capacity:'usize',clear:'HashMap',contains_key:'bool',drain:'Iterator',extend:'HashMap',get:'Option',get_mut:'Option',insert:'Option',into_keys:'Iterator',into_values:'Iterator',is_empty:'bool',iter:'Iterator',iter_mut:'Iterator',keys:'Iterator',len:'usize',remove:'Option',values:'Iterator',values_mut:'Iterator'},char:{is_alphabetic:'bool',is_alphanumeric:'bool',is_ascii:'bool',is_control:'bool',is_digit:'bool',is_lowercase:'bool',is_numeric:'bool',is_uppercase:'bool',is_whitespace:'bool',to_ascii_lowercase:'char',to_ascii_uppercase:'char',to_digit:'Option',to_string:'String'},usize:{to_string:'String'},u32:{to_string:'String'},i32:{to_string:'String',abs:'i32'},i64:{to_string:'String',abs:'i64'},f64:{to_string:'String',abs:'f64',sqrt:'f64',ceil:'f64',floor:'f64',round:'f64',trunc:'f64'},bool:{then:'Option',then_some:'Option',to_string:'String'}};
const cppTransitions={CppString:{substr:'CppString',append:'CppString'},CppVector:{}};
const jsTransitions={String:{trim:'String',toUpperCase:'String',toLowerCase:'String',split:'Array',slice:'String'},Array:{slice:'Array',concat:'Array',reverse:'Array',join:'String'},Set:{add:'Set',has:'boolean',delete:'boolean',values:'Iterator'},Map:{set:'Map',has:'boolean',delete:'boolean',values:'Iterator'}};
const pythonTransitions={String:{upper:'String',lower:'String',strip:'String',lstrip:'String',rstrip:'String',split:'Array',rsplit:'Array',splitlines:'Array',replace:'String',capitalize:'String',title:'String',swapcase:'String',casefold:'String',zfill:'String',center:'String',ljust:'String',rjust:'String',join:'String',format:'String',removeprefix:'String',removesuffix:'String',encode:'String',find:'Integer',rfind:'Integer',index:'Integer',rindex:'Integer',count:'Integer',startswith:'Boolean',endswith:'Boolean',isdigit:'Boolean',isalpha:'Boolean',isalnum:'Boolean',isspace:'Boolean',islower:'Boolean',isupper:'Boolean',partition:'Array',rpartition:'Array'},Array:{copy:'Array',append:'Array',extend:'Array',insert:'Array',remove:'Array',reverse:'Array',sort:'Array',clear:'Array',count:'Integer',index:'Integer'},Hash:{keys:'Iterator',values:'Iterator',items:'Iterator',copy:'Hash',fromkeys:'Hash',update:'Hash',clear:'Hash',popitem:'Array'},Set:{copy:'Set',union:'Set',intersection:'Set',difference:'Set',symmetric_difference:'Set',add:'Set',discard:'Set',remove:'Set',update:'Set',issubset:'Boolean',issuperset:'Boolean',isdisjoint:'Boolean'},Integer:{bit_length:'Integer',to_bytes:'Array'},Float:{is_integer:'Boolean',as_integer_ratio:'Array',hex:'String'}};
const csharpTransitions={String:{ToUpper:'String',ToUpperInvariant:'String',ToLower:'String',ToLowerInvariant:'String',Trim:'String',TrimStart:'String',TrimEnd:'String',Replace:'String',Substring:'String',PadLeft:'String',PadRight:'String',Insert:'String',Remove:'String',Normalize:'String',ToString:'String',Split:'Array',ToCharArray:'Array',ToList:'List',Contains:'Boolean',StartsWith:'Boolean',EndsWith:'Boolean',IndexOf:'Integer',LastIndexOf:'Integer',CompareTo:'Integer'},Array:{Clone:'Array',ToString:'String',ToList:'List'},List:{ToArray:'Array',ToList:'List',AsEnumerable:'Enumerable',OrderBy:'Enumerable',Where:'Enumerable',Select:'Enumerable'},Dictionary:{ToList:'List',AsEnumerable:'Enumerable'},Set:{ToList:'List'},Enumerable:{ToList:'List',ToArray:'Array',Count:'Integer',Sum:'Integer',Max:'Integer',Min:'Integer',OrderBy:'Enumerable',Where:'Enumerable',Select:'Enumerable'},Integer:{ToString:'String',CompareTo:'Integer'},Double:{ToString:'String',CompareTo:'Integer'},Boolean:{ToString:'String'}};
const javaTransitions={String:{toUpperCase:'String',toLowerCase:'String',trim:'String',strip:'String',stripLeading:'String',stripTrailing:'String',substring:'String',replace:'String',replaceAll:'String',replaceFirst:'String',concat:'String',repeat:'String',indent:'String',formatted:'String',toString:'String',intern:'String',split:'Array',toCharArray:'Array',lines:'Iterator',chars:'Iterator',length:'Integer',indexOf:'Integer',lastIndexOf:'Integer',compareTo:'Integer',isBlank:'Boolean',isEmpty:'Boolean',contains:'Boolean',startsWith:'Boolean',endsWith:'Boolean',equals:'Boolean',equalsIgnoreCase:'Boolean',matches:'Boolean'},Array:{clone:'Array',toString:'String'},List:{toArray:'Array',stream:'Iterator',subList:'List',iterator:'Iterator',sort:'List'},Map:{keySet:'List',values:'List',entrySet:'List'},Set:{stream:'Iterator',toArray:'Array'},Integer:{toString:'String',intValue:'Integer',compareTo:'Integer'},Double:{toString:'String',doubleValue:'Double',compareTo:'Integer'},Boolean:{toString:'String',booleanValue:'Boolean'}};
const crystalTransitions={String:{upcase:'String',downcase:'String',strip:'String',reverse:'String',chars:'Array',split:'Array',lines:'Array',bytes:'Array',to_i:'Integer',to_f:'Float',size:'Integer',index:'Integer','includes?':'Boolean','starts_with?':'Boolean','ends_with?':'Boolean'},Array:{map:'Array',select:'Array',reject:'Array',reverse:'Array',sort:'Array',uniq:'Array',compact:'Array',each:'Array',join:'String',size:'Integer'},Hash:{keys:'Array',values:'Array',to_a:'Array',size:'Integer'},Integer:{to_s:'String',to_f:'Float'},Float:{to_s:'String',to_i:'Integer'}};
const tables={ruby:rubyTransitions,rust:rustTransitions,javascript:jsTransitions,cpp:cppTransitions,python:pythonTransitions,csharp:csharpTransitions,java:javaTransitions,crystal:crystalTransitions};
function rustTypeName(type){
 const text=String(type).replace(/\s+/g,'');
 if(/^&'?[A-Za-z_]*str$/.test(text))return '&str';
 if(/^&?\[/.test(text))return 'Array';
 if(/^Vec/.test(text))return 'Vec';
 if(/^HashMap/.test(text))return 'HashMap';
 if(/^HashSet/.test(text))return 'HashSet';
 if(/^Option/.test(text))return 'Option';
 if(/^Result/.test(text))return 'Result';
 return text;
}
function firstCallArgument(text){
 const start=text.indexOf('(');if(start<0)return null;
 let depth=1,quote='',escaped=false,current='';
 for(let i=start+1;i<text.length;i++){
  const char=text[i];
  if(quote){current+=char;if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"||char==='`'){quote=char;current+=char;continue}
  if(char==='('||char==='['||char==='{'){depth++;current+=char;continue}
  if(char===')'||char===']'||char==='}'){
   if(char===')'&&depth===1)return current.trim();
   depth--;current+=char;continue;
  }
  if(char===','&&depth===1)return current.trim();
  current+=char;
 }
 return current.trim()||null;
}
function callEnd(text){
 let depth=0,quote='',escaped=false;
 for(let i=text.indexOf('(');i>=0&&i<text.length;i++){
  const char=text[i];
  if(quote){if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"||char==='`'){quote=char;continue}
  if(char==='(')depth++;
  else if(char===')'&&--depth===0)return i+1;
 }
 return text.length;
}

function baseType(expr,vars,language){
 const text=expr.trim();
 if(!['python','ruby'].includes(language)){
  const literal=text.match(/^-?\d+(?:\.\d+)?(?=\s*;?\s*$)/);
  if(literal){const decimal=literal[0].includes('.');return {type:({javascript:'Number',rust:decimal?'f64':'i32',elixir:decimal?'Float':'Integer',crystal:decimal?'Float64':'Int32',go:decimal?'float64':'int'})[language] || (decimal?'double':'int'),length:literal[0].length};}
 }
 const call=text.match(/^([\w.:]+)\s*\(/);
 const resultTypes={c:{strlen:'size_t',sizeof:'size_t',abs:'int',labs:'long',fabs:'double',sqrt:'double',pow:'double',floor:'double',ceil:'double',round:'double',atoi:'int',atol:'long',atof:'double',strtol:'long',strtod:'double',strdup:'String',strchr:'String',strrchr:'String',strstr:'String',strcpy:'String',strcat:'String',sprintf:'int',snprintf:'int',printf:'int',puts:'int',malloc:'void *',calloc:'void *',realloc:'void *'},python:{len:'Integer',int:'Integer',str:'String',list:'Array',sorted:'Array',set:'Set',dict:'Hash',all:'Boolean',any:'Boolean'},go:{len:'int',cap:'int','strings.Split':'[]string','strings.SplitN':'[]string','strings.SplitAfter':'[]string','strings.SplitAfterN':'[]string','strings.Fields':'[]string','strings.Join':'string','strings.ToUpper':'string','strings.ToLower':'string','strings.TrimSpace':'string','strings.Trim':'string','strings.TrimLeft':'string','strings.TrimRight':'string','strings.TrimPrefix':'string','strings.TrimSuffix':'string','strings.Replace':'string','strings.ReplaceAll':'string','strings.Repeat':'string','strings.ToTitle':'string','strings.ToValidUTF8':'string','bytes.Clone':'[]byte','strings.Contains':'bool','strconv.Atoi':'int','strconv.Itoa':'string','strconv.FormatInt':'string','strconv.FormatFloat':'string','strconv.Quote':'string','fmt.Sprintf':'string','fmt.Sprint':'string'},javascript:{String:'String',Number:'Number','Array.from':'Array','Object.keys':'Array'},rust:{Some:'Option',Ok:'Result'},ruby:{Array:'Array',String:'String',Integer:'Integer'},java:{'String.valueOf':'String'},csharp:{'Convert.ToString':'String'},cpp:{'std::size':'size_t'},elixir:{length:'Integer',map_size:'Integer',tuple_size:'Integer','String.length':'Integer','String.split':'List','String.graphemes':'List','String.codepoints':'List','String.to_charlist':'List','String.to_integer':'Integer','String.to_float':'Float','String.reverse':'String','String.upcase':'String','String.downcase':'String','String.capitalize':'String','String.trim':'String','String.trim_leading':'String','String.trim_trailing':'String','String.pad_leading':'String','String.pad_trailing':'String','String.replace':'String','String.replace_prefix':'String','String.replace_suffix':'String','String.replace_leading':'String','String.replace_trailing':'String','Enum.map':'List','Enum.filter':'List','Enum.reject':'List','Enum.sort':'List','Enum.sort_by':'List','Enum.reverse':'List','Enum.uniq':'List','Enum.take':'List','Enum.drop':'List','Enum.slice':'List','Enum.zip':'List','Enum.chunk_every':'List','Enum.frequencies':'Map','Enum.frequencies_by':'Map','Enum.group_by':'Map','Enum.join':'String','Enum.count':'Integer','Enum.sum':'Integer','Map.keys':'List','Map.values':'List','Map.to_list':'List','Map.new':'Map','Map.put':'Map','Map.delete':'Map','Map.merge':'Map','Map.take':'Map','Map.drop':'Map','Map.update':'Map','Map.replace':'Map','Map.put_new':'Map','MapSet.new':'MapSet','MapSet.put':'MapSet','MapSet.delete':'MapSet','MapSet.union':'MapSet','MapSet.intersection':'MapSet','MapSet.difference':'MapSet','MapSet.to_list':'List','Integer.to_string':'String','Integer.digits':'List','Integer.undigits':'Integer','Integer.parse':'Tuple','Float.to_string':'String','Float.parse':'Tuple','Float.ratio':'Tuple','List.insert_at':'List','List.delete':'List','List.delete_at':'List','List.replace_at':'List','List.update_at':'List','List.flatten':'List','List.wrap':'List','List.to_tuple':'Tuple','Enum.map_join':'String','Enum.scan':'List','Enum.to_list':'List','Tuple.to_list':'List'},crystal:{'Math.sqrt':'Float64'}};
 if(call && Object.hasOwn(resultTypes[language] || {},call[1])){
  let depth=1,quote='';
  for(let i=call[0].length;i<text.length;i++){
   const c=text[i];
   if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue;}
   if(c==='"'||c==="'"||c==='`')quote=c;
   else if(c==='(')depth++;
   else if(c===')' && --depth===0)return {type:resultTypes[language][call[1]],length:i+1,tentative:true};
  }
 }
 if(language==='go' && call && ['slices.Clone','maps.Clone','slices.Concat','append'].includes(call[1])){
  const argument=firstCallArgument(text);
  const inferred=argument?inferExpression(argument,vars,'go'):null;
  if(inferred?.type)return {type:inferred.type,length:callEnd(text),tentative:true};
 }
 if(language==='elixir'){
  const map=text.match(/^%\{[^{}\n]*\}/);
  if(map)return {type:'Map',length:map[0].length};
  const range=text.match(/^-?\d+\s*\.\.\.?\s*-?\d+/);
  if(range)return {type:'Range',length:range[0].length};
 }
 if(language==='go'){
  const conversion=text.match(/^\[\](byte|rune)\((?:[^()]|\([^()]*\))*\)/);
  if(conversion)return {type:'[]'+conversion[1],length:conversion[0].length,tentative:true};
  const stringConversion=text.match(/^string\((?:[^()]|\([^()]*\))*\)/);
  if(stringConversion)return {type:'String',length:stringConversion[0].length,tentative:true};
 }
 if(language==='python'){
  const set=text.match(/^set\((?:[^()]|\([^()]*\))*\)/);if(set)return {type:'Set',length:set[0].length,tentative:true};
  const dict=text.match(/^\{[^{}\n]*\}/);if(dict)return {type:dict[0].includes(':') || dict[0]==='{}'?'Hash':'Set',length:dict[0].length};
 }
 if(language==='javascript'){const match=text.match(/^new\s+(Set|Map)\s*\((?:[^()]|\([^()]*\))*\)/);if(match)return {type:match[1],length:match[0].length,tentative:true}}
 if(language==='rust' && /^(?:std::collections::)?HashSet(?:::\<[^>]+\>)?::(?:new|with_capacity)\([^()]*\)/.test(text)){const match=text.match(/^(?:std::collections::)?HashSet(?:::\<[^>]+\>)?::(?:new|with_capacity)\([^()]*\)/);return {type:'HashSet',length:match[0].length,tentative:true}}
 if(language==='ruby' && /^(?:::)?Set\.new(?:\s*\([^()]*\))?/.test(text)){const match=text.match(/^(?:::)?Set\.new(?:\s*\([^()]*\))?/);return {type:'Set',length:match[0].length,tentative:true}}
 if(language==='ruby' && /^(?:::)?Hash\.new(?:\s*\([^()]*\))?/.test(text)){const match=text.match(/^(?:::)?Hash\.new(?:\s*\([^()]*\))?/);return {type:'Hash',length:match[0].length,tentative:true}}
 if(language==='csharp'){
  const implicit=text.match(/^new\s*\[\s*\]\s*\{[^{}]*\}/);
  if(implicit)return {type:'Array',length:implicit[0].length,tentative:true};
  const created=text.match(/^new\s+(List|Dictionary|HashSet)\s*<[^;=]*>\s*(?:\([^()]*\))?\s*(?:\{[^{}]*\})?/);
  if(created)return {type:created[1]==='HashSet'?'Set':created[1],length:created[0].length,tentative:true};
  const array=text.match(/^new\s+[A-Za-z_][\w.<>]*\s*\[\s*\]\s*\{[^{}]*\}/);
  if(array)return {type:'Array',length:array[0].length,tentative:true};
 }
 if(language==='java'){
  const array=text.match(/^new\s+[A-Za-z_][\w.]*\s*\[\s*\]\s*\{[^{}]*\}/);
  if(array)return {type:'Array',length:array[0].length,tentative:true};
  const created=text.match(/^new\s+(ArrayList|LinkedList|HashMap|HashSet|TreeMap|TreeSet)\s*(?:<[^;=]*>)?\s*\([^()]*\)/);
  if(created)return {type:/Map$/.test(created[1])?'Map':/Set$/.test(created[1])?'Set':'List',length:created[0].length,tentative:true};
 }
 if(language==='rust' && /^String::new\(\s*\)/.test(text)){const match=text.match(/^String::new\(\s*\)/);return {type:'String',length:match[0].length,tentative:true}}
 if(language==='rust' && /^String::with_capacity\([^()]*\)/.test(text)){const match=text.match(/^String::with_capacity\([^()]*\)/);return {type:'String',length:match[0].length,tentative:true}}
 if(language==='rust' && /^Vec(?:::<[^()]*>)?::(?:new|with_capacity)\([^()]*\)/.test(text)){const match=text.match(/^Vec(?:::<[^()]*>)?::(?:new|with_capacity)\([^()]*\)/);return {type:'Vec',length:match[0].length,tentative:true}}
 if(language==='rust' && /^(?:std::collections::)?HashMap(?:::<[^()]*>)?::(?:new|with_capacity)\([^()]*\)/.test(text)){const match=text.match(/^(?:std::collections::)?HashMap(?:::<[^()]*>)?::(?:new|with_capacity)\([^()]*\)/);return {type:'HashMap',length:match[0].length,tentative:true}}
 if(language==='rust' && /^String::from\(\s*"(?:\\.|[^"\\])*"\s*\)/.test(text))return {type:'String',length:text.match(/^String::from\(\s*"(?:\\.|[^"\\])*"\s*\)/)[0].length};
 if(language==='rust' && /^vec!\[[^\]\n]*\]/.test(text))return {type:'Vec',length:text.match(/^vec!\[[^\]\n]*\]/)[0].length};
 if(language==='cpp' && /^(?:std::)?string\(\s*"(?:\\.|[^"\\])*"\s*\)/.test(text))return {type:'CppString',length:text.match(/^(?:std::)?string\(\s*"(?:\\.|[^"\\])*"\s*\)/)[0].length};
 const string=text.match(/^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/);
 if(string)return {type:language==='rust'?(string[0][0]==="'"?'char':'&str'):language==='cpp'?'CppStringLiteral':'String',length:string[0].length};
 if(language==='ruby'||language==='python'){const number=text.match(/^-?\d+(?:\.\d+)?\b/);if(number)return {type:number[0].includes('.')?'Float':'Integer',length:number[0].length}}
 const array=text.match(/^\[[^\[\]\n]*\]/);
 if(array){const parts=array[0].slice(1,-1).trim();const allStrings=parts && /^(?:\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*,?\s*)+$/.test(parts);return {type:'Array',element:allStrings?'String':null,length:array[0].length}}
 const boolean=text.match(/^(?:true|false|True|False|nil|None|null|undefined)\b/);
 if(boolean)return {type:'Boolean',length:boolean[0].length};
 const name=text.match(/^[A-Za-z_]\w*/);if(name && vars.has(name[0]))return {type:vars.get(name[0]),element:vars.elements?.get(name[0])||null,tentative:vars.tentative?.has(name[0])||false,length:name[0].length};
 // Only when nothing simpler matched: arithmetic across chosen operands
 // (`40 + 2`, `first + second`) still deserves a type in the Code Map.
  return null;
}
// `total = price * count` is ordinary code, so the Code Map should not drop it.
// Arithmetic is inferred from its operands and stays conservative: division is a
// float in Ruby and Python, string repetition keeps a string, and anything
// mixed or unrecognised is left unknown rather than guessed.
const NUMERIC_TYPES=new Set(['Integer','Float','Number','int','double','float','long','short','size_t','i32','i64','u32','u64','f32','f64','int32','int64','float32','float64','decimal','Int32','Int64','Float64','double','Decimal']);
function numericTypeFor(language,decimal){
 return ({ruby:decimal?'Float':'Integer',python:decimal?'Float':'Integer',javascript:'Number',rust:decimal?'f64':'i32',crystal:decimal?'Float64':'Int32',go:decimal?'float64':'int',java:decimal?(/^(?:double|Double|float|Float)$/.test('')?'double':'double'):'int',csharp:decimal?'double':'int',cpp:decimal?'double':'int',c:decimal?'double':'int'})[language] || (decimal?'Float':'Integer');
}
function binaryExpression(text,vars,language){
 if(!/[+\-*/%]/.test(text))return null;
 // Only the operands, so a trailing call or comment cannot be mistaken for one.
 const head=text.split(/[;,]/)[0].trim();
 let depth=0,quote='',escaped=false,operators=[];
 for(let i=0;i<head.length;i++){
  const char=head[i];
  if(quote){if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"||char==='`'){quote=char;continue}
  if(char==='('||char==='['||char==='{'){depth++;continue}
  if(char===')'||char===']'||char==='}'){depth--;continue}
  if(depth!==0)continue;
  // Longest operators first so `**` is never read as `*`.
  const matched=/^(?:\*\*|\+\+|--|\/\/|<<|>>|[-+*/%&|^])/.exec(head.slice(i));
  if(!matched)continue;
  if(matched[0]==='-'&&(i===0||/[\s(\[,=+\-*/%<>!&|?:]/.test(head[i-1])))continue;
  operators.push({operator:matched[0],index:i});
 }
 if(!operators.length)return null;
 // Every operator must produce a type, so `"a" - 1` stays unknown while
 // `word.size + 1` and `a + b` resolve. The `known` prefix stays conservative
 // so a partially recognised expression is never presented as complete.
 let current=inferExpression(head.slice(0,operators[0].index).trim(),vars,language);
 if(!current)return null;
 for(let i=0;i<operators.length;i+=1){
  const {operator}=operators[i];
  const end=i+1<operators.length?operators[i+1].index:head.length;
  const right=inferExpression(head.slice(operators[i].index+operator.length,end).trim(),vars,language);
  if(!right)return null;
  current=combine(current,right,operator,language);
  if(!current)return null;
 }
 return current;
}
function combine(l,r,operator,language){
 const text_=l.type==='String'||r.type==='String';
 if(text_){
  if(operator==='+')return l.type==='String'&&r.type==='String'?{type:l.type,known:l.known,uncertain:true,unknown:false}:null;
  if(operator==='*'){
   const target=l.type==='String'?l:r, count=l.type==='String'?r:l;
   if(target.type!=='String'||!NUMERIC_TYPES.has(count.type))return null;
   return {type:target.type,known:l.type==='String'?l.known:r.known,uncertain:true,unknown:false};
  }
  return null;
 }
 if(!NUMERIC_TYPES.has(l.type)||!NUMERIC_TYPES.has(r.type))return null;
 // A float on either side keeps the result a float; integer division only
 // becomes a float where the language does that.
 const floatOperand=/float|double|Float|Double|f32|f64|decimal|Decimal|Float64|float64/.test(l.type)||/float|double|Float|Double|f32|f64|decimal|Decimal|Float64|float64/.test(r.type);
 const floatDivision=operator==='/'&&['ruby','python','javascript','crystal','go'].includes(language)&&!['Integer','Int32','int','i32','long'].includes(l.type) ? true : operator==='/'&&['ruby','python','javascript','crystal','go'].includes(language);
 return {type:numericTypeFor(language,floatOperand||floatDivision),known:l.known,uncertain:true,unknown:false};
}
export function inferExpression(expression,vars=new Map(),language='ruby'){
 const text=expression.trim(),base=baseType(text,vars,language);if(!base)return binaryExpression(text,vars,language);
 let type=base.type, element=base.element||null, consumed=base.length, uncertain=!!base.tentative, unknown=false, trailingOperator=false;
 const rest=text.slice(consumed);
 const step=/^\.([A-Za-z_]\w*[!?]?)(?:::<?\s*[^()\n]*>)?(?:\((?:[^()"'\n]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')*\))?/;
 let cursor=0;
 while(cursor<rest.length){
  const tail=rest.slice(cursor);if(/^\s*(?:;|#|$)/.test(tail))break;
  const index=tail.match(/^\[-?\d+\]/);
  if(index){cursor+=index[0].length;if(type==='Array'&&element){type=element;element=null;uncertain=true;consumed=base.length+cursor;continue}uncertain=true;unknown=true;break}
  const match=tail.match(step);
  if(!match){
   // `"a".size` is a complete value; `"a" - 1` is not. An operator after the
   // value means the expression continues, so report it as incomplete instead
   // of presenting the left-hand side as the result.
   if(/^\s*(?:[-+*/%&|^]|<<|>>|\*\*)/.test(tail)){uncertain=true;unknown=true;trailingOperator=true}
   break;
  }
  if(type==='Array' && element && (match[1]==='first'||match[1]==='last') && (!match[0].includes('(')||/\(\s*\)$/.test(match[0]))){
   type=element;element=null;uncertain=true;cursor+=match[0].length;consumed=base.length+cursor;continue;
  }
  const turbofish=match[0].match(/::<\s*(Vec|String|HashMap|HashSet)\b/);
  let next=turbofish?turbofish[1]:tables[language]?.[type]?.[match[1]];
  if(!next && language==='rust' && type==='String')next=tables.rust['&str']?.[match[1]];
  if(!next && language==='rust' && type==='Vec')next=tables.rust.Array?.[match[1]];
  cursor+=match[0].length;
  if(!next){uncertain=true;unknown=true;continue}
  if(language==='ruby' && type==='String' && next==='Array')element=['chars','lines','split'].includes(match[1])?'String':null;
  else if(next!=='Array')element=null;
  type=next;consumed=base.length+cursor;
 }
 // `"a" - 1` stops at `"a"` but is not a complete value, so it must be marked
 // unknown. A complete value (`"a"`, `arr.size`) is returned as it always was.
 if(trailingOperator){const arithmetic=binaryExpression(text,vars,language);if(arithmetic)return arithmetic}
 return {type,element,known:text.slice(0,consumed),uncertain,unknown:unknown||trailingOperator};
}
export function inferVariables(source,caret=source.length,language='ruby',bindings={}){
 const vars=new Map(Object.entries(bindings));
 Object.defineProperty(vars,'elements',{value:new Map()});
 Object.defineProperty(vars,'tentative',{value:new Set()});
 const lines=[];let current='',quote='',escaped=false;
 for(const char of source.slice(0,caret)){
  if(quote){current+=char;if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"){quote=char;current+=char;continue}
  if(char==='\n'||char===';'||((language==='rust'||language==='cpp')&&(char==='{'||char==='}'))){lines.push(current);current='';continue}
  current+=char;
 }
 lines.push(current);
 for(const line of lines){
  if(language==='c'){
    const cdecl=line.match(/^\s*(?:(?:static|extern|register|auto|volatile)\s+)*(?:const\s+)?((?:unsigned\s+long\s+long(?:\s+int)?|unsigned\s+long(?:\s+int)?|unsigned\s+short(?:\s+int)?|unsigned\s+char|unsigned\s+int|signed\s+long\s+long(?:\s+int)?|signed\s+long(?:\s+int)?|signed\s+short(?:\s+int)?|signed\s+char|signed\s+int|long\s+long(?:\s+int)?|long\s+double|long\s+int|short\s+int|u?int(?:8|16|32|64)?(?:_t)?|char|double|float|size_t|ssize_t|long|short|bool|unsigned|signed))\b\s*(\*?)\s*([A-Za-z_]\w*)\s*(\[[^\]]*\])?\s*(?:=(?!=)\s*(.*))?\s*;?\s*$/);
    if(cdecl){
      const [,base,pointer,name,array]=cdecl;
      const normalized=base.replace(/(^|\s)long\s+int$/, '$1long').replace(/(^|\s)short\s+int$/, '$1short');
      const type=normalized==='char'&&(pointer||array)?'String':array?'Array':pointer?normalized+' *':normalized==='char'?'Character':normalized;
      vars.set(name,type);continue;
    }
    const decl=line.match(/^\s*(?:const\s+)?(char|int|double|float|size_t|long|short|bool)\b\s*(\*?)\s*(\w+)\s*(\[[^\]]*\])?\s*=/);
    if(decl){const [,base,pointer,name,array]=decl;vars.set(name,base==='char'&&(pointer||array)?'String':array?'Array':pointer?base+'*':base);continue;}
  }
  const typed=(language==='go' && line.match(/^\s*var\s+(\w+)\s+(\[\]\w+|map\[\w+\]\w+|\w+)\b/)) ||
    (language==='rust' && line.match(/^\s*let\s+(?:mut\s+)?(\w+)\s*:\s*(&\s*'?[A-Za-z_]*\s*str|&\s*\[[^\]]*\]|\w+)/));
  if(typed){vars.set(typed[1],language==='rust'?rustTypeName(typed[2]):typed[2]);continue;}
  if(['java','cpp','csharp'].includes(language)){
   if(language!=='cpp'){
    const array=line.match(/^\s*(?:final\s+)?(?:string|String|int|long|short|byte|char|float|double|bool|boolean)\s*\[\s*\]\s*([A-Za-z_]\w*)\s*(?:[;=]|$)/);
    if(array){vars.set(array[1],'Array');continue;}
    const postArray=line.match(/^\s*(?:final\s+)?(?:string|String|int|long|short|byte|char|float|double|bool|boolean)\s+([A-Za-z_]\w*)\s*\[\s*\]\s*(?:[;=]|$)/);
    if(postArray){vars.set(postArray[1],'Array');continue;}
   }
   const declaration=line.match(/^\s*(?:final\s+|const\s+)?(?:std::)?(string|String|int|Integer|long|Long|double|Double|float|Float|bool|boolean|Boolean|char|Character|short|Short|byte|Byte|vector|List|Map|Set|Dictionary|HashSet)(?:<[^;=]+?>)?\s+(\w+)\s*(?:[;={]|$)/);
   if(declaration){const [,type,name]=declaration;vars.set(name,language==='cpp'?({string:'CppString',vector:'CppVector'}[type] || type):type==='string'?'String':type);continue;}
  }
  if(language==='go'){
   const short=line.match(/^\s*(\w+)\s*:=\s*(.+)/);
   if(short){
    const literal=short[2].match(/^(\[\]\w+|map\[\w+\]\w+)\s*\{/);
    const type=literal?.[1] || (/^\d+\s*$/.test(short[2])?'int':null) || inferExpression(short[2],vars,language)?.type;
    if(type)vars.set(short[1],type);else vars.delete(short[1]);continue;
   }
  }
  if(language==='ruby'){
   const loop=line.match(/^\s*for\s+([A-Za-z_]\w*)\s+in\s+(.+?)\s*(?:do\s*)?$/);
   if(loop){const iterable=inferExpression(loop[2],vars,language);if(iterable?.element)vars.set(loop[1],iterable.element);else vars.delete(loop[1]);continue}
   const mutation=line.match(/^\s*([A-Za-z_]\w*)\s*(?:<<|\[[^\]]*\]\s*=|\.(?:push|append|unshift|concat|insert|replace|fill|map!|collect!)(?=[^A-Za-z0-9_]|$))/);
   if(mutation)vars.elements.delete(mutation[1]);
  }
  const cpp=language==='cpp'&&line.match(/^\s*(?:const\s+)?(?:std::)?(string|vector\s*<[^>]+>)\s+([A-Za-z_]\w*)\s*(?:=(?!=)\s*(.*))?$/);
  if(cpp){vars.set(cpp[2],cpp[1]==='string'?'CppString':'CppVector');continue}
  const c=language==='c'&&line.match(/^\s*(?:const\s+)?(char|int|double|float|size_t|long|short|bool)\s*(\*?)\s*([A-Za-z_]\w*)\s*(\[[^\]]*\])?\s*(?:=(?!=)\s*(.*))?$/);
  if(c){const [,base,pointer,name,array]=c;vars.set(name,base==='char'&&(pointer||array)?'String':array?'Array':base==='char'?'Character':base);continue}
  const match=line.match(/^\s*(?:(?:let|const|var|auto)\s+(?:mut\s+)?)?([A-Za-z_]\w*)\s*(?::\s*[^=]+)?\s*=(?!=)\s*(.*)$/);
  if(!match)continue;
  const result=inferExpression(match[2],vars,language);
  // Unknown reassignment must not retain an earlier, potentially wrong type.
  if(result && !result.unknown){vars.set(match[1],result.type);if(result.element)vars.elements.set(match[1],result.element);else vars.elements.delete(match[1]);if(result.uncertain)vars.tentative.add(match[1]);else vars.tentative.delete(match[1])}else {vars.delete(match[1]);vars.elements.delete(match[1]);vars.tentative.delete(match[1])}
 }
 return vars;
}
export function inferContext(source,caret,language,receiver,chain=[],bindings={}){
 const vars=inferVariables(source,caret,language,bindings);
 const expr=receiver+chain.map(name=>name.startsWith('[')?name:'.'+name).join('');
 return inferExpression(expr,vars,language);
}
export function inferCurrent(source,caret,language){
 const before=source.slice(0,caret);let start=0,quote='',escaped=false;
 for(let i=0;i<before.length;i++){
  const char=before[i];
  if(quote){if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char===quote)quote='';continue}
  if(char==='"'||char==="'"){quote=char;continue}
  if(char==='\n'||char===';'||((language==='rust'||language==='cpp')&&(char==='{'||char==='}')))start=i+1;
 }
 const line=before.slice(start),previous=before.slice(0,start);
 if(language==='rust'){
  const typed=line.match(/^\s*let\s+(?:mut\s+)?([A-Za-z_]\w*)\s*:\s*(&\s*'?[A-Za-z_]*\s*str|&\s*\[[^\]]*\]|\w+)/);
  if(typed)return {type:rustTypeName(typed[2]),label:typed[1],known:typed[1],uncertain:false,unknown:false};
 }
 if(language==='java'||language==='csharp'){
  const array=line.match(/^\s*(?:final\s+)?(?:string|String|int|long|short|byte|char|float|double|bool|boolean)\s*\[\s*\]\s*([A-Za-z_]\w*)\b/);
  if(array)return {type:'Array',label:array[1],known:array[1],uncertain:false,unknown:false};
  const typed=line.match(/^\s*(?:final\s+)?(?:std::)?(string|String|int|double|float|bool|boolean|List|Map|Set|Dictionary|HashSet)(?:<[^;=]+?>)?\s+([A-Za-z_]\w*)\b/);
  if(typed)return {type:typed[1]==='string'?'String':typed[1],label:typed[2],known:typed[2],uncertain:false,unknown:false};
 }
 if(language==='go'){
  const short=line.match(/^\s*([A-Za-z_]\w*)\s*:=\s*(.*)$/);
  if(short){const result=inferExpression(short[2],inferVariables(previous,undefined,language),language);return result?{...result,label:short[1]+(result.known?` = ${result.known}`:'')}:null}
 }
 if(language==='cpp'){
  const typed=line.match(/^\s*(?:const\s+)?(?:std::)?(string|vector\s*<[^>]+>)\s+([A-Za-z_]\w*)\b/);
  if(typed)return {type:typed[1]==='string'?'CppString':'CppVector',label:typed[2],known:typed[2],uncertain:false,unknown:false};
 }
 const assignment=line.match(/^\s*(?:(?:let|const|var|auto)\s+(?:mut\s+)?)?([A-Za-z_]\w*)\s*(?::\s*[^=]+)?\s*=(?!=)\s*(.*)$/);
 if(assignment){const vars=inferVariables(previous,undefined,language);const result=inferExpression(assignment[2],vars,language);return result?{...result,label:assignment[1]+(result.known?` = ${result.known}`:'')}:null}
 const expression=language==='ruby'?line.replace(/^\s*(?:p|puts|print)\s+/, ''):line;
 const result=inferExpression(expression,inferVariables(previous,undefined,language),language);
 return result?{...result,label:result.known}:null;
}
