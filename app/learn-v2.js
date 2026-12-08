import {compiledFirstSteps} from './first-step-examples.js';
import {fieldGuides} from './learn-field-guides.js';
import {createEditor} from './workspace-editor.js';
import {runProgram} from './languages.js';
import {applyCompilerBaseline,clearCompilerBaseline,revealCompilerNode} from './compiler-baseline-view.js';
const stages=[
 {id:'values',title:'Values and output',lesson:'values-types',concept:'A variable gives a value a name. Printing displays a value so you can see it. A number and a quoted piece of text are different kinds of values.',example:'Imagine a box labeled score. Put 2 in the box, then print the value in the box.',task:'Change the value of score so the program prints 3.',expected:'3',code:{javascript:'let score = 2;\nconsole.log(score);',python:'score = 2\nprint(score)',ruby:'score = 2\nputs score'}},
 {id:'variables',title:'Update a variable',lesson:'reading-code',concept:'An assignment evaluates the expression on the right first, then stores the result in the name on the left.',example:'If count starts at 2, adding 1 gives 3 and the new value replaces the old one.',task:'Change the update so the program prints 5.',expected:'5',code:{javascript:'let count = 2;\ncount = count + 1;\nconsole.log(count);',python:'count = 2\ncount = count + 1\nprint(count)',ruby:'count = 2\ncount = count + 1\nputs count'}},
 {id:'list',title:'Lists and positions',lesson:'arrays-loops',concept:'A list keeps values in order. Its first position is index 0. Reading an index gives you the value stored there.',example:'For [4, 7, 4], position 0 holds 4 and position 1 holds 7.',task:'Change the index to print the second value, 7.',expected:'7',code:{javascript:'let numbers = [4, 7, 4];\nconsole.log(numbers[0]);',python:'numbers = [4, 7, 4]\nprint(numbers[0])',ruby:'numbers = [4, 7, 4]\nputs numbers[0]'}},
 {id:'loop',title:'Repeat a step',lesson:'arrays-loops',concept:'A loop visits values one at a time. An accumulator keeps a running result between visits.',example:'Start with total = 0. After seeing 2 the total is 2. After seeing 3 the total is 5.',task:'Add each value to total so the program prints 5.',expected:'5',code:{javascript:'let total = 0;\nfor (const number of [2, 3]) {\n  // Add number to total here\n}\nconsole.log(total);',python:'total = 0\nfor number in [2, 3]:\n    pass  # Add number to total here\nprint(total)',ruby:'total = 0\n[2, 3].each do |number|\n  # Add number to total here\nend\nputs total'}},
 {id:'functions',title:'Functions and return values',lesson:'functions-scope',concept:'A function accepts input and returns an answer. Returning sends a value to the caller; printing displays a value.',example:'Double takes 3 as input and returns 6. The caller then prints the returned value.',task:'Complete the function so it returns twice its input and prints 6.',expected:'6',code:{javascript:'function double(n) {\n  return n;\n}\nconsole.log(double(3));',python:'def double(n):\n    return n\nprint(double(3))',ruby:'def double(n)\n  n\nend\nputs double(3)'}},
 {id:'duplicate',title:'Your first problem',problem:'contains-duplicate',concept:'A duplicate is a value appearing more than once. The problem asks for true when any value repeats and false when every value is different.',example:'Trace [4, 7, 4]. You see 4, then 7, then 4 again. The answer is true. For [4, 7], the answer is false.',task:'Open the problem, inspect the examples, and write a function that returns the answer. Run the examples to check your approach.',tip:'A simple first approach compares each value with the values after it. Once it works, consider remembering values you have already seen.'},
 {id:'sets',title:'Remember values with sets',lesson:'hash-maps',concept:'A set can remember values already encountered. Checking membership lets you notice a repeated value without comparing every pair.',example:'Start with an empty set. Add 4 and 7. When 4 appears again, it is already in the set.',task:'Explore sets and maps, then return to Contains Duplicate and try a second approach.'},
 {id:'maps',title:'Maps and lookups',lesson:'objects-maps',concept:'A map associates a key with a value. In Two Sum, a useful map stores a number as the key and its position as the value.',example:'If the map contains 2 → 0, looking up 2 gives position 0.',task:'Change the lookup to print the position of 7, which is 1.',expected:'1',code:{javascript:'const positions = {2: 0, 7: 1};\nconsole.log(positions[2]);',python:'positions = {2: 0, 7: 1}\nprint(positions[2])',ruby:'positions = {2 => 0, 7 => 1}\nputs positions[2]'}},
 {id:'two-sum',title:'Apply lookups in Two Sum',problem:'two-sum',concept:'For each number, the complement is the value needed to reach the target. A map can remember earlier numbers and their positions.',example:'For [2, 7] and target 9, 9 − 7 = 2. The earlier 2 is at position 0.',task:'Return the positions of two numbers whose sum equals the target.',tip:'Check whether the complement is already in the map before recording the current value.'}
];
for(const stage of stages)if(stage.code)Object.assign(stage.code,compiledFirstSteps[stage.id]);
const insights={
 values:['Read a value by its type','Numbers can be added. Quoted text is a string, so adding text can join characters instead. Try printing both 3 and "3", then compare what you see.'],
 variables:['Trace the assignment','Read the right side using the old value first. Write the result into the variable only after the expression has been evaluated. This order matters for count = count + 1.'],
 list:['Watch the boundary','A list of three items has indexes 0, 1 and 2. Draw each value in a box with its index underneath. Accessing index 3 goes beyond the last item.'],
 loop:['Trace the running state','Make a table with one row per visit. Record the current item and total after each update. Test a single item, a negative number and an empty list when the problem permits them.'],
 functions:['Follow the value back','Trace the argument into the function, evaluate the return expression, then follow the returned value back to the caller. A function can return a value even when nothing is printed.'],
 duplicate:['Compare two strategies','Comparing each pair uses no extra collection, but repeats comparisons as the input grows. A set remembers earlier values and can identify a repeat in a single pass.'],
 sets:['Check before adding','Ask whether the current value is already in the set before inserting it. Otherwise every first occurrence would look like a repeat.'],
 maps:['Keys and values','A key identifies an entry. Its value is the information stored for that key. In a problem that asks for positions, store indexes as values and handle a missing key explicitly.'],
 'two-sum':['Avoid using an item twice','Look for the complement among earlier entries before storing the current number. Trace [5, 5] with target 10 to see why two equal values can still have distinct positions.']
};
const predictions={
 variables:{question:'What is 2 + 1?',options:['2','3','21'],answer:1,why:'The previous value is 2, so adding 1 gives 3.'},
 maps:{question:'If a map stores 7 → 1, what does looking up 7 return?',options:['7','1','0'],answer:1,why:'The key 7 is associated with the value 1.'},
 values:{question:'What does the starter program print before you change it?',options:['2','3','score'],answer:0,why:'The name score currently holds 2.'},
 list:{question:'What value is at position 0?',options:['4','7','0'],answer:0,why:'Indexes begin at 0, so position 0 contains the first value.'},
 loop:{question:'After adding 2 and then 3, what is total?',options:['0','5','23'],answer:1,why:'Start at zero, add 2, then add 3.'},
 functions:{question:'What is the result of doubling 3?',options:['3','6','33'],answer:1,why:'Multiplying 3 by 2 produces 6.'}
};
const key='codefield.learn.v2.first-path', $=s=>document.querySelector(s);
let saved={done:{},drafts:{},predicted:{},stage:0,language:'javascript'};
try{saved={...saved,...JSON.parse(localStorage.getItem(key)||'{}')};}catch{}
saved.stage=Math.max(0,Math.min(stages.length-1,Number(saved.stage)||0));
const param=new URLSearchParams(location.search),requested=param.get('language');
if(Object.hasOwn(stages[0].code,requested))saved.language=requested;
if(!Object.hasOwn(stages[0].code,saved.language))saved.language='javascript';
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
 if(attempts['two-sum']?.passed)saved.done['two-sum']=true;
 stages.forEach((item,i)=>{const button=make('button',undefined,'first-step');button.type='button';button.setAttribute('aria-current',String(i===saved.stage));button.append(make('span',(saved.done[item.id+':'+saved.language]||saved.done[item.id])?'✓':String(i+1)),make('strong',item.title));button.onclick=()=>{saveDraft();saved.stage=i;persist();render();};list.append(button);});
 $('#progress').textContent=stages.filter(s=>saved.done[s.id+':'+saved.language]||saved.done[s.id]).length+' of '+stages.length+' complete';
 const guide=fieldGuides[stage.id];
 const hero=make('div',undefined,'first-card');hero.append(make('p','STEP '+(saved.stage+1)+' OF '+stages.length,'first-kicker'),make('h2',stage.title),make('p',stage.concept),make('div',stage.example,'first-example'));const insight=insights[stage.id];if(insight){const details=make('details',undefined,'learning-insight');details.append(make('summary',insight[0]),make('p',insight[1]));hero.append(details)}if(guide){hero.insertBefore(make('p',guide.group,'first-kicker'),hero.firstChild);hero.append(make('p','Your goal · '+guide.objective,'learning-objective'));const study=make('section',undefined,'study-guide');study.append(make('h3','Explore the idea'));guide.sections.forEach(([title,body],index)=>{const part=make('details',undefined,'study-section');part.append(make('summary',(index+1)+' · '+title),make('p',body));study.append(part)});hero.append(study)}content.append(hero);
 if(predictions[stage.id]){
  const question=predictions[stage.id],quiz=make('section',undefined,'first-card');
  quiz.append(make('h3','Predict before you run'),make('p',question.question));
  const feedback=make('p','','first-result');feedback.style.height='auto';
  question.options.forEach((answer,index)=>{const button=make('button',answer,'first-button');button.type='button';button.onclick=()=>{feedback.textContent=(index===question.answer?'✓ Correct. ':'Try again. ')+(index===question.answer?question.why:'Think through the example above.');if(index===question.answer){saved.predicted[stage.id+':'+saved.language]=true;persist();updateSteps();}};quiz.append(button);});
  quiz.append(feedback);content.append(quiz);
 }
 const progress=make('section',undefined,'learning-steps');progress.setAttribute('aria-live','polite');content.append(progress);
 function updateSteps(){
  const stepKey=stage.id+':'+saved.language;
  const checks=[true,!!saved.predicted[stepKey],!!saved.drafts[stepKey] && saved.drafts[stepKey]!==stage.code?.[saved.language],!!saved.done[stepKey]];
  if(!stage.code){progress.hidden=true;return;}
  progress.hidden=false;progress.replaceChildren(make('strong',checks.filter(Boolean).length+' / 4 learning steps'),make('p','Read concept · Predict · Edit code · Pass exercise'));
  const bar=document.createElement('progress');bar.max=4;bar.value=checks.filter(Boolean).length;bar.setAttribute('aria-label','Learning steps completed');progress.append(bar);
 }
 updateSteps();
 const practice=make('section',undefined,'first-card');practice.append(make('h3',stage.problem?'Apply what you learned':'Try it'),make('p',stage.task));content.append(practice);
 if(stage.code){
  const host=make('div'),pad=make('div',undefined,'lesson-pad');pad.append(host);practice.append(pad);
  const controls=make('div',undefined,'first-actions'),run=make('button','Run & check','first-button primary'),reset=make('button','Reset','first-button'),result=make('pre','','first-result');
  result.id='stage-result';result.setAttribute('aria-label','Exercise output');run.type=reset.type='button';result.setAttribute('role','status');controls.append(run,reset);practice.append(controls,result);practice.classList.add('lesson-practice');
  editor=createEditor(host,{language:saved.language,surface:'learn',value:saved.drafts[stage.id+':'+saved.language]??stage.code[saved.language],label:stage.title+' exercise',autoIndent:true,onChange:()=>{saveDraft();updateSteps();}});
  reset.onclick=()=>{editor.setValue(stage.code[saved.language]);saveDraft();clearCompilerBaseline(result);editor.clearErrorLine?.();result.textContent='';};
  run.onclick=async()=>{run.disabled=true;const code=editor.getValue(),language=saved.language;clearCompilerBaseline(result);editor.clearErrorLine?.();result.textContent='Running…';const response=await runProgram(language,code);if(stamp!==revision)return;run.disabled=false;if(editor.getValue()!==code){result.textContent='Draft changed. Run the current version to check it.';return;}if(!response.ok){const baseline=applyCompilerBaseline(result,response,language);if(!baseline)result.textContent=response.error||'The program could not run.';if(baseline?.line)editor.showErrorLine?.(baseline.line);if(baseline)revealCompilerNode(result);return;}const actual=(response.output||'').trim();const passed=actual===stage.expected;result.textContent=(passed?'✓ Passed':'Keep trying')+'\nExpected: '+stage.expected+'\nYour output: '+(actual||'(empty)');if(passed){saved.done[stage.id+':'+language]=true;updateSteps();persist();$('#progress').textContent=stages.filter(s=>saved.done[s.id+':'+saved.language]||saved.done[s.id]).length+' of '+stages.length+' complete';list.children[saved.stage].querySelector('span').textContent='✓';next.hidden=false;}};
  const next=make('button','Continue →','first-button primary');next.type='button';next.hidden=!saved.done[stage.id+':'+saved.language];next.onclick=()=>{saveDraft();saved.stage++;persist();render();};practice.append(next);
 }else if(stage.problem){
  practice.append(make('p',stage.tip,'first-example'));
  practice.append(action('Open '+(stage.problem==='two-sum'?'Two Sum':'Contains Duplicate')+' →','problems-v2.html?'+new URLSearchParams({p:stage.problem,language:saved.language,mode:'problem',journey:'v2'}),'first-button primary'));
  if(saved.done[stage.id] && saved.stage<stages.length-1){const proceed=make('button','Continue to the next concept →','first-button');proceed.type='button';proceed.onclick=()=>{saved.stage++;persist();render();};practice.append(proceed);}
  if(saved.done[stage.id] && stage.problem==='two-sum')practice.append(action('Explore more problem paths','learning-paths.html?'+new URLSearchParams({path:'hashing',language:saved.language}),'first-secondary'));
 }else{
  practice.append(action('Learn sets and maps →','learn.html?'+new URLSearchParams({lesson:stage.lesson,language:saved.language,journey:'v2'}),'first-button primary'));
  const continueButton=make('button','I reviewed this · continue →','first-button');continueButton.type='button';continueButton.onclick=()=>{saved.done.sets=true;saved.stage++;persist();render();};practice.append(continueButton);
  practice.append(action('Explore all problem paths','learning-paths.html?'+new URLSearchParams({path:'hashing',language:saved.language})));
 }
 if(stage.lesson && stage.code)practice.append(action('Read the full lesson','learn.html?'+new URLSearchParams({lesson:stage.lesson,language:saved.language,journey:'v2'}),'first-secondary'));
 const url=new URL(location.href);url.searchParams.set('language',saved.language);history.replaceState(null,'',url);persist();
}
$('#language').onchange=event=>{saveDraft();saved.language=event.target.value;persist();render();};
render();
