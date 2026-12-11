import {jsMethods,jsGlobals} from './js-methods.js';
import {rustMethods} from './rust-methods.js';
import {cppMethods} from './cpp-methods.js';
import {pythonMethods} from './python-methods.js';
import {content} from './content.js';
import {sharedCompletion} from './shared-completion.js';
import {callsFor} from '../src/function-calls.js';

const literals={
  javascript:{String:'"hello"',Number:'2',Boolean:'true',Array:'[1, 2, 3]',Object:'({name: "Ada"})',Set:'new Set([1, 2])',Map:'new Map()',BigInt:'2n',Symbol:'Symbol("tag")',Null:'null',Undefined:'undefined',Date:'new Date()',RegExp:'/a/',Function:'(x => x * 2)'},
  ruby:{String:'"hello"',Integer:'2',Float:'2.5',Array:'[1, 2, 3]',Hash:'{name: "Ada"}',Set:'Set[1, 2]',Boolean:'true',Symbol:':name',Range:'(1..3)',Regexp:'/a/',NilClass:'nil',Proc:'->(x) { x * 2 }',Time:'Time.now'},
  python:{String:'"hello"',Integer:'2',Float:'2.5',Boolean:'True',Array:'[1, 2, 3]',Hash:'{"name": "Ada"}',Set:'{1, 2}',Tuple:'(1, 2)',Range:'range(3)',Bytes:'b"abc"',NoneType:'None',Complex:'2j',FrozenSet:'frozenset([1, 2])'},
  cpp:{CppString:'std::string("hello")',CppVector:'std::vector<int>{1, 2, 3}',int:'2',double:'2.5',bool:'true',char:"'a'",map:'std::map<int,int>{{1, 2}}',set:'std::set<int>{1, 2}'},
  c:{String:'"hello"',int:'2',double:'2.5'},
  rust:{'&str':'"hello"',String:'String::from("hello")',Vec:'vec![1, 2, 3]',HashSet:'std::collections::HashSet::from([1, 2])',HashMap:'std::collections::HashMap::from([(1, 2)])',i32:'2_i32',f64:'2.5_f64',bool:'true',char:"'a'",Option:'Some(2)',Tuple:'(1, 2)'},
  csharp:{String:'"hello"',Int32:'2',Double:'2.5',Boolean:'true',Array:'new int[]{1, 2, 3}',List:'new List<int>{1, 2}',HashSet:'new HashSet<int>{1, 2}',Dictionary:'new Dictionary<string,int>()'},
  java:{String:'"hello"',Integer:'2',Double:'2.5',Boolean:'true',Array:'new int[]{1, 2, 3}',List:'List.of(1, 2)',Set:'Set.of(1, 2)',Map:'Map.of("x", 2)'},
  go:{string:'"hello"',int:'2',float64:'2.5',bool:'true',slice:'[]int{1, 2, 3}',array:'[2]int{1, 2}',map:'map[string]int{"x": 2}',rune:"'a'"},
  crystal:{String:'"hello"',Int32:'2',Float64:'2.5',Bool:'true',Array:'[1, 2, 3]',Hash:'{"x" => 2}',Tuple:'{1, 2}',Symbol:':name',Range:'(1..3)',Nil:'nil'},
  elixir:{String:'"hello"',Integer:'2',Float:'2.5',List:'[1, 2, 3]',Map:'%{name: "Ada"}',MapSet:'MapSet.new([1, 2])',Tuple:'{1, 2}',Atom:':name',Boolean:'true',Range:'1..3',Nil:'nil'}
};
const printers={c:'p {1}',javascript:'console.log({1});',python:'print({1})',ruby:'p {1}',rust:'println!("{:?}", {1});',cpp:'std::cout << {1} << "\\n";',java:'System.out.println({1});',csharp:'Console.WriteLine({1});',crystal:'p {1}',go:'fmt.Println({1})',elixir:'IO.inspect({1})'};
const lengths={c:'strlen({1})',javascript:'({1}).length',python:'len({1})',ruby:'({1}).length',rust:'({1}).len()',cpp:'({1}).size()',java:'({1}).length()',csharp:'({1}).Length',crystal:'({1}).size',go:'len({1})',elixir:'String.length({1})'};
const declarations={c:'int {1} = {2};',javascript:'let {1} = {2};',rust:'let mut {1} = {2};',cpp:'auto {1} = {2};',java:'var {1} = {2};',csharp:'var {1} = {2};',go:'{1} := {2}'};
// Structural blocks. These turn a block program into a real algorithm that
// the Algorithm Studio can read back as a canonical plan.
const functionBlocks={
  javascript:'function {1}({2}) {\n  {3}\n}',
  python:'def {1}({2}):\n  {3}',
  ruby:'def {1}({2})\n  {3}\nend'
};
const loopBlocks={
  javascript:'for (const {1} of {2}) {\n  {3}\n}',
  python:'for {1} in {2}:\n  {3}',
  ruby:'{2}.each do |{1}|\n  {3}\nend',
  crystal:'{2}.each do |{1}|\n  {3}\nend',
  rust:'for {1} in {2} {\n  {3}\n}',
  cpp:'for (auto {1} : {2}) {\n  {3}\n}',
  java:'for (var {1} : {2}) {\n  {3}\n}',
  csharp:'foreach (var {1} in {2}) {\n  {3}\n}',
  go:'for _, {1} := range {2} {\n  {3}\n}',
  elixir:'Enum.each({2}, fn {1} ->\n  {3}\nend)'
};
const setBlocks={
  javascript:'{1} = {2};',
  python:'{1} = {2}',
  ruby:'{1} = {2}',
  crystal:'{1} = {2}',
  elixir:'{1} = {2}',
  rust:'{1} = {2};',
  cpp:'{1} = {2};',
  java:'{1} = {2};',
  csharp:'{1} = {2};',
  go:'{1} = {2}'
};
const returnBlocks={
  javascript:'return {1};',
  python:'return {1}',
  ruby:'return {1}',
  crystal:'return {1}',
  elixir:'return {1}',
  rust:'return {1};',
  cpp:'return {1};',
  java:'return {1};',
  csharp:'return {1};',
  go:'return {1}'
};
function block(group,name,pattern,inputs=[],tip=''){
  return {group,name,pattern,inputs,tip};
}
export function blockLibrary(lang,rubyDocs={},runtime={}){
  const library=new Map();
  const add=b=>library.set(b.group+' / '+b.name,b);
  add(block('Program','Print',printers[lang],['value']));
  add(block('Program','Variable',declarations[lang] || '{1} = {2}',['name','value']));
  const branch={python:'if {1}:\n  {2}',ruby:'if {1}\n  {2}\nend',crystal:'if {1}\n  {2}\nend',elixir:'if {1} do\n  {2}\nend',go:'if {1} {\n  {2}\n}',rust:'if {1} {\n  {2}\n}'};
  const branchElse={python:'if {1}:\n  {2}\nelse:\n  {3}',ruby:'if {1}\n  {2}\nelse\n  {3}\nend',crystal:'if {1}\n  {2}\nelse\n  {3}\nend',elixir:'if {1} do\n  {2}\nelse\n  {3}\nend',go:'if {1} {\n  {2}\n} else {\n  {3}\n}',rust:'if {1} {\n  {2}\n} else {\n  {3}\n}'};
  const ifBlock=block('Program','If',branch[lang] || 'if ({1}) {\n  {2}\n}',['condition','body','otherwise'],'Optional otherwise steps run when the condition is false.');
  ifBlock.elsePattern=branchElse[lang] || 'if ({1}) {\n  {2}\n} else {\n  {3}\n}';
  add(ifBlock);
  if(functionBlocks[lang])add(block('Program','Function',functionBlocks[lang],['name','parameters','body'],'Name a function and put its steps in the body socket.'));
  if(loopBlocks[lang])add(block('Program','For each',loopBlocks[lang],['item','collection','body'],'Repeat the body once for every item.'));
  if(returnBlocks[lang])add(block('Program','Return',returnBlocks[lang],['value'],'Return a value from the function.'));
  if(setBlocks[lang])add(block('Program','Set variable',setBlocks[lang],['name','value'],'Change a variable that already exists.'));
  add(block('Transform','Compare','({1} > {2})',['left','right']));
  add(block('Transform','Length',lengths[lang],['value'],'Measure the length of a text value.'));
  add(block('Transform','Add','({1} + {2})',['left','right']));
  add(block('Transform','Multiply','({1} * {2})',['left','right']));
  add(block('Program','Custom expression','value'));
  add(block('Functions','Call a function','{1}({2})',['function name','arguments'],'Use a built-in, imported or user-defined function. Nest another call in the arguments socket.'));
  for(const {name,inputs,signature} of callsFor(lang)){
    const pattern=name+'('+inputs.map((_,i)=>'{'+(i+1)+'}').join(', ')+')';
    add(block('Functions',name,pattern,inputs,signature));
  }
  for(const [type,value] of Object.entries(literals[lang]))add(block('Values',type,value));
  function method(owner,name,detail={},module=false){
    let args=module?['arguments']:['receiver','arguments'];
    let pattern=module?owner+'.'+name+'({1})':'({1}).'+name+'({2})';
    if(detail.kind==='property'){args=['receiver'];pattern='({1}).'+name;}
    if(lang==='ruby' && module){pattern=owner+'.public_send("'+name+'"{1})';args=[', argument(s)'];}
    if(lang==='ruby' && !/^[a-z_]\w*[!?=]?$/i.test(name)){pattern='({1}).public_send("'+name+'"{2})';args=['receiver',', argument(s)'];}
    add(block(owner,name,pattern,args,detail.description || detail.signature || ''));
  }
  const table={javascript:jsMethods,rust:rustMethods,cpp:cppMethods,python:pythonMethods}[lang] || {};
  for(const [owner,entries] of Object.entries(table))for(const entry of entries)method(owner,entry.name || entry,entry);
  if(lang==='javascript'){
    for(const [owner,entries] of Object.entries(jsGlobals))for(const entry of entries){
      const b=block(owner+' static',entry.name,owner+'.'+entry.name+'({1})',['arguments'],entry.description);add(b);
    }
    for(const owner of ['String','Array','Number','Map','Set','Object','Date','RegExp','Boolean','BigInt','Symbol','Promise','Function','ArrayBuffer','DataView','Uint8Array']){
      for(const [name,d] of Object.entries(Object.getOwnPropertyDescriptors(globalThis[owner].prototype))){
        if(name==='constructor'||library.has(owner+' / '+name))continue;
        method(owner,name,{kind:typeof d.value==='function'?'method':'property'});
      }
    }
  }
  for(const doc of content[lang].docs){
    const [owner,name]=doc.name.replace(/\(\)$/,'').split(/[.#]/);
    if(name && !library.has(owner+' / '+name))method(owner,name,doc,['elixir','go'].includes(lang)||owner==='Console');
  }
  if(lang==='ruby')for(const [key,doc] of Object.entries(rubyDocs)){
    const [owner,name]=key.split('#');if(name)method(owner,name.replace(/^3D/,'='),doc);
  }
  for(const owner of ({go:['fmt','strings','slices','maps','strconv'],elixir:['String','Enum','Map','MapSet','IO']}[lang] || [])){
    for(const item of sharedCompletion(lang,'',0,{receiver:owner,chain:[],prefix:''}))method(owner,item.label,{},true);
  }
  for(const [owner,names] of Object.entries(({java:{String:'substring toUpperCase toLowerCase trim split contains',List:'size get contains indexOf',Set:'size contains',Map:'size get containsKey'},csharp:{String:'Substring ToLower Trim Contains Split',List:'Add Contains IndexOf Clear',HashSet:'Add Contains Remove',Dictionary:'ContainsKey Clear'},crystal:{String:'upcase downcase chars split reverse strip',Array:'size reverse sum first last',Hash:'keys values size'}})[lang] || {}))
    for(const name of names.split(' '))method(owner,name);
  for(const [group,members] of Object.entries(runtime)){
    const owner=group.replace(/ static$/,'');
    if(!library.has('Values / '+owner))add(block('Values',owner,owner,[],'Type or module reference'));
    for(const [name,kind] of Object.entries(members)){
      if(library.has(group+' / '+name))continue;
      if(kind==='static')add(block(group,name,owner+'.public_send("'+name+'"{1})',[', argument(s)']));
      else method(owner,name,{kind});
    }
  }
  return [...library.values()];
}
export function compileBlocks(nodes,lang){
  function expression(node){
    const otherwise=node.slots?.[2];
    const useElse=node.elsePattern && (Array.isArray(otherwise)?otherwise.length:String(otherwise ?? '').trim());
    const pattern=useElse?node.elsePattern:node.pattern;
    return pattern.replace(/\{([1-9])\}/g,(marker,n,offset)=>{
      const slot=node.slots[Number(n)-1];
      const source=Array.isArray(slot)?slot.map(expression).join('\n'):slot && typeof slot==='object'?expression(slot):slot ?? marker;
      const padding=pattern.slice(0,offset).split('\n').at(-1);
      return /^\s+$/.test(padding)?source.replace(/\n/g,'\n'+padding):source;
    });
  }
  const body=nodes.map(expression).join('\n');
  // Imported code from the Algorithm Studio is already a complete program.
  if(nodes.some(node=>node.raw))return body;
  const definesFunction=nodes.some(node=>node.name==='Function');
  if(lang==='c')return '#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n'+(definesFunction?body:'int main(void) {\n'+indent(body)+'\n}');
  if(lang==='rust')return definesFunction?body:'fn main() {\n'+indent(body)+'\n}';
  if(lang==='cpp')return '#include <iostream>\n#include <string>\n#include <vector>\n#include <map>\n#include <set>\n'+(definesFunction?body:'int main() {\n'+indent(body)+'\n}');
  if(lang==='java')return definesFunction?'import java.util.*;\n'+body:'import java.util.*;\nclass Main {\n  public static void main(String[] args) {\n'+indent(indent(body))+'\n  }\n}';
  if(lang==='csharp')return 'using System;\nusing System.Collections.Generic;\n'+body;
  if(lang==='go'){
    const libs=['fmt','strings','maps','slices','strconv'].filter(pkg=>new RegExp('\\b'+pkg+'\\.').test(body));
    return 'package main\n'+(libs.length?'import ('+libs.map(x=>'"'+x+'"').join('; ')+')\n':'')+(definesFunction?body:'func main() {\n'+indent(body)+'\n}');
  }
  return lang==='ruby' && /\bSet\b/.test(body) ? 'require "set"\n'+body : body;
}
function indent(body){return body.split('\n').map(line=>'  '+line).join('\n');}
export function instantiate(spec){
      return {...spec,slots:spec.inputs.map(label=>({'value':'2','receiver':'"hello"','left':'2','right':'3','name':'result','parameters':'nums','collection':'nums','item':'number','body':[],'otherwise':[]}[label] || ''))};
}
