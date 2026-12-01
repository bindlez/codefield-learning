// Deterministic templates: no model, execution, or guessed intent.
const supported=new Set(['javascript','ruby','python','rust','c','cpp','csharp','java','crystal','go','elixir']);
export function voiceExpression(text,language){
  const literal=/^text (.+)$/i.exec(text);
  if(literal)return JSON.stringify(literal[1]);
  const invocation=/^call ([a-z_]\w*)(?: with arguments? (.+))?$/i.exec(text);
  if(invocation){
    const args=invocation[2] ? invocation[2].split(/\s+comma\s+/i).map(arg=>voiceExpression(arg,language)) : [];
    return invocation[1]+'('+args.join(', ')+')';
  }
  if(/["']/.test(text))return text; // Literal text must never be rewritten.
  const digits=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
  text=text.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/gi,word=>String(digits.indexOf(word.toLowerCase())));
  return text.replace(/\b(greater than or equal|less than or equal|not equals|equals equals|greater than|less than|plus|minus|times|modulo)\b/gi,m=>({'greater than or equal':'>=','less than or equal':'<=','not equals':'!=','equals equals':'==','greater than':'>','less than':'<','plus':'+','minus':'-','times':'*','modulo':'%'}[m.toLowerCase()]))
    .replace(/\b(true|false)\b/gi,m=>language==='python'?m[0].toUpperCase()+m.slice(1).toLowerCase():m.toLowerCase());
}
export function voiceCode(transcript,language){
  if(!supported.has(language))return null;
  const text=transcript.trim(),semi=['javascript','rust','c','cpp','csharp','java'].includes(language)?';':'';
  const expression=x=>voiceExpression(x,language);
  const definition=/^define function ([a-z_]\w*)(?: with parameters? ([a-z_]\w*(?: (?:and|comma) [a-z_]\w*)*))?$/i.exec(text);
  if(definition && ['rust','go','c'].includes(language)){
    const params=(definition[2]||'').split(/ (?:and|comma) /i).filter(Boolean);
    const args=params.map(p=>language==='rust'?p+': i32':language==='c'?'int '+p:p+' int').join(', ');
    const signature=language==='rust'?'fn '+definition[1]+'('+args+') -> i32':language==='go'?'func '+definition[1]+'('+args+') int':'int '+definition[1]+'('+(args||'void')+')';
    const body=signature+' {\n  ';
    return {code:body+'\n}',caret:body.length};
  }
  if(definition && ['javascript','ruby','python','crystal','elixir'].includes(language)){
    const params=(definition[2] || '').split(/ (?:and|comma) /i).join(', ');
    const signature=definition[1]+'('+params+')';
    const header={javascript:'function '+signature+' {',python:'def '+signature+':',elixir:'def '+signature+' do'}[language] || 'def '+signature;
    const body=header+'\n  ';
    return {code:body+(language==='python'?'':language==='javascript'?'\n}':'\nend'),caret:body.length};
  }
  const declaration=/^(?:create )?(variable|constant) ([a-zA-Z_]\w*) equals (.+)$/i.exec(text);
  if(declaration){
    const [,kind,name,raw]=declaration,value=expression(raw);
    if(language==='elixir' && kind.toLowerCase()==='constant')return null;
    const prefix={javascript:kind.toLowerCase()==='constant'?'const ':'let ',rust:kind.toLowerCase()==='constant'?'let ':'let mut ',c:(kind.toLowerCase()==='constant'?'const ':'')+(/^"/.test(value)?'char *':/^[-+]?\d+\.\d+/.test(value)?'double ':'int '),cpp:'auto ',csharp:'var ',java:'var ',ruby:'',python:'',crystal:'',go:kind.toLowerCase()==='constant'?'const ':'var ',elixir:''}[language];
    return {code:prefix+name+' = '+value+semi};
  }
  const assign=/^set ([a-zA-Z_]\w*) to (.+)$/i.exec(text);
  if(assign)return {code:assign[1]+' = '+expression(assign[2])+semi};
  const output=/^print expression (.+)$/i.exec(text);
  if(output){const x=expression(output[1]);return {code:({javascript:`console.log(${x});`,c:`p ${x}`,ruby:`puts ${x}`,python:`print(${x})`,rust:`println!("{}", ${x});`,cpp:`std::cout << ${x} << std::endl;`,csharp:`Console.WriteLine(${x});`,java:`System.out.println(${x});`,crystal:`puts ${x}`,go:`fmt.Println(${x})`,elixir:`IO.inspect(${x})`})[language]};}
  const ret=/^return expression (.+)$/i.exec(text);
  if(ret && language!=='elixir')return {code:'return '+expression(ret[1])+semi};
  const loop=/^for (?:each )?([a-zA-Z_]\w*) in ([a-zA-Z_]\w*)$/i.exec(text);
  if(loop){
    const [,item,collection]=loop;
    const head={c:`for (size_t i = 0; i < sizeof(${collection}) / sizeof(${collection}[0]); ++i) {\n  int ${item} = ${collection}[i];`,ruby:`${collection}.each do |${item}|`,python:`for ${item} in ${collection}:`,javascript:`for (const ${item} of ${collection}) {`,rust:`for ${item} in ${collection} {`,cpp:`for (const auto& ${item} : ${collection}) {`,csharp:`foreach (var ${item} in ${collection}) {`,java:`for (var ${item} : ${collection}) {`,crystal:`${collection}.each do |${item}|`,go:`for _, ${item} := range ${collection} {`,elixir:`Enum.each(${collection}, fn ${item} ->`}[language];
    const tail=language==='python'?'':['ruby','crystal'].includes(language)?'\nend':language==='elixir'?'\nend)':'\n}';
    return {code:head+'\n  '+tail,caret:head.length+3};
  }
  const indexLoop=/^for each index ([a-zA-Z_]\w*) in ([a-zA-Z_]\w*)$/i.exec(text);
  if(indexLoop && language==='ruby'){
    const head=`${indexLoop[2]}.each_index do |${indexLoop[1]}|`;
    return {code:head+'\n  \nend',caret:head.length+3};
  }
  const inspect=/^(?:inspect|debug) expression (.+)$/i.exec(text);
  if(inspect && language==='ruby')return {code:'p '+expression(inspect[1])};
  const call=/^call ([a-zA-Z_]\w*) on ([a-zA-Z_]\w*)$/i.exec(text);
  if(call && language==='c')return {code:call[1]+'('+call[2]+')'};
  if(call)return {code:call[2]+'.'+call[1]+'()'};
  const block=/^(if|while) condition (.+)$/i.exec(text);
  if(block){const keyword=block[1].toLowerCase(),x=expression(block[2]);
    if(language==='elixir' && keyword==='while')return null;
    const head=language==='python'?`${keyword} ${x}:`:['ruby','crystal'].includes(language)?`${keyword} ${x}`:language==='elixir'?`${keyword} ${x} do`:language==='go'?`${keyword==='while'?'for':keyword} ${x} {`:language==='rust'?`${keyword} ${x} {`:`${keyword} (${x}) {`;
    const tail=language==='python'?'':['ruby','crystal','elixir'].includes(language)?'\nend':'\n}';
    return {code:head+'\n  '+tail,caret:head.length+3};
  }
  const comment=/^comment (.+)$/i.exec(text);
  if(comment)return {code:(['ruby','python','crystal','elixir'].includes(language)?'# ':'// ')+comment[1]};
  return null;
}
