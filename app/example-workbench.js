import {createEditor} from './workspace-editor.js';
import {runProgram} from './languages.js';
import {renderRunOutput} from './run-output.js';

export function exampleWorkbench(parent, language, topic) {
  const host = document.createElement('div');
  const run = document.createElement('button');
  const output = document.createElement('pre');
  const remote = ['go','rust','c'].includes(language);
  run.type = 'button';
  run.textContent = remote ? 'Run example online' : 'Run example';
  output.className = 'example-output';
  output.setAttribute('aria-label','Example output');
  output.setAttribute('role','status');
  output.textContent = 'Output';
  const outputArea=document.createElement('section');
  outputArea.className='example-output-area';
  const title=document.createElement('strong');title.textContent='Output';
  outputArea.append(title,output);
  parent.append(host,run,outputArea);
  const key = 'codefield.explorer.draft.' + language + '.' + topic.id;
  let source = topic.code[language];
  try {source = localStorage.getItem(key) ?? source} catch {}
  let controller;
  const editor = createEditor(host,{
    language,surface:'example',value:source,label:topic.name+' example',autoIndent:true,
    onChange(value){
      try {localStorage.setItem(key,value)} catch {}
      controller?.abort();
    }
  });
  run.onclick=async()=>{
    if(remote && !confirm('Send this example to the online '+language+' runner?'))return;
    controller=new AbortController();
    run.disabled=true;
    editor.clearErrorLine?.();
    output.textContent='Running…';
    try{
      const result=await runProgram(language,editor.getValue(),{signal:controller.signal});
      renderRunOutput(output,result,{language,onBaseline:baseline=>{
        if(baseline?.line)editor.showErrorLine?.(baseline.line);
      }});
      if(result.ok)editor.clearErrorLine?.();
    }catch(error){output.textContent=error.message}
    finally{run.disabled=false}
  };
  return {getValue:editor.getValue,destroy(){controller?.abort();editor.destroy()}};
}
