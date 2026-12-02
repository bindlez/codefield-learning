import {codeInsights} from './code-insights.js';
import {lineOverview} from './line-overview.js';
import {traceCharts} from './value-charts.js';
import {themeEditor} from './theme-editor.js';
import {inferVariables} from '../src/inference.js';
import {expressionPreview} from '../src/method-preview.js';
import {createTraceView} from '../src/trace-view.js';

// This panel never evaluates the learner's code. Trace data is supplied by its host.
export function mountInsights(host,language,getEditor,getObservation){
  const root=document.createElement('section');root.className='insights-panel';root.setAttribute('aria-label','Code insights');
  root.innerHTML='<div class="insights-heading"><strong>Code insights</strong><span class="insights-position"></span></div><div class="insights-tabs" role="tablist" aria-label="Insight views"></div><div class="insights-body" role="tabpanel"></div>';
  const pad = host.querySelector('.editor-preview-layout') || host.querySelector('.code-editor');
  if (pad) pad.after(root);
  else host.append(root);
  const tabs=root.querySelector('.insights-tabs'),body=root.querySelector('.insights-body');
  const names=['Overview','Code structure','Dissect','Chains','Trace','Skills','Edit','Appearance'];let active='Overview',steps=[],index=0,onStep=null,marker=0,timer,renderRevision=0,traceView=null,disposeView=()=>{};
  const expand=document.createElement('button');
  expand.type='button';expand.className='insights-expand';expand.textContent='Expand';expand.setAttribute('aria-expanded','false');
  expand.onclick=()=>{const open=root.classList.toggle('insights-expanded');expand.textContent=open?'Compact':'Expand';expand.setAttribute('aria-expanded',String(open));};
  root.querySelector('.insights-heading').append(expand);
  const historyPreference={};
  const replay={};
  names.splice(1,0,'Execution');
  const themes=themeEditor(host);
  const make=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  function button(text,action){const node=make('button',text);node.type='button';node.onclick=action;return node;}
  function tabbar(){tabs.replaceChildren();for(const name of names){const b=button(name,()=>{active=name;render();});b.setAttribute('role','tab');b.setAttribute('aria-selected',String(name===active));tabs.append(b);}}
  function analyze(source){const lines=source.split('\n');let blank=0,comment=0;for(const line of lines){if(!line.trim())blank++;else if(/^\s*(#|\/\/|\*)/.test(line))comment++;}return {lines,blank,comment,code:lines.length-blank-comment};}
  function render(){
    disposeView();disposeView=()=>{};
    const revision=++renderRevision;tabbar();body.replaceChildren();const editor=getEditor();if(!editor)return;const source=editor.getValue(),stats=analyze(source);
    const caret=editor.getCaret();
    const before=source.slice(0,caret);
    root.querySelector('.insights-position').textContent='Ln '+before.split('\n').length+' · Col '+(caret-before.lastIndexOf('\n'));
    body.dataset.view=active.toLowerCase();
    if(active==='Execution'){
      if(language==='python')import('./python-replay.js').then(({pythonReplay})=>{if(active==='Execution' && revision===renderRevision)pythonReplay(body,editor,replay);});
      else import('./execution-explorer.js').then(({executionExplorer})=>{if(active==='Execution' && revision===renderRevision){const cleanup=executionExplorer(body,editor,replay,language);if(typeof cleanup==='function')disposeView=cleanup;}});
    }
    else if(active==='Overview'){
      const total=stats.lines.length,parts=[['Code',stats.code,'var(--cf-85ddba,#85ddba)'],['Comments',stats.comment,'var(--cf-aa9bec,#aa9bec)'],['Blank',stats.blank,'var(--cf-687b91,#687b91)']];
      const grid=make('div',undefined,'insights-overview'),donut=make('div',undefined,'insights-donut');let angle=0;const segments=parts.map(([,count,color])=>{const start=angle;angle+=count/total*100;return `${color} ${start}% ${angle}%`;});donut.style.background=`conic-gradient(${segments.join(',')})`;donut.setAttribute('role','img');donut.setAttribute('aria-label',parts.map(([name,count])=>`${name}: ${count} lines`).join(', '));donut.append(make('span',String(total)+' lines'));grid.append(donut);
      const legend=make('div',undefined,'insights-legend');for(const [name,count,color] of parts){const row=make('div');const dot=make('i');dot.style.background=color;row.append(dot,make('span',name),make('strong',String(count)));legend.append(row);}grid.append(legend);body.append(grid);
      const inferred=[...inferVariables(source,source.length,language)],counts=new Map();for(const [,type] of inferred)counts.set(type,(counts.get(type)||0)+1);
      const focus=lineOverview(editor,language,inferred,getObservation?.());if(focus)body.prepend(focus);
      if(counts.size){const chart=make('div',undefined,'insights-bars');chart.append(make('strong','Inferred binding types'));for(const [type,count] of counts){const row=make('div'),label=make('span',String(type)),bar=make('i'),number=make('small',String(count));bar.style.width=(100*count/inferred.length)+'%';row.append(label,bar,number);chart.append(row);}body.append(chart);}
      body.append(make('p','Line and type breakdowns are approximate; they do not execute the program.','insights-note'));
    } else if(active==='Code structure'){
      const analysis=codeInsights(source),entries=Object.entries(analysis.counts).filter(([,count])=>count>0);
      const chart=make('div',undefined,'insights-structure');
      const pie=make('div',undefined,'insights-donut');let offset=0;
      const colors=['var(--cf-a993ff,#a993ff)','var(--cf-e98fba,#e98fba)','var(--cf-69cbb7,#69cbb7)','var(--cf-f3bc76,#f3bc76)','var(--cf-78acf7,#78acf7)','var(--cf-8a96ab,#8a96ab)'];
      const segments=entries.map(([name,count],i)=>{const start=offset;offset+=100*count/analysis.total;return colors[i%colors.length]+' '+start+'% '+offset+'%';});
      pie.style.background=segments.length?'conic-gradient('+segments.join(',')+')':'var(--cf-293243,#293243)';
      pie.setAttribute('role','img');pie.setAttribute('aria-label',entries.map(([name,count])=>name+': '+count).join(', ') || 'No tokens');
      pie.append(make('span',analysis.total+' tokens'));chart.append(pie);
      const legend=make('div',undefined,'insights-legend');
      entries.forEach(([name,count],i)=>{const row=make('div'),dot=make('i');dot.style.background=colors[i%colors.length];row.append(dot,make('span',name),make('strong',String(count)));legend.append(row);});
      chart.append(legend);body.append(chart);
      body.append(make('p','Lexical estimate · counts are not measures of code quality.','insights-note'));
    } else if(active==='Dissect'){
      const vars=[...inferVariables(source,source.length,language)];body.append(make('p',`${stats.lines.length} lines · ${vars.length} inferred bindings`,'insights-note'));
      const list=make('div',undefined,'insights-items');for(const [name,type] of vars.slice(0,30)){list.append(button(name+' · '+type,()=>editor.find(name)));}if(!vars.length)list.append(make('p','Add a simple assignment to see inferred names here.'));body.append(list,make('p','Types are inferred from source and can be uncertain. Select a name to find it in the editor.','insights-note'));
    } else if(active==='Chains'){
      const lines=source.split('\n'),at=source.slice(0,editor.getCaret()).split('\n').length-1,line=(lines[at] || '').trim();const chain=line.match(/\b[A-Za-z_]\w*(?:\.[A-Za-z_]\w*[!?]?(?:\(\))?)+/);
      if(chain){const flow=make('div',undefined,'insights-flow');for(const part of chain[0].split('.'))flow.append(make('span',part));body.append(flow);const offset=source.split('\n').slice(0,at).reduce((n,s)=>n+s.length+1,0)+lines[at].length;const predicted=expressionPreview(source,offset,language);body.append(make('p',predicted?'Predicted result: '+JSON.stringify(predicted.after):'Select a method in autocomplete for available descriptions and previews.','insights-note'));}
      else body.append(make('p','Place the cursor on a method chain, such as word.chars.tally, to see its steps.'));
      body.append(make('p','Chain order comes from source text; it is not an execution trace.','insights-note'));
    } else if(active==='Trace'){
      if(!steps.length){body.append(make('p','Trace snapshots appear here when this workspace provides them.'));return;}
      index=Math.max(0,Math.min(index,steps.length-1));if(traceView && steps[index]?.id)traceView.selectIndex(index);const step=(traceView && steps[index]?.id ? traceView.selectedStep() : null) || steps[index];body.append(make('strong',`Step ${index+1} of ${steps.length}${step.line?' · line '+step.line:''} · ${step.event}`));
      if(step.story)body.append(make('p',step.story,'insights-trace-story'));
      const controls=make('div',undefined,'insights-controls');controls.append(button('← Previous',()=>onStep?.(Math.max(0,index-1))),button('Next →',()=>onStep?.(Math.min(steps.length-1,index+1))));const input=make('input');input.type='number';input.min='1';input.placeholder='Line';input.value=marker || '';input.setAttribute('aria-label','Replay marker line');input.onchange=()=>{marker=Math.max(0,Number(input.value)||0);};controls.append(input,button('Next marker',()=>{const next=steps.findIndex((entry,i)=>i>index&&entry.line===marker);if(next>=0)onStep?.(next);else{const note=root.querySelector('.insights-marker');if(note)note.textContent='No later recorded step at that line.';}}));body.append(controls,make('p','Markers navigate recorded steps; they do not pause execution.','insights-note insights-marker'));
      const chartSteps=steps.map(item=>({line:item.line,variables:(item.snapshot?.vars || item.variables || []).map(value=>({name:value.name,value:value.display ?? value.value}))}));
      body.append(traceCharts(chartSteps,index,next=>onStep?.(next),historyPreference));
      if(step.changes?.length){const changes=make('div',undefined,'insights-items');for(const change of step.changes.slice(0,6))changes.append(make('span',change.path+' '+((change.before?.display)??'—')+' → '+((change.after?.display)??'—')));body.append(changes);}
      const values=make('div',undefined,'insights-items');for(const value of step.snapshot?.vars || step.variables || [])values.append(make('span',value.name+' = '+(value.display ?? value.value)));body.append(values);
    } else if(active==='Skills') {
      body.append(make('p','Build your path · mark the concepts you have practiced on this device.','insights-note'));const topics=['Values & variables','Conditions','Loops','Collections','Functions','Problem solving'];const tree=make('div',undefined,'insights-skills');let saved=[];try{saved=JSON.parse(localStorage.getItem('codefield.insight.skills.'+language)||'[]');if(!Array.isArray(saved))saved=[];}catch{}
      topics.forEach((topic,i)=>{const label=make('label'),check=make('input');check.type='checkbox';check.checked=saved.includes(i);check.onchange=()=>{saved=check.checked?[...new Set([...saved,i])]:saved.filter(v=>v!==i);try{localStorage.setItem('codefield.insight.skills.'+language,JSON.stringify(saved));}catch{}};label.append(check,make('span',topic));tree.append(label);});body.append(tree,make('p','Self-reported progress · stored in this browser.','insights-note'));
    } else if(active==='Edit') {
      body.append(make('p','Find text, replace a selected match, or jump to a line.','insights-note'));
      const controls=make('div',undefined,'insights-edit'),find=make('input'),replacement=make('input'),line=make('input'),status=make('p','','insights-note');
      find.type='search';find.placeholder='Find';find.setAttribute('aria-label','Find code');replacement.type='text';replacement.placeholder='Replace with';replacement.setAttribute('aria-label','Replacement text');line.type='number';line.min='1';line.placeholder='Line';line.setAttribute('aria-label','Go to line');
      controls.append(find,button('Previous',()=>{status.textContent=find.value && editor.find(find.value,true)?'Match selected.':'No match found.';}),button('Next',()=>{status.textContent=find.value && editor.find(find.value)?'Match selected.':'No match found.';}),replacement,button('Replace',()=>{if(!find.value || editor.getSelection().toLocaleLowerCase()!==find.value.toLocaleLowerCase()){status.textContent='Find and select the match first.';return;}editor.insert(replacement.value);status.textContent='Replaced selection. Undo can restore it.';}),line,button('Go',()=>{const lines=editor.getValue().split('\n'),n=Number(line.value);if(!Number.isInteger(n)||n<1||n>lines.length){status.textContent='Enter a valid line number.';return;}const position=lines.slice(0,n-1).reduce((sum,item)=>sum+item.length+1,0);editor.selectRange(position,position);status.textContent='Moved to line '+n+'.';}));body.append(controls,status);
    } else {
      themes.render(body);

    }
  }
  function schedule(event){
    if(!event.target.matches('.code-input'))return;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(['Overview','Code structure','Dissect','Chains'].includes(active))render();
      else {
        const editor=getEditor();if(!editor)return;
        const before=editor.getValue().slice(0,editor.getCaret());
        root.querySelector('.insights-position').textContent='Ln '+before.split('\n').length+' · Col '+(editor.getCaret()-before.lastIndexOf('\n'));
      }
    },180);
  }
  host.addEventListener('input',schedule);host.addEventListener('keyup',schedule);host.addEventListener('click',schedule);render();
  return {element:root,setTrace(next,selected,handler){steps=next || [];index=selected || 0;onStep=handler || onStep;traceView=steps.length?createTraceView({steps},{selectedId:steps[index]?.id}):null;if(active==='Trace')render();},selectTraceStep(next){index=Math.max(0,Math.min(steps.length-1,Number(next)||0));if(active==='Trace')render();},destroy(){disposeView();clearTimeout(timer);host.removeEventListener('input',schedule);host.removeEventListener('keyup',schedule);host.removeEventListener('click',schedule);root.remove();}};
}
