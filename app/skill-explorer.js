import {exampleWorkbench} from './example-workbench.js';
import {topics} from './skill-explorer-data.js';
const $=id=>document.getElementById(id);
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const attempts=read('codefield.practice.v1',{}).attempts||{};
const query=new URLSearchParams(location.search);let selected=topics.find(t=>t.id===query.get('skill'))||topics[0],language=read('codefield.skill.language','javascript');
if(!selected.code[language])language='javascript';
let catalog=[],workbench;
function drawList(){
 const list=$('skills');list.replaceChildren();const filter=$('filter').value.toLowerCase();
 for(const topic of topics.filter(t=>(t.name+' '+t.kind).toLowerCase().includes(filter))){const b=el('button',topic.name);b.className='skill-choice';b.setAttribute('aria-pressed',String(topic===selected));b.onclick=()=>{selected=topic;draw()};list.append(b)}
}
function draw(){
 drawList();
 workbench?.destroy();
 const panel=$('detail');panel.replaceChildren();panel.append(el('small',selected.kind),el('h2',selected.name),el('p',selected.about),el('h3','What you can do'),el('p',selected.ops),el('h3','Cost and tradeoffs'),el('p',selected.cost));
 const label=el('label','Example language');label.htmlFor='example-language';const select=el('select');select.id='example-language';
 for(const [id,name] of Object.entries({javascript:'JavaScript',python:'Python',ruby:'Ruby',go:'Go',rust:'Rust'})){const opt=el('option',name);opt.value=id;select.append(opt)}select.value=language;select.onchange=()=>{language=select.value;try{localStorage.setItem('codefield.skill.language',JSON.stringify(language))}catch{}draw()};
 panel.append(label,select);workbench=exampleWorkbench(panel,language,selected);
 const actions=el('div');actions.className='skill-actions';
 const edit=el('button','Open example in Playground');edit.type='button';edit.onclick=()=>{try{sessionStorage.setItem('codefield.blocks.transfer',JSON.stringify({language,code:workbench.getValue()}));window.top.location.href='index.html?from=blocks'}catch{edit.textContent='Copy the example above into Playground'}};
 const blocks=el('a','Build with blocks');blocks.href='visualization.html?language='+encodeURIComponent(language);actions.append(edit,blocks);panel.append(actions);
 const open=el('a','Explore matching problems →');open.className='action';open.href='problem-trails.html?browse=1&topic='+encodeURIComponent(selected.id);panel.append(open);
 const relevant=catalog.filter(q=>q.tags.some(t=>t.slug===selected.id));const completed=relevant.filter(q=>attempts[q.slug]?.passed).length;
 panel.append(el('p',completed+' of '+relevant.length+' catalog problems with this topic have passing examples on this device.'));
}
$('filter').oninput=drawList;draw();
try{const response=await fetch('catalog.json');if(!response.ok)throw Error();catalog=(await response.json()).questions;const counts=new Map();for(const q of catalog){if(!attempts[q.slug]?.passed)continue;for(const t of q.tags)counts.set(t.name,(counts.get(t.name)||0)+1)}const sorted=[...counts].sort((a,b)=>b[1]-a[1]);if(!sorted.length)$('progress').append(el('p','Pass a problem’s examples to start your activity chart.'));else for(const [name,count] of sorted){const box=el('div');box.className='skill-stat';box.append(el('strong',name),el('small',count+' problem'+(count===1?'':'s')));const bar=el('progress');bar.max=sorted[0][1];bar.value=count;bar.setAttribute('aria-label',name+' '+count+' examples passed');box.append(bar);$('progress').append(box)}draw()}catch{$('progress').append(el('p','Catalog unavailable. Your examples remain available.'))}
