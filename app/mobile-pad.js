import {mountCodeSwipe} from './code-swipe.js';
import {planVoiceEdit} from '../src/voice-compose.js';

export function mobilePad(layout, editor, language) {
  const bar=document.createElement('section');
  bar.className='mobile-pad-controls';
  bar.setAttribute('aria-label','Touch editor controls');
  bar.innerHTML='<div class="mobile-pad-row"><button type="button" data-method>Methods ↓</button><button type="button" data-swipe aria-expanded="false">CodeSwipe</button><button type="button" data-command>Voice commands</button><button type="button" data-indent>Indent</button><button type="button" data-undo>Undo</button><button type="button" data-result hidden>Results ↓</button></div><form hidden><label>Editor command<input placeholder="Try: print expression age" autocomplete="off" autocapitalize="off"></label><button type="button" data-mic>Speak</button><button>Apply</button><small role="status"></small></form>';
  layout.before(bar);
  const form=bar.querySelector('form'),field=form.querySelector('input'),status=form.querySelector('small');
  const toggle=bar.querySelector('[data-command]'),mic=form.querySelector('[data-mic]');
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition, disposed=false;
  function cancelSpeech(){
    const current=recognition;
    recognition=null;
    current?.abort();
    mic.textContent='Speak';
  }
  const area=layout.querySelector('.code-input');
  bar.querySelector('[data-method]').onclick=()=>{
    // The desktop rail owns methods on the Playground, but it can be hidden by
    // the compact layout. Use it only when it is actually on screen; otherwise
    // reveal the editor-side explorer rather than leaving this button dead.
    const visible=element=>Boolean(element && !element.hidden && element.getClientRects().length && getComputedStyle(element).display!=='none');
    const rail=layout.closest('.workspace')?.querySelector('.method-rail') || document.querySelector('.workspace .method-rail');
    const peek=layout.querySelector('.method-peek');
    const explorer=visible(rail)?rail:peek;
    if(!explorer)return;
    area.blur();
    if(explorer===peek){peek.hidden=false;peek.style.setProperty('display','block','important');}
    explorer.scrollIntoView({block:'center'});
    (explorer.querySelector('select, .methods-toggle, button, [tabindex]') || explorer).focus?.({preventScroll:true});
  };
  const swipe=mountCodeSwipe(bar,editor,language,area);
  const swipeToggle=bar.querySelector('[data-swipe]');
  swipeToggle.onclick=()=>swipeToggle.setAttribute('aria-expanded',String(swipe.toggle()));
  const resize=()=>{
    const height=window.visualViewport?.height || window.innerHeight;
    layout.style.setProperty('--pad-viewport',Math.round(height)+'px');
  };
  resize();
  window.visualViewport?.addEventListener('resize',resize);
  bar.querySelector('[data-indent]').onclick=()=>editor.insert('  ');
  bar.querySelector('[data-undo]').onclick=()=>editor.undo();
  const result=layout.closest('.first-card, .checkpoint, .practice-display, .workspace')?.querySelector('.practice-program-output, #live-preview-output, .learning-output, .checkpoint-result, #stage-result') || document.querySelector('.practice-program-output, #live-preview-output');
  if(result){
    const jump=bar.querySelector('[data-result]');
    jump.hidden=false;
    jump.onclick=()=>{area.blur();result.scrollIntoView({block:'center'});};
  }
  toggle.setAttribute('aria-expanded','false');
  toggle.onclick=()=>{
    form.hidden=!form.hidden;
    toggle.setAttribute('aria-expanded',String(!form.hidden));
    if(form.hidden)cancelSpeech();
    else field.focus();
  };
  form.onsubmit=event=>{
    event.preventDefault();
    const edit=planVoiceEdit(field.value.trim(),language,editor.getValue(),area.selectionStart,area.selectionEnd);
    if(!edit || edit.message){status.textContent=edit?.message || 'Try “new line”, “print expression age” or “finish block”.';return;}
    editor.selectRange(edit.start,edit.end);
    editor.insert(edit.insert);
    editor.selectRange(edit.caret,edit.caret);
    field.value='';
    status.textContent='Applied';
  };
  mic.hidden=!Recognition;
  mic.onclick=async()=>{
    if(recognition){cancelSpeech();return;}
    const session=new Recognition();
    recognition=session;
    session.lang='en-US';
    session.interimResults=true;
    session.onresult=e=>{
      if(recognition!==session)return;
      field.value=Array.from(e.results,r=>r[0].transcript).join(' ').trim();
      status.textContent='Review the command, then tap Apply.';
    };
    session.onerror=e=>{if(recognition===session)status.textContent='Microphone: '+e.error+'. You can type a command.';};
    session.onend=()=>{if(recognition===session){recognition=null;mic.textContent='Speak';}};
    try{
      if(Recognition.available && 'processLocally' in session){
        try{session.processLocally=await Recognition.available({langs:['en-US'],processLocally:true})==='available';}catch{}
      }
      if(disposed || form.hidden || recognition!==session)return;
      session.start();mic.textContent='Stop';status.textContent='Listening…';
    }catch{recognition=null;mic.textContent='Speak';status.textContent='Microphone unavailable. Type a command here.';}
  };
  return ()=>{
    disposed=true;cancelSpeech();
    window.visualViewport?.removeEventListener('resize',resize);
    swipe.destroy();bar.remove();
  };
}
