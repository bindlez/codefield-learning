export function mountResultLinks(panel, live, history) {
  const nav=document.createElement('nav');
  nav.className='result-links';
  nav.setAttribute('aria-label','Current playground results');
  function link(label,target){
    const button=document.createElement('button'),name=document.createElement('small'),value=document.createElement('code');
    button.type='button';name.textContent=label;button.append(name,value);nav.append(button);
    button.onclick=()=>{target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});};
    return value;
  }
  const liveValue=link('Live result',live),lastValue=link('Latest output',history);
  function refresh(){
    const entry=history.lastElementChild;
    const latest=entry?.querySelector('.history-error,.history-result');
    const lastLine=entry?.dataset.resultSummary || latest?.textContent.trimEnd().split('\n').at(-1);
    liveValue.textContent=live.textContent.trim() || 'Waiting for a result';
    lastValue.textContent=lastLine || 'No output yet';
    lastValue.parentNode.dataset.error=String(!!latest?.classList.contains('history-error'));
  }
  panel.before(nav);
  const observer=new MutationObserver(refresh);
  observer.observe(live,{subtree:true,childList:true,characterData:true});
  observer.observe(history,{childList:true});
  refresh();
}
