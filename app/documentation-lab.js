import {languages,languageOptions,runProgram} from './languages.js';
import {content} from './content.js';
import {createEditor} from './workspace-editor.js';
import {applyCompilerBaseline, clearCompilerBaseline, revealCompilerNode} from './compiler-baseline-view.js';
import {displayErrorText} from '../src/official-error.js';

const references={
  javascript:[['Language guide','https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide'],['Reference','https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference']],
  ruby:[['Documentation','https://docs.ruby-lang.org/en/'],['Core classes','https://docs.ruby-lang.org/en/master/']],
  python:[['Tutorial','https://docs.python.org/3/tutorial/'],['Library reference','https://docs.python.org/3/library/']],
  go:[['Tour of Go','https://go.dev/tour/'],['Package reference','https://pkg.go.dev/std']],
  rust:[['The Rust Book','https://doc.rust-lang.org/book/'],['Standard library','https://doc.rust-lang.org/std/']],
  cpp:[['Get started','https://isocpp.org/get-started'],['C++ reference','https://en.cppreference.com/w/cpp/']],
  csharp:[['C# tour','https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/'],['C# reference','https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/']],
  java:[['Learn Java','https://dev.java/learn/'],['Java API','https://docs.oracle.com/en/java/javase/']],
  crystal:[['Language guide','https://crystal-lang.org/reference/'],['API reference','https://crystal-lang.org/api/']],
  elixir:[['Getting started','https://hexdocs.pm/elixir/introduction.html'],['Standard library','https://hexdocs.pm/elixir/']]
};
const $=selector=>document.querySelector(selector);
const storageKey='codefield.documentation-lab.v1';
let saved={};
try { saved=JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch {}
saved.drafts ||= {};saved.notes ||= {};saved.expected ||= {};saved.resources ||= {};
function save(){try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{$('#status').textContent='Could not save in this browser.';}}
const query=new URLSearchParams(location.search);
const language=$('#language');
languageOptions(language,Object.hasOwn(languages,query.get('language'))?query.get('language'):'go');
let editor,lastRun=null,revision=0;
function links(host,items,removable=false){
  host.replaceChildren();
  for(const [index,item] of items.entries()){
    const row=document.createElement('div');
    const link=document.createElement('a');link.textContent=item[0];link.href=item[1];link.target='_blank';link.rel='noopener noreferrer';row.append(link);
    if(removable){const button=document.createElement('button');button.type='button';button.textContent='×';button.setAttribute('aria-label','Remove '+item[0]);button.onclick=()=>{saved.resources[language.value].splice(index,1);save();renderResources();};row.append(button);}
    host.append(row);
  }
}
function renderResources(){links($('#resources'),saved.resources[language.value] || [],true);}
function mount(){
  revision++;editor?.destroy();
  const current=language.value;
  links($('#official'),references[current]);
  renderResources();
  $('#notes').value=saved.notes[current] || '';
  $('#expected').value=saved.expected[current] || '';
  clearCompilerBaseline($('#output'));
  $('#output').textContent='Run your code to see the result.';
  $('#check-result').textContent='';$('#status').textContent='';lastRun=null;
  editor=createEditor('#editor',{language:current,surface:'documentation',value:saved.drafts[current] ?? content[current].starter,label:languages[current]+' documentation editor',modelOpen:true,onChange:value=>{saved.drafts[current]=value;save();lastRun=null;$('#check-result').textContent='';}});
  const url=new URL(location.href);url.searchParams.set('language',current);history.replaceState(null,'',url);
}
language.onchange=mount;
$('#notes').oninput=event=>{saved.notes[language.value]=event.target.value;save();};
$('#expected').oninput=event=>{saved.expected[language.value]=event.target.value;save();$('#check-result').textContent='';};
$('#resource-form').onsubmit=event=>{
  event.preventDefault();
  try{
    const url=new URL($('#resource-url').value);
    if(!['https:','http:'].includes(url.protocol))throw Error();
    (saved.resources[language.value] ||= []).push([$('#resource-name').value.trim(),url.href]);save();renderResources();event.target.reset();
  }catch{$('#status').textContent='Enter a valid HTTP or HTTPS link.';}
};
$('#run').onclick=async()=>{
  const button=$('#run'),current=language.value,code=editor.getValue(),request=++revision;
  button.disabled=true;$('#status').textContent='Running…';$('#check-result').textContent='';lastRun=null;
  const result=await runProgram(current,code);
  button.disabled=false;
  if(request!==revision || current!==language.value || code!==editor.getValue())return;
  const output=$('#output');
  clearCompilerBaseline(output);
  editor.clearErrorLine?.();
  if (result.ok) output.textContent=result.output || result.value || '(no output)';
  else {
    const baseline=applyCompilerBaseline(output, result, current);
    if (!baseline) output.textContent=[displayErrorText(result) || result.error, result.output].filter(Boolean).join('\n');
    if (baseline?.line) editor.showErrorLine?.(baseline.line);
    if (baseline) revealCompilerNode(output);
  }
  $('#status').textContent=result.ok?'Finished':'Run failed';
  if(result.ok)lastRun=String(result.output || '');
};
$('#check').onclick=()=>{$('#check-result').textContent=lastRun===null?'Run the current code first.':lastRun.trim()===$('#expected').value.trim()?'Output matches.':'Output differs. Compare it with your expected output.';};
mount();
