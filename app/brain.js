import {activeEditor} from '../src/editor.js';
import {lazyCoach} from './lazy-coach.js';
import {BRAIN_EVENT,brainActions,publishBrainState,proposalSource,changeSummary,applyReviewedProposal} from './brain-model.js';

const style=document.createElement('link'); style.rel='stylesheet';
style.href=new URL('./brain.css?v=20261204-1',import.meta.url).href; document.head.append(style);
let evidence=null;
const mode=()=>location.pathname.includes('learn')?'lesson':location.pathname.includes('problem')||location.pathname.includes('practice')?'practice':'playground';
function pageContext() {
  const editor=activeEditor();
  const title=document.querySelector('#problem-title,.lesson-main h1,main h1')?.textContent || document.title.replace(/Codefield second display.*/,'Codefield second display');
  const headings=[...document.querySelectorAll('main h2,main h3')].filter(e=>e.getClientRects().length).slice(0,8).map(e=>e.textContent.trim()).join(' · ');
  const method=document.querySelector('.method-reader-title')?.textContent || '';
  const boardSummary=document.querySelector('main .board-status')?.textContent;
  const boardState=boardSummary?[...document.querySelectorAll('main p.sr-only')].map(node=>node.textContent).join('\n'):'';
  const boardControls=boardSummary?[...document.querySelectorAll('main input:not([type=password]):not([type=file]),main select')].map(node=>({control:node.getAttribute('aria-label') || node.labels?.[0]?.textContent?.trim() || node.name,value:node.type==='checkbox'?node.checked:node.value})).filter(row=>row.control).slice(0,24):[];
  const interfaceNote=boardSummary?'This is a VISUAL SCENE CONFIGURATION workspace. No source-code editor is required. Help with the selected script and its visible parameter controls. The output field contains observed UI values, not program execution. Suggest one concrete adjustment to an existing named control; do not ask the user to paste implementation source.':'';
  return {mode:mode(),title,language:editor?.getLanguage() || document.querySelector('#language')?.value || '',code:editor?.getValue() || '',selection:editor?.getSelection() || '',output:evidence?.output || (boardState?{scene:boardState,controls:boardControls}:'') || document.querySelector('#output')?.textContent?.slice(-6000) || '',details:`Current page: ${location.pathname.split('/').pop() || 'Playground'}\nVisible sections: ${headings}\nSelected reference: ${method}\n${interfaceNote}`};
}
function ensureCoach() {
  if (!window.codefieldCoach) lazyCoach({fallback:true,context:pageContext,insert:text=>activeEditor()?.insert(text)});
  return window.codefieldCoach;
}
function focusContext(state=evidence) {
  const context=pageContext();
  if (!state) return context;
  const stale=state.code!==undefined && state.code!==context.code;
  return {...context,output:state.output || context.output,details:[context.details,state.title || '',state.kind==='start'?'No run result is asserted. Help the learner get started.':stale?'The code was edited after this captured result. Treat the failure as previous evidence and compare it with the current source.':'Captured result is from this source.'].join('\n')};
}
async function askAction(action,goal='',state=evidence) {
  const coach=ensureCoach();
  await coach.open();
  return coach.ask(action.prompt+(goal.trim()?`\nMy goal: ${goal.trim().slice(0,2000)}`:''),action.label,focusContext(state));
}
function button(label,action,className='') {
  const node=document.createElement('button');node.type='button';node.textContent=label;node.className=className;node.onclick=action;return node;
}
function openBrain() {
  const existing=document.querySelector('#brain-menu');
  if(existing){existing.showModal();return;}
  const dialog=document.createElement('dialog');dialog.id='brain-menu';dialog.className='brain-dialog';
  dialog.setAttribute('aria-labelledby','brain-menu-title');
  const header=document.createElement('header');
  const title=document.createElement('h2');title.id='brain-menu-title';title.textContent='Let’s keep moving';
  header.append(title,button('Close · Esc',()=>dialog.close()));
  const subtitle=document.createElement('p');subtitle.textContent=`Brain · ${pageContext().title}`;
  const label=document.createElement('label');label.textContent='What are you trying to do? (optional)';
  const goal=document.createElement('textarea');goal.rows=2;goal.placeholder='Describe your goal or what feels confusing…';label.append(goal);
  const actions=document.createElement('div');actions.className='brain-action-grid';
  const error=document.createElement('p');error.setAttribute('role','status');
  for(const action of brainActions(mode(),evidence?.kind)) {
    const item=button(action.label,async()=>{
      item.disabled=true;
      try{dialog.close();await askAction(action,goal.value);}catch(e){window.codefieldCoach?.notify?.(e.message,true);}finally{item.disabled=false;}
    });
    actions.append(item);
  }
  const note=document.createElement('small');note.textContent='Uses your configured tutor and the Include code setting. Suggestions stay proposals until you apply them.';
  dialog.append(header,subtitle,label,actions,error,note);document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();goal.focus();
}

document.addEventListener(BRAIN_EVENT,event=>{
  const state=event.detail;
  if(!state || !['error','mismatch','success','applied','start'].includes(state.kind))return;
  evidence=state;
  if(['success','error','mismatch'].includes(state.kind))for(const card of document.querySelectorAll('.brain-nudge[data-brain-kind="applied"]')){
    if(card.brainCode===state.code)card.querySelector('p').textContent=state.kind==='success'?'The latest run completed. Inspect the output and check edge cases.':'The latest check still reports a problem. Inspect the result or ask the Brain for the next step.';
  }
  const host=state.host;
  if(!(host instanceof HTMLElement))return;
  for(const old of host.querySelectorAll(':scope > .brain-nudge'))old.remove();
  const card=document.createElement('section');card.className='brain-nudge';card.setAttribute('aria-label','Brain next step');
  card.dataset.brainKind=state.kind;card.brainCode=state.code;
  const title=document.createElement('strong');
  title.textContent=state.kind==='error'?'✦ Let’s work through this error':state.kind==='mismatch'?'✦ Let’s close the expected / actual gap':state.kind==='success'?'✦ It ran. Keep exploring.':state.kind==='applied'?'✦ Change applied. Check it next.':'✦ Start with a small plan';
  const copy=document.createElement('p');copy.textContent=state.kind==='error'||state.kind==='mismatch'?'Get a focused explanation grounded in this result.':'Choose the next useful step with your Brain.';
  const actions=document.createElement('div');
  if(state.kind==='applied')actions.append(button('Run this change',()=>{const run=[...document.querySelectorAll('#run,#test-run,[data-core-run]')].find(node=>node.getClientRects().length&&!node.disabled);if(run)run.click();else copy.textContent='Use the Run action in your workspace when it is ready.';}));
  if(typeof state.undo==='function') {
    const undo=button('Undo AI change',()=>{try{state.undo();undo.disabled=true;title.textContent='✦ AI change undone';copy.textContent='Your previous code is restored. Run it whenever you’re ready.';}catch(error){copy.textContent=error.message;undo.disabled=true;}});
    actions.append(undo);
  }
  for(const action of brainActions(mode(),state.kind).slice(0,3)){
    const item=button(action.label,async()=>{item.disabled=true;try{await askAction(action,'',state);}catch(e){copy.textContent=e.message;}finally{item.disabled=false;}});
    actions.append(item);
  }
  const dismiss=button('Dismiss',()=>card.remove(),'brain-dismiss');
  card.append(title,copy,actions,dismiss);host.append(card);
});

// Review uses the real editor API. A source change or editor switch invalidates
// the proposal; applying is one normal undoable edit and never executes it.
export function reviewBrainChange(suggestion) {
  const target=activeEditor();
  if(!target)throw Error('Open an editor before reviewing a code change.');
  const source=target.getValue(),range=target.getSelectionRange();
  const dialog=document.createElement('dialog');dialog.className='brain-dialog brain-review';
  dialog.setAttribute('aria-labelledby','brain-review-title');
  const header=document.createElement('header'),title=document.createElement('h2');title.id='brain-review-title';title.textContent='Review the proposed code';
  header.append(title,button('Close · Esc',()=>dialog.close()));
  const label=document.createElement('label');label.textContent='Apply to';
  const scope=document.createElement('select');scope.setAttribute('aria-label','Change scope');
  if(range.start===range.end){const choose=new Option('Choose where to apply this code','');choose.disabled=true;choose.selected=true;scope.append(choose);}
  scope.append(new Option(range.start===range.end?'Insert at caret':'Replace selected code','selection'),new Option('Replace the entire file','document'));
  label.append(scope);
  const summary=document.createElement('p'),columns=document.createElement('div');columns.className='brain-review-columns';
  const current=document.createElement('pre'),proposed=document.createElement('pre');current.setAttribute('aria-label','Current file');proposed.setAttribute('aria-label','Proposed file');current.textContent=source;
  columns.append(current,proposed);
  let next='';const paint=()=>{if(!scope.value){proposed.textContent=suggestion;summary.textContent='Choose whether to insert this snippet or replace the file.';return;}next=proposalSource(source,range,suggestion,scope.value);proposed.textContent=next;const diff=changeSummary(source,next);summary.textContent=`${diff.removed} lines replaced · ${diff.added} proposed lines. Review the full file before applying.`;};
  paint();
  const status=document.createElement('p');status.setAttribute('role','status');
  const apply=button('Apply reviewed change',()=>{
    if(!scope.value)return;
    try{if(!applyReviewedProposal(target,activeEditor(),source,next)){status.textContent='This suggestion does not change the file.';return;}}
    catch(error){status.textContent=error.message;apply.disabled=true;return;}
    dialog.close();
    publishBrainState({kind:'applied',code:next,title:'A reviewed AI suggestion was applied. Run it to verify behavior.',host:document.querySelector('.core-tools') || document.querySelector('#editor')?.parentElement,undo:()=>applyReviewedProposal(target,activeEditor(),next,source)});
  },'brain-primary');
  apply.disabled=!scope.value;scope.onchange=()=>{paint();apply.disabled=!scope.value;};
  const warning=document.createElement('small');warning.textContent='AI suggestions can be wrong. This applies code only; use Run or Run examples to check it. Undo restores your previous edit.';
  dialog.append(header,label,summary,columns,status,apply,warning);document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();scope.focus();
}

function mount() {
  if(location.pathname.endsWith('/demo.html') && new URLSearchParams(location.search).get('record')==='1')return;
  const launch=button('✦ Help me move forward',openBrain,'brain-launch');launch.id='brain-launch';launch.title='Brain actions · Alt + /';document.body.append(launch);
  const header=document.querySelector('body > header');
  const existingToggle=document.querySelector('#coach-toggle');if(existingToggle)existingToggle.textContent='✦ Brain';
  if(header && !document.querySelector('#coach-toggle')){const toggle=button('✦ Brain',()=>ensureCoach().open(),'coach-toggle');toggle.id='coach-toggle';header.append(toggle);}
  // Page-specific coaches keep their richer context; other routes get a shared
  // fallback after their synchronous initialization has completed.
  setTimeout(()=>ensureCoach(),0);
}
document.addEventListener('keydown',event=>{if(event.altKey && event.key==='/'){event.preventDefault();openBrain();}});
window.codefieldBrain=Object.freeze({open:openBrain,help:()=>askAction(brainActions(mode(),evidence?.kind)[0]),review:reviewBrainChange});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
