import {expressionPreview} from '../src/method-preview.js';

function node(tag, cls, text) {
  const el=document.createElement(tag);
  el.className=cls;
  if(text!==undefined) el.textContent=text;
  return el;
}
const format=value=>JSON.stringify(value) ?? String(value);

// Evaluate only bounded previews from the shared editor, never the user's source.
function stages(source,caret,language,observed,bindings){
  const steps=[];
  const left=source.slice(0,caret).trimEnd();
  const line=left.split('\n').at(-1).trimStart();
  const chain=line.match(/^([A-Za-z_$][\w$]*)((?:\.\w+[!?]?(?:\(\))?)*\.?)$/);
  const binding=chain && bindings.get(chain[1]);
  if(binding?.known){
    let expr=chain[1];
    steps.push([expr,binding.value,expr]);
    for(const part of chain[2].split('.').filter(Boolean).slice(0,10)){
      expr+='.'+part;
      const result=expressionPreview(source,left.length-line.length+expr.length,language,observed);
      if(!result?.available)break;
      steps.push(['.'+part,result.after,expr]);
    }
  } else {
    const result=expressionPreview(source,caret,language,observed);
    if(result?.available)steps.push([result.expression,result.after,result.expression]);
  }
  if(steps.length<2){
    const other=[];
    for(const [name,b] of bindings)if(b.known && name!==steps[0]?.[2])other.push([name,b.value,name]);
    steps.unshift(...other.slice(-12));
  }
  return steps;
}

function chart(label,value){
  const box=node('section','flow-sample');
  box.append(node('strong','flow-caption','Preview · '+label));
  const items=typeof value==='string' ? [...value.slice(0,200)] : value;
  const list=Array.isArray(items);
  if(!items || typeof items!=='object'){
    box.append(node('code','flow-number',format(value)));return box;
  }
  const values=list ? items.slice(0,200) : Object.values(items);
  const counts=new Map();
  if(list)for(const item of values){
    const key=format(item);counts.set(key,(counts.get(key)||0)+1);
  }
  const rows=list?[...counts]:Object.entries(items);
  const scale=Math.max(1,...rows.slice(0,80).map(([,n])=>typeof n==='number'?Math.abs(n):0));
  box.append(node('small','flow-note',list?'Frequency · '+values.length+' items'+(items.length>200||typeof value==='string'&&value.length>200?' (sample)':''):'Entries · '+rows.length));
  for(const [key,n] of rows.slice(0,80)){
    const row=node('div','flow-bar');
    row.append(node('code','',key),node('i',''),node('code','',format(n)));
    row.children[1].style.width=(typeof n==='number'?100*Math.abs(n)/scale:0)+'%';
    box.append(row);
  }
  if(rows.length>80)box.append(node('small','flow-note','First 80 entries'));
  return box;
}

export function mountValueFlow(rail,stage,inspect){
  const flow=node('section','value-flow');
  flow.setAttribute('aria-label','Value flow');
  rail.append(flow);
  let prev='',frame;
  return (editor,language,bindings)=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const source=editor.getValue(),caret=editor.getCaret();
      const steps=source.length>100000?[]:stages(source,caret,language,editor.getObservedValues?.(),bindings);
      const key=JSON.stringify([language,steps]);
      if(key===prev)return;
      prev=key;
      stage.querySelector('.flow-sample')?.remove();
      flow.hidden=!steps.length;
      flow.replaceChildren();
      if(!steps.length)return;
      const head=node('div','flow-head','Value flow');
      head.append(node('small','','Preview'));
      flow.append(head);
      for(const [label,value,expr] of steps){
        const row=node('button','flow-step');row.type='button';
        row.title='Explore '+expr;
        row.append(node('strong','',label),node('code','',format(value)));
        row.onclick=()=>inspect(expr);
        flow.append(row);
      }
      const [,value,expr]=steps.at(-1);
      stage.append(chart(expr,value));
      flow.scrollTop=flow.scrollHeight;
    });
  };
}
