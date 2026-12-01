const key='codefield.practice.achievements.v1';
export function createCelebration(anchor) {
  const panel=document.createElement('section');
  panel.className='practice-celebration';panel.hidden=true;panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');
  const title=document.createElement('strong'),detail=document.createElement('span'),score=document.createElement('small');
  panel.append(title,detail,score);anchor.before(panel);
  let last='';
  function read(){try{const data=JSON.parse(localStorage.getItem(key)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{};}catch{return {};}}
  return {
    clear(){panel.hidden=true;last='';},
    progress(results, total){
      if(!total)return;
      last='';
      panel.dataset.state='progress';
      const passed=results.filter(item=>item.passed===true).length;
      title.textContent=passed+' / '+total+' examples passed';
      detail.textContent=results.length<total?'Some examples could not be checked.':'Keep going · open Live examples to inspect each result.';
      score.textContent='Published examples · updates after you pause';
      panel.classList.remove('celebrate');
      panel.hidden=false;
    },
    show(problem,language,variant,code){
      const signature=problem+'|'+language+'|'+variant+'|'+code;
      if(signature===last)return;
      last=signature;
      panel.dataset.state='passed';
      const saved=read(),id=problem+'|'+language+'|'+variant,first=!saved[id];
      saved[id]=saved[id] || {problem,language,variant,at:new Date().toISOString()};
      try{localStorage.setItem(key,JSON.stringify(saved));}catch{}
      const points=Object.keys(saved).length*100;
      const rank=points>=1000?'Expert':points>=500?'Explorer':points>=200?'Builder':'Starter';
      title.textContent='✓ All examples passed!';
      detail.textContent=first?'Great work · +100 points':'Great work · this solution passes the published examples.';
      score.textContent=points+' points · '+rank+' · local score';
      panel.hidden=false;panel.classList.remove('celebrate');void panel.offsetWidth;panel.classList.add('celebrate');
    }
  };
}
export function likelyLanguage(source){
  if(/\bforeach\s*\(\s*(?:var|int|string|bool)\s+\w+\s+in\s+|\b(?:System\.)?Console\.|\busing\s+System\s*;|\bnew\s+int\s*\[\s*[A-Za-z_]\w*\.Length\s*\]/.test(source))return 'csharp';
  if(/\bpackage\s+main\b|\bfunc\s+\w+\s*\(/.test(source))return 'go';
  if(/\bdef\s+\w+\s*\([^)]*\)\s*:/.test(source))return 'python';
  return null;
}
