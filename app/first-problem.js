import {compiledFirstSteps} from './first-step-examples.js';
import {createEditor} from './workspace-editor.js';
import {runProgram} from './languages.js';
import {applyCompilerBaseline,clearCompilerBaseline,revealCompilerNode} from './compiler-baseline-view.js';
const stages=[
 {id:'values',title:'Values and output',lesson:'values-types',concept:'A variable gives a value a name. Printing displays a value so you can see it. A number and a quoted piece of text are different kinds of values.',example:'Imagine a box labeled score. Put 2 in the box, then print the value in the box.',task:'Change the value of score so the program prints 3.',expected:'3',code:{javascript:'let score = 2;\nconsole.log(score);',python:'score = 2\nprint(score)',ruby:'score = 2\nputs score'}},
 {id:'list',title:'Lists and positions',lesson:'arrays-loops',concept:'A list keeps values in order. Its first position is index 0. Reading an index gives you the value stored there.',example:'For [4, 7, 4], position 0 holds 4 and position 1 holds 7.',task:'Change the index to print the second value, 7.',expected:'7',code:{javascript:'let numbers = [4, 7, 4];\nconsole.log(numbers[0]);',python:'numbers = [4, 7, 4]\nprint(numbers[0])',ruby:'numbers = [4, 7, 4]\nputs numbers[0]'}},
 {id:'loop',title:'Repeat a step',lesson:'arrays-loops',concept:'A loop visits values one at a time. An accumulator keeps a running result between visits.',example:'Start with total = 0. After seeing 2 the total is 2. After seeing 3 the total is 5.',task:'Add each value to total so the program prints 5.',expected:'5',code:{javascript:'let total = 0;\nfor (const number of [2, 3]) {\n  // Add number to total here\n}\nconsole.log(total);',python:'total = 0\nfor number in [2, 3]:\n    pass  # Add number to total here\nprint(total)',ruby:'total = 0\n[2, 3].each do |number|\n  # Add number to total here\nend\nputs total'}},
 {id:'duplicate',title:'Your first problem',problem:'contains-duplicate',concept:'A duplicate is a value appearing more than once. The problem asks for true when any value repeats and false when every value is different.',example:'Trace [4, 7, 4]. You see 4, then 7, then 4 again. The answer is true. For [4, 7], the answer is false.',task:'Open the problem, inspect the examples, and write a function that returns the answer. Run the examples to check your approach.',tip:'A simple first approach compares each value with the values after it. Once it works, consider remembering values you have already seen.'},
 {id:'next',title:'Keep building',lesson:'hash-maps',concept:'A set can remember values already encountered. Checking membership lets you notice a repeated value without comparing every pair.',example:'Start with an empty set. Add 4 and 7. When 4 appears again, it is already in the set.',task:'Explore sets and maps, then return to Contains Duplicate and try a second approach.'}
];
for(const stage of stages)if(stage.code)Object.assign(stage.code,compiledFirstSteps[stage.id]);
const key='codefield.first-problem.v1', $=s=>document.querySelector(s);
let saved={done:{},drafts:{},stage:0,language:'javascript'};
try{saved={...saved,...JSON.parse(localStorage.getItem(key)||'{}')};}catch{}
saved.stage=Math.max(0,Math.min(stages.length-1,Number(saved.stage)||0));
const param=new URLSearchParams(location.search),requested=param.get('language');
if(Object.hasOwn(stages[0].code,requested))saved.language=requested;
$('#language').value=saved.language;
let editor,revision=0;
function persist(){try{localStorage.setItem(key,JSON.stringify(saved));}catch{}}
function saveDraft(){if(editor){saved.drafts[stages[saved.stage].id+':'+saved.language]=editor.getValue();persist();}}
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
function action(text,url,cls='first-button'){const link=make('a',text,cls);link.href=url;return link;}
function render(){
 const stamp=++revision;editor?.destroy();editor=null;
 const stage=stages[saved.stage],content=$('#content'),list=$('#steps');content.replaceChildren();list.replaceChildren();
 const attempts=(()=>{try{return JSON.parse(localStorage.getItem('codefield.practice.v1')||'{}').attempts||{};}catch{return {};}})();
 if(attempts['contains-duplicate']?.passed)saved.done.duplicate=true;
 stages.forEach((item,i)=>{const button=make('button',undefined,'first-step');button.type='button';button.setAttribute('aria-current',String(i===saved.stage));button.append(make('span',saved.done[item.id]?'✓':String(i+1)),make('strong',item.title));button.onclick=()=>{saveDraft();saved.stage=i;persist();render();};list.append(button);});
 $('#progress').textContent=stages.filter(s=>saved.done[s.id]).length+' of '+stages.length+' complete';
 const hero=make('div',undefined,'first-card');hero.append(make('p','STEP '+(saved.stage+1)+' OF '+stages.length,'first-kicker'),make('h2',stage.title),make('p',stage.concept),make('div',stage.example,'first-example'));content.append(hero);
 const practice=make('section',undefined,'first-card');practice.append(make('h3',stage.problem?'Apply what you learned':'Try it'),make('p',stage.task));content.append(practice);
 if(stage.code){
  const host=make('div');practice.append(host);
  const controls=make('div',undefined,'first-actions'),run=make('button','Run & check','first-button primary'),reset=make('button','Reset','first-button'),result=make('pre','','first-result');
  run.type=reset.type='button';result.setAttribute('role','status');controls.append(run,reset);practice.append(controls,result);
  editor=createEditor(host,{language:saved.language,surface:'learn',value:saved.drafts[stage.id+':'+saved.language]??stage.code[saved.language],label:stage.title+' exercise',autoIndent:true,onChange:saveDraft});
  reset.onclick=()=>{editor.setValue(stage.code[saved.language]);saveDraft();clearCompilerBaseline(result);editor.clearErrorLine?.();result.textContent='';};
  run.onclick=async()=>{run.disabled=true;const code=editor.getValue(),language=saved.language;clearCompilerBaseline(result);editor.clearErrorLine?.();result.textContent='Running…';const response=await runProgram(language,code);if(stamp!==revision)return;run.disabled=false;if(!response.ok){const baseline=applyCompilerBaseline(result,response,language);if(!baseline)result.textContent=response.error||'The program could not run.';if(baseline?.line)editor.showErrorLine?.(baseline.line);if(baseline)revealCompilerNode(result);return;}const actual=(response.output||'').trim();const passed=actual===stage.expected;result.textContent=(passed?'✓ Passed':'Keep trying')+'\nExpected: '+stage.expected+'\nYour output: '+(actual||'(empty)');if(passed){saved.done[stage.id]=true;persist();$('#progress').textContent=stages.filter(s=>saved.done[s.id]).length+' of '+stages.length+' complete';list.children[saved.stage].querySelector('span').textContent='✓';next.hidden=false;}};
  const next=make('button','Continue →','first-button primary');next.type='button';next.hidden=!saved.done[stage.id];next.onclick=()=>{saveDraft();saved.stage++;persist();render();};practice.append(next);
 }else if(stage.problem){
  practice.append(make('p',stage.tip,'first-example'));
  practice.append(action('Open Contains Duplicate →','practice.html?'+new URLSearchParams({p:stage.problem,language:saved.language,mode:'problem',journey:'first'}),'first-button primary'));
 }else{
  practice.append(action('Learn sets and maps →','learn.html?'+new URLSearchParams({lesson:stage.lesson,language:saved.language,journey:'first'}),'first-button primary'));
  practice.append(action('Explore all problem paths','learning-paths.html?'+new URLSearchParams({path:'hashing',language:saved.language})));
 }
 if(stage.lesson && stage.code)practice.append(action('Read the full lesson','learn.html?'+new URLSearchParams({lesson:stage.lesson,language:saved.language,journey:'first'}),'first-secondary'));
 const url=new URL(location.href);url.searchParams.set('language',saved.language);history.replaceState(null,'',url);persist();
}
$('#language').onchange=event=>{saveDraft();saved.language=event.target.value;persist();render();};
render();
