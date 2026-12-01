import {lessons,trace} from './trail-lessons.js';
export function teach(host,p){
 const id=p.id.slice(3),[unit,title,concept,worked,sample,experiment,reason]=lessons[id];
 function add(parent,tag,text){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 host.replaceChildren();add(host,'small',unit);add(host,'h2',title);add(host,'p',concept);
 const example=add(host,'section','');add(example,'h3','Work through an example');add(example,'p',worked);
 const lab=add(host,'section','');add(lab,'h3','Trace it yourself');
 const fixed={'quiet-stretch':'Limit = 2','safe-prefix':'Initial energy = 2','checkpoint-window':'Window width = 2','trail-markers':'Target = 5'};
 const label=add(lab,'label',(fixed[id]?fixed[id]+' · ':'')+(typeof sample==='string'?'Message':'Input values (JSON array)'));
 const input=add(label,'input','');input.value=typeof sample==='string'?sample:JSON.stringify(sample);
 const output=add(lab,'p','');output.setAttribute('role','status');
 const prev=add(lab,'button','← Back'),next=add(lab,'button','Next step →');let frames=[],cursor=0;
 function show(){output.textContent=frames.length?(cursor+1)+' / '+frames.length+' · '+frames[cursor]:'Check your input.';prev.disabled=cursor===0;next.disabled=cursor+1>=frames.length}
 function reset(){try{const v=typeof sample==='string'?input.value:JSON.parse(input.value);
 if(typeof sample==='string'?!/^[a-z]{0,100}$/.test(v):!Array.isArray(v)||v.length>100||!v.every(Number.isSafeInteger))throw Error('Use up to 100 '+(typeof sample==='string'?'lowercase letters.':'whole numbers.'));
 if(id==='trail-markers'&&v.some((x,i)=>i&&x<=v[i-1]))throw Error('Use distinct values in increasing order.');
 if(id==='checkpoint-window'&&v.length<2)throw Error('Enter at least two readings.');
 if(id==='repair-gaps'&&v.some(x=>x!==0&&x!==1))throw Error('Tiles must be 0 or 1.');
 if(id==='supply-choice'&&v.some(x=>x<0))throw Error('Use nonnegative camp values.');
 frames=trace(id,v);cursor=0;show()}catch(e){frames=[];cursor=0;show();output.textContent=e instanceof SyntaxError?'Enter an array such as [2, 3, 4].':e.message}}
 prev.onclick=()=>{cursor--;show()};next.onclick=()=>{cursor++;show()};input.oninput=reset;reset();
 add(lab,'p',experiment);const reveal=add(lab,'details','');add(reveal,'summary','Explain the reasoning');add(reveal,'p',reason);
 const note=add(host,'label','Your explanation');const field=add(note,'textarea','');field.placeholder='What changed? Which rule stayed true?';const key='codefield.original.notes.'+id;
 try{field.value=localStorage.getItem(key)||''}catch{}field.oninput=()=>{try{localStorage.setItem(key,field.value)}catch{}};
 add(host,'h3','Apply it · '+p.title);add(host,'p',p.statement);
}
