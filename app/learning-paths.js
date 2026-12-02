import {progressCharts} from './progress-charts.js';
import {extraPaths} from './learning-paths-extra.js';
import {stageLessons} from './path-stage-lessons.js';
import {paths as originalPaths} from './learning-paths-data.js';
const paths=[...originalPaths,...extraPaths];
import {languages,languageOptions} from './languages.js';
import {catalogIndex} from './practice-data.js';
import {mountStudyBoard} from './learning-board.js';

const $=selector=>document.querySelector(selector);
const params=new URLSearchParams(location.search);
const language=$('#path-language');
let selected=paths.find(path=>path.id===params.get('path')) || paths[0];
let catalog=[];
let store={attempts:{},solutions:[]};
try {store={...store,...JSON.parse(localStorage.getItem('codefield.practice.v1') || '{}')};}catch{}
languageOptions(language,Object.hasOwn(languages,params.get('language'))?params.get('language'):'javascript');
const node=(tag,text,className)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=text;if(className)element.className=className;return element;};
const link=(text,href,className)=>{const a=node('a',text,className);a.href=href;return a;};
function completed(slug){return !!store.attempts?.[slug]?.passed || (store.solutions||[]).some(row=>row.slug===slug && (row.verified || row.passed));}
function problemLink(slug){return './problems-v2.html?'+new URLSearchParams({p:slug,language:language.value,mode:'problem',path:selected.id});}
function renderList(){
  const filter=$('#path-filter').value.toLowerCase().trim(),list=$('#path-list');list.replaceChildren();
  for(const path of paths.filter(item=>(item.title+' '+item.intro).toLowerCase().includes(filter))){
    const slugs=path.stages.flatMap(stage=>stage.slice(2)),count=slugs.filter(completed).length;
    const button=node('button',undefined,'path-choice');button.type='button';button.setAttribute('aria-current',String(path.id===selected.id));
    button.append(node('strong',path.title),node('small',count+' / '+slugs.length+' practiced'));button.onclick=()=>{selected=path;render();};
    list.append(button);
  }
}
function render(){
  const url=new URL(location.href);url.searchParams.set('path',selected.id);url.searchParams.set('language',language.value);history.replaceState(null,'',url);
  renderList();
  const content=$('#path-content');content.replaceChildren();
  const heading=node('div',undefined,'path-title');
  heading.append(node('p','SKILL PATH','eyebrow'),node('h2',selected.title),node('p',selected.intro));
  const all=selected.stages.flatMap(stage=>stage.slice(2));
  const next=all.find(slug=>!completed(slug));
  const actions=node('div',undefined,'path-actions');
  actions.append(link('Study the concept','./learn.html?'+new URLSearchParams({lesson:selected.lesson,language:language.value,path:selected.id}),'path-button'));
  if(next)actions.append(link('Continue · '+(catalog.find(p=>p.slug===next)?.title || next.replaceAll('-',' ')),problemLink(next),'path-button primary'));
  heading.append(actions);
  const completedCount=all.filter(completed).length,percent=Math.round(100*completedCount/all.length);
  const dashboard=node('div',undefined,'path-dashboard'),ring=node('div',undefined,'path-ring');
  ring.style.background='conic-gradient(var(--cf-85ddba,#85ddba) '+percent+'%, var(--cf-344657,#344657) 0)';
  ring.setAttribute('role','img');ring.setAttribute('aria-label',completedCount+' of '+all.length+' path problems have passed examples');
  ring.append(node('span',percent+'%'));
  const text=node('div');text.append(node('strong',completedCount+' / '+all.length+' problems'),node('small','Examples passed on this device'));
  const milestone=node('p',completedCount===all.length?'✦ Path complete':completedCount>=6?'✦ Advanced explorer':completedCount>=3?'✦ First stage milestone':completedCount?'✦ First problem milestone':'Your first solved problem starts this path.','path-milestone');
  text.append(milestone);dashboard.append(ring,text);heading.append(dashboard);content.append(heading);
  const studyHost=node('div',undefined,'path-study-board');
  content.append(studyHost);
  const nextProblem=catalog.find(problem=>problem.slug===next);
  mountStudyBoard(studyHost,{
    key:'path:'+selected.id,
    surface:'path',
    context:{
      title:selected.title,
      kind:'Skill path',
      track:selected.stages.length+' stages · '+all.length+' problems',
      language:languages[language.value]||language.value,
      objective:selected.intro,
      stage:selected.stages[0]?.[0]||'',
      actionHref:next?problemLink(next):'./problems-v2.html',
      actionLabel:next?'Open '+(nextProblem?.title||next.replaceAll('-',' ')):'Browse practice'
    }
  });
  selected.stages.forEach((stage,index)=>{
    const [title,guide,...slugs]=stage,section=node('section',undefined,'path-stage');
    const top=node('div',undefined,'stage-heading');
    top.append(node('div','STAGE '+(index+1)+' · '+['FOUNDATIONS','INTERMEDIATE','ADVANCED'][index],'eyebrow'),node('h3',title),node('p',guide));
    const count=slugs.filter(completed).length;
    const summary=node('small',count+' / '+slugs.length+' examples passed');
    const meter=document.createElement('progress');meter.max=slugs.length;meter.value=count;meter.setAttribute('aria-label',title+' progress');
    top.append(summary,meter);section.append(top);
    const lesson=node('section',undefined,'stage-lesson');
    lesson.append(node('span','LESSON · '+languages[language.value],'eyebrow'),node('h4','Understand the idea'),node('p',stageLessons[selected.id][index]));
    const exercise=node('p',undefined,'stage-exercise');
    exercise.append(node('strong','Try it in the editor. '),document.createTextNode(guide+' Trace a small input, then change an edge case and explain what changes.'));
    lesson.append(exercise);
    const lessonActions=node('div',undefined,'path-actions');
    lessonActions.append(link('Open concept lesson','./learn.html?'+new URLSearchParams({lesson:selected.lesson,language:language.value,path:selected.id}),'path-button'),link('Explore language syntax','./documentation-lab.html?'+new URLSearchParams({language:language.value}),'path-button'));
    lesson.append(lessonActions);section.append(lesson);
    section.append(node('h4','Apply it to problems','stage-practice-title'));
    const list=node('div',undefined,'path-problems');
    for(const slug of slugs){
      const problem=catalog.find(p=>p.slug===slug);
      const row=link('',problemLink(slug),'path-problem');
      const icon=node('span',completed(slug)?'✓':'○','problem-check');
      const info=node('span',undefined,'problem-name');
      const prompt=['Start here · trace the example and name the state.','Build on it · explain the invariant and test a boundary.','Stretch · compare approaches and analyze time and space.'][slugs.indexOf(slug)];
      info.append(node('strong',problem?.title || slug.replaceAll('-',' ')),node('small',(problem?.difficulty || 'Practice problem')+' · '+prompt));
      row.append(icon,info,node('span','Open →'));list.append(row);
    }
    section.append(list);
    const workshop=node('details',undefined,'stage-workshop');
    workshop.append(node('summary','Practice plan and self-check'));
    const steps=node('ol');
    const prompts=[
      'Read the linked lesson and use its editor to test the core operation with a small input.',
      'Before each problem, write down the inputs, output, constraints, and one example you can trace by hand.',
      'State the invariant or decision your algorithm maintains. Trace it across the example and a boundary case.',
      'Solve in the practice editor, inspect the output and trace, then test an empty, single-item, repeated, or extreme input when the problem permits it.',
      'Explain the time and space cost. Compare another approach, and record what changed before moving on.'
    ];
    for(const prompt of prompts)steps.append(node('li',prompt));
    workshop.append(steps);section.append(workshop);content.append(section);
  });
  const unique=new Set(paths.flatMap(path=>path.stages.flatMap(stage=>stage.slice(2))));
  content.append(progressCharts(catalog,store.attempts));
  $('#total').replaceChildren(node('strong',String([...unique].filter(completed).length)),node('span','problems with examples passed'),node('small',unique.size+' distinct problems across '+paths.length+' paths'));
}
language.onchange=render;$('#path-filter').oninput=renderList;
catalogIndex().then(data=>{catalog=data;render();}).catch(()=>render());
render();
