export function checkpointProgress(host) {
  const panel=document.createElement('section');panel.className='checkpoint-progress';
  const title=document.createElement('strong'),bar=document.createElement('progress'),labels=document.createElement('div');
  bar.max=4;bar.setAttribute('aria-label','Problem workflow progress');labels.className='checkpoint-progress-labels';
  const names=['Opened','Edited','Examples checked','Examples passed'];
  const items=names.map(name=>{const item=document.createElement('span');item.textContent=name;labels.append(item);return item;});
  panel.append(title,bar,labels);host.before(panel);
  function update({edited=false,checked=false,passed=false,detail='Problem opened'}={}){
    const evidence=[true,edited,checked,passed];
    const level=evidence.filter(Boolean).length;
    title.textContent=level+' / 4 · '+detail;bar.value=level;
    items.forEach((item,index)=>{item.dataset.done=String(evidence[index]);});
  }
  update();
  return {update};
}
