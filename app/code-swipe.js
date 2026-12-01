import {planVoiceEdit} from '../src/voice-compose.js';

const commands = [
  ['variable','Set variable','variable count equals zero'],
  ['print','Print','print expression count'],
  ['if','If','if condition count greater than zero'],
  ['loop','Loop','for each item in items'],
  ['function','Function','define function solve with parameter values'],
  ['call','Call','call method on value'],
  ['comment','Comment','comment explain your code'],
  ['newline','New line','new line'],
  ['finish','Finish block','finish block']
];
const symbols=['(',')','[',']','{','}','.',',',':',';','=','+','-','*','/','<','>','_','"',"'",'!','?','|','&'];
export function mountCodeSwipe(container, editor, language, input) {
  const root=document.createElement('section');
  root.className='code-swipe';
  root.hidden=true;
  root.innerHTML='<p>Slide across commands or tap one. Review the command before inserting.</p><div class="swipe-commands" aria-label="Swipe commands"></div><form><input aria-label="Code command" autocapitalize="off" autocomplete="off"><button>Insert</button></form><div class="swipe-symbols" aria-label="Code symbols"></div><small role="status"></small>';
  container.append(root);
  const keys=root.querySelector('.swipe-commands'),field=root.querySelector('input'),status=root.querySelector('small');
  let start=0,end=0;
  function remember(){start=input.selectionStart;end=input.selectionEnd;}
  function choose(button){
    for(const b of keys.children)b.classList.toggle('selected',b===button);
    field.value=button.dataset.template;
    status.textContent='Edit the example, then tap Insert.';
  }
  for(const [id,label,template] of commands){
    const button=document.createElement('button');
    button.type='button';button.textContent=label;button.dataset.command=id;button.dataset.template=template;
    button.addEventListener('click',()=>choose(button));
    keys.append(button);
  }
  let pointer=null,dragged=false;
  keys.addEventListener('pointerdown',event=>{
    const key=event.target.closest('button');
    if(!key)return;
    remember();pointer=event.pointerId;dragged=false;keys.setPointerCapture(pointer);choose(key);
  });
  keys.addEventListener('pointermove',event=>{
    if(event.pointerId!==pointer)return;
    const key=document.elementFromPoint(event.clientX,event.clientY)?.closest('.swipe-commands button');
    if(key && key.parentElement===keys){dragged=true;choose(key);}
  });
  function release(event){
    if(event.pointerId!==pointer)return;
    pointer=null;
    if(dragged)event.preventDefault();
  }
  keys.addEventListener('pointerup',release);
  keys.addEventListener('pointercancel',release);
  input.addEventListener('select',remember);
  input.addEventListener('keyup',remember);
  input.addEventListener('click',remember);
  root.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    const edit=planVoiceEdit(field.value,language,editor.getValue(),start,end);
    if(!edit || edit.message){status.textContent=edit?.message || 'Edit the command using the example shown.';return;}
    editor.selectRange(edit.start,edit.end);editor.insert(edit.insert);editor.selectRange(edit.caret,edit.caret);
    start=end=edit.caret;status.textContent='Inserted. Undo is available above.';
  };
  for(const symbol of symbols){
    const button=document.createElement('button');button.type='button';button.textContent=symbol;
    button.addEventListener('pointerdown',()=>remember());
    button.onclick=()=>{editor.selectRange(start,end);editor.insert(symbol);start=end=editor.getCaret();};
    root.querySelector('.swipe-symbols').append(button);
  }
  return {toggle(){remember();root.hidden=!root.hidden;return !root.hidden;},destroy(){input.removeEventListener('select',remember);input.removeEventListener('keyup',remember);input.removeEventListener('click',remember);root.remove();}};
}
