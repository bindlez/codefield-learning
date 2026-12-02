import {blockLibrary,compileBlocks,instantiate} from './block-language.js';
import {languages,languageOptions,runProgram} from './languages.js';

const $=id=>document.getElementById(id);
const picker=$('language'),mode=$('mode');
let initial='ruby';
try{initial=JSON.parse(localStorage.getItem('codefield.workspace.v2'))?.language || initial;}catch{}
initial=new URLSearchParams(location.search).get('language') || initial;
languageOptions(picker,Object.hasOwn(languages,initial)?initial:'ruby');
const tasks={
  length:{text:'Print the length of "hello". Nest Length inside Print, then place a text value in Length.',expected:'5',method:'Length'},
  math:{text:'Print (2 + 3) × 4. Nest Add inside Multiply, then connect Multiply to Print.',expected:'20',method:'Multiply'}
};
let catalog=[],nodes=[],target=null,history=[],docs={},runner,drag=null;
let custom=[];
const runtimeLibraries=new Map();
const discover=button('Explore runtime types',()=>{
  const lang=picker.value;
  const worker=new Worker(new URL('./'+lang+'-worker.js',import.meta.url),{type:'module'});
  discover.disabled=true;say('Reading types and methods from the '+languages[lang]+' runtime…');
  const timer=setTimeout(()=>finish('Runtime lookup timed out. The bundled library is available.'),60000);
  function finish(message){clearTimeout(timer);worker.terminate();discover.disabled=false;if(lang===picker.value){library();say(message);}}
  worker.onerror=()=>finish('Runtime lookup failed. The bundled library is available.');
  worker.onmessage=({data})=>{
    if(data.type==='ready')worker.postMessage({type:'block-library'});
    if(data.type==='failure')finish(data.error);
    if(data.type==='block-library'){runtimeLibraries.set(lang,data.groups);finish('Loaded runtime types and methods.');}
  };
  if(lang==='ruby')worker.postMessage({type:'init'});
});
$('group').after(discover);
const key=()=>'codefield.blocks.v1.'+picker.value+'.'+mode.value;
const say=message=>$('status').textContent=message;
function element(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;}
function button(text,action){const b=element('button',text);b.type='button';b.onclick=action;return b;}
function nodeAt(path){return path.slice(1).reduce((node,index)=>node.slots[index],nodes[path[0]]);}
function snapshot(){history.push(JSON.stringify(nodes));if(history.length>50)history.shift();}
function countBlocks(list){
  return (list || []).reduce((total,node)=>total+1+countBlocks(node.slots.filter(slot=>typeof slot==='object')),0);
}
function updateProgramSummary(){
  const blocks=countBlocks(nodes),steps=nodes.length;
  const summary=$('program-summary');
  if(summary)summary.textContent=blocks+' block'+(blocks===1?'':'s')+' · '+steps+' step'+(steps===1?'':'s');
}
function save(){
  try{localStorage.setItem(key(),JSON.stringify(nodes));}catch{say('Browser storage is full. Open the generated code in Playground to keep a copy.');}
  runner?.abort();runner=null;
  $('code').textContent=compileBlocks(nodes,picker.value);
  $('result').textContent='Ready to run.';$('undo').disabled=!history.length;
  updateProgramSummary();
}
function dropZone(el,action){
  el.ondragover=e=>{if(drag){e.preventDefault();e.stopPropagation();}};
  el.ondrop=e=>{e.preventDefault();e.stopPropagation();if(drag)action(drag);drag=null;};
}
function add(spec,path=target){
  if(path && spec.group==='Program' && spec.name!=='Custom expression' && nodeAt(path.slice(0,-1)).inputs[path.at(-1)]!=='body'){say('Place instructions inside a body socket or choose Add program step.');return;}
  snapshot();
  const node=instantiate(spec);
  if(path){nodeAt(path.slice(0,-1)).slots[path.at(-1)]=node;}
  else{nodes.push(node);path=[nodes.length-1];}
  target=node.slots.length?[...path,0]:null;
  draw();say('Added '+spec.name+'.');
}
function showLibrary(){
  const group=$('group').value,query=$('search').value.trim().toLowerCase();
  const matches=catalog.filter(b=>(group==='All blocks'||group===b.group)&&(!query||(b.group+' '+b.name).toLowerCase().includes(query)));
  const host=$('palette');host.replaceChildren();
  const libraryCount=$('library-count');
  if(libraryCount)libraryCount.textContent=String(matches.length);
  function page(start){
    for(const spec of matches.slice(start,start+60)){
      const b=button(spec.name,()=>add(spec));b.append(element('small',spec.group));b.dataset.group=spec.group;
      b.title=spec.tip || spec.pattern;b.draggable=true;b.ondragstart=e=>{drag=spec;e.dataTransfer.setData('text/plain',spec.name);};b.ondragend=()=>drag=null;host.append(b);
    }
    if(matches.length>start+60){const more=button('More blocks',()=>{more.remove();page(start+60);});host.append(more);}
  }
  page(0);if(!matches.length)host.append(element('p','No matching blocks.'));
}
function library(){
  const previous=$('group').value;
  discover.hidden=!['ruby','python'].includes(picker.value) || runtimeLibraries.has(picker.value);
  catalog=[...blockLibrary(picker.value,docs,runtimeLibraries.get(picker.value)),...custom];
  const groups=['All blocks','Values','Transform','Program',...new Set(catalog.map(x=>x.group).filter(x=>!['Values','Transform','Program'].includes(x)).sort())];
  $('group').replaceChildren(...groups.map(g=>new Option(g,g)));
  if(groups.includes(previous))$('group').value=previous;showLibrary();
}
function field(value,label,commit){
  const input=element('input');input.value=value;input.setAttribute('aria-label',label);
  input.onfocus=snapshot;input.oninput=()=>{commit(input.value);save();};return input;
}
function card(node,path){
  const el=element('div');el.className='node';const bar=element('div');bar.className='bar';
  const title=element('strong',node.name);title.append(element('small',node.group));bar.append(title);
  const controls=element('div');
  if(path.length===1)for(const [icon,delta] of [['↑',-1],['↓',1]]){
    const next=path[0]+delta,b=button(icon,()=>{snapshot();[nodes[next],nodes[path[0]]]=[nodes[path[0]],nodes[next]];target=null;draw();});
    b.disabled=next<0||next>=nodes.length;b.setAttribute('aria-label','Move '+node.name+(delta<0?' up':' down'));controls.append(b);
  }
  const remove=button('×',()=>{snapshot();if(path.length===1)nodes.splice(path[0],1);else nodeAt(path.slice(0,-1)).slots[path.at(-1)]='';target=null;draw();});
  remove.setAttribute('aria-label','Remove '+node.name);controls.append(remove);bar.append(controls);el.append(bar);
  if(node.tip)el.title=node.tip;
  if(!node.inputs.length)el.append(field(node.pattern,node.name+' source',value=>node.pattern=value));
  node.slots.forEach((slot,i)=>{
    const slotPath=[...path,i],wrap=element('div');wrap.className='socket';
    if(String(target)===String(slotPath))wrap.classList.add('active');
    const label=button(node.inputs[i]+' ↙',()=>{target=slotPath;paint();say('Choose a library block for '+node.name+' · '+node.inputs[i]+'.');});
    label.className='slot-name';wrap.append(label);
    if(typeof slot==='object')wrap.append(card(slot,slotPath));
    else wrap.append(field(slot,node.name+' '+node.inputs[i],value=>node.slots[i]=value));
    dropZone(wrap,spec=>add(spec,slotPath));el.append(wrap);
  });
  return el;
}
function paint(){
  $('tree').replaceChildren(...nodes.map((n,i)=>card(n,[i])));
  $('destination').textContent=target?'Adding to '+nodeAt(target.slice(0,-1)).name+' · '+nodeAt(target.slice(0,-1)).inputs[target.at(-1)]+'. Click a library block or drop it onto a socket.':'Choose a block to add a step. Select a socket to nest a block inside it.';
}
function draw(){paint();save();}
function load(){
  try{custom=JSON.parse(localStorage.getItem('codefield.blockLibrary.'+picker.value)) || [];}catch{custom=[];}
  history=[];target=null;library();
  try{nodes=JSON.parse(localStorage.getItem(key()));}catch{nodes=null;}
  if(!Array.isArray(nodes)){nodes=[instantiate(catalog.find(b=>b.name==='Print'))];nodes[0].slots[0]='"hello"';target=[0,0];}
  $('task').hidden=!tasks[mode.value];$('task').textContent=tasks[mode.value]?.text || '';
  $('run').textContent=['javascript','ruby','python'].includes(picker.value)?'Run':picker.value==='elixir'?'Export to run':'Run online';
  say('');draw();
}
$('append').onclick=()=>{target=null;paint();say('Choose a library block to append a step.');};
dropZone($('append'),spec=>add(spec,null));
$('undo').onclick=()=>{if(history.length){nodes=JSON.parse(history.pop());target=null;draw();}};
$('search').oninput=showLibrary;$('group').onchange=showLibrary;
picker.onchange=load;mode.onchange=load;
$('open').onclick=()=>{try{sessionStorage.setItem('codefield.blocks.transfer',JSON.stringify({language:picker.value,code:$('code').textContent}));location.assign('./index.html?from=blocks');}catch{say('Browser storage is unavailable. Copy the generated code into Playground.');}};
$('run').onclick=async()=>{
  showPanel('output');
  const lang=picker.value;
  if(lang==='elixir'){say('Open the generated program in Playground and download the .exs file to run with Elixir.');return;}
  if(!['ruby','javascript','python'].includes(lang)&&!confirm('Send this program to '+(lang==='rust'?'Rust Playground':'Compiler Explorer')+' to run it?'))return;
  runner?.abort();const current=runner=new AbortController();$('result').textContent='Running…';
  try{
    const res=await runProgram(lang,$('code').textContent,{signal:current.signal});
    if(runner!==current)return;
    const output=(res.output || '').trim();
    $('result').textContent=[output,res.stderr,res.ok?res.value:res.error].filter(v=>v!=null&&v!==''&&v!=='undefined').join('\n') || '(no output)';
    const task=tasks[mode.value];if(task){
      const has=(ns,name)=>ns.some(n=>n.name===name || has(n.slots.filter(v=>typeof v==='object'),name));
      say(res.ok && output===task.expected && has(nodes,task.method) ? 'Exercise complete ✓' : 'Aim for output '+task.expected+' using '+task.method+'.');
    }
  }catch(error){if(runner===current)$('result').textContent=error.message;}
};
load();
const form=$('custom-form');
form.onsubmit=event=>{
  event.preventDefault();
  const name=form.elements.blockName.value.trim(),pattern=form.elements.pattern.value.trim();
  if(!name||!pattern)return;
  const numbered=[...pattern.matchAll(/\{([1-9])\}/g)].map(m=>Number(m[1]));
  const inputs=Array.from({length:Math.max(0,...numbered)},(_,i)=>'input '+(i+1));
  if(inputs.some((_,i)=>!numbered.includes(i+1))){say('Number the sockets consecutively from {1}.');return;}
  const spec={group:'My blocks',name,pattern,inputs,tip:pattern};
  custom=custom.filter(b=>b.name!==name);custom.push(spec);
  try{localStorage.setItem('codefield.blockLibrary.'+picker.value,JSON.stringify(custom));}catch{say('Custom block available for this visit. Browser storage is unavailable.');}
  library();$('group').value='My blocks';$('search').value='';showLibrary();form.reset();form.closest('details').open=false;
};
fetch('./ruby-official-docs.json').then(r=>r.ok?r.json():{}).then(data=>{docs=data;if(picker.value==='ruby')library();}).catch(()=>{});

$('show-blocks').onclick=()=>{ $('block-studio').hidden=false; $('explorer-view').hidden=true; $('show-blocks').setAttribute('aria-pressed','true'); $('show-explorer').setAttribute('aria-pressed','false'); };
$('show-explorer').onclick=()=>{ $('block-studio').hidden=true; $('explorer-view').hidden=false; $('show-blocks').setAttribute('aria-pressed','false'); $('show-explorer').setAttribute('aria-pressed','true'); };
dropZone($('tree'),spec=>add(spec,null));

function showPanel(name){
  const codeTab=$('code-tab'),outputTab=$('output-tab'),codePanel=$('code-panel'),outputPanel=$('output-panel');
  if(!codeTab||!outputTab)return;
  const code=name==='code';
  codeTab.setAttribute('aria-selected',String(code));outputTab.setAttribute('aria-selected',String(!code));
  codePanel.hidden=!code;outputPanel.hidden=code;
}
for(const [tab,name] of [[$('code-tab'),'code'],[$('output-tab'),'output']]){
  tab?.addEventListener('click',()=>showPanel(name));
  tab?.addEventListener('keydown',event=>{if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;event.preventDefault();showPanel(name==='code'?'output':'code');(name==='code'?$('output-tab'):$('code-tab')).focus();});
}
$('copy-code')?.addEventListener('click',async()=>{
  const text=$('code').textContent;
  try{await navigator.clipboard.writeText(text);say('Generated code copied.');}
  catch{say('Copy is unavailable in this browser. Select the code and copy it manually.');}
});
showPanel('code');
updateProgramSummary();
