function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

// Display a distribution only when its units can be counted unambiguously.
export function distribution(value) {
  if (typeof value === 'string') value = Array.from(value);
  if (!Array.isArray(value) || !value.length || value.length > 4096) return null;
  const counts = new Map();
  for (const item of value) {
    if (item !== null && !['string','number','boolean'].includes(typeof item)) return null;
    const key = JSON.stringify(item);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

export function transformationChart(before, after) {
  const prior = distribution(before);
  let counts = distribution(after);
  let caption = typeof after === 'string' ? 'Characters in the result' : 'Values in the result';
  // Recognize a tally by checking its values against the input, including the total.
  if (!counts && prior && after && typeof after === 'object' && !Array.isArray(after)) {
    const pairs=Object.entries(after);
    if(pairs.length===prior.size && pairs.every(([key,n])=>Number.isInteger(n) && n>0 && prior.get(JSON.stringify(key))===n)){
      counts=new Map(pairs.map(([key,n])=>[JSON.stringify(key),n]));
      caption='Occurrences counted from the input';
    }
  }
  if (!counts) return null;
  const entries = [...new Set([...counts.keys(), ...(prior?.keys() || [])])].map(name=>({
    name, before:prior?.get(name) || 0, after:counts.get(name) || 0
  })).sort((a,b)=>Math.abs(b.after-b.before)-Math.abs(a.after-a.before) || b.after-a.after);
  const compare=!!prior && entries.some(item=>item.before!==item.after);
  const max = Math.max(1,...entries.map(item=>Math.max(compare?item.before:0,item.after)));
  const chart = element('figure', undefined, 'cf-data-chart');
  chart.append(element('figcaption', caption));
  if(compare)chart.append(element('small','Before → after · sorted by largest change'));
  const extra=element('details',undefined,'cf-chart-more');
  extra.append(element('summary','Show '+Math.max(0,entries.length-8)+' more values'));
  function addRow(parent,item){
    const row=element('div', undefined, 'cf-data-row');
    const track=element('span',undefined,'cf-data-track');
    for(const [name,count] of (compare?[['before',item.before],['after',item.after]]:[['after',item.after]])){
      const bar=element('i',undefined,'cf-bar-'+name);
      bar.style.width=(count/max*100)+'%';track.append(bar);
    }
    row.append(element('code',item.name),track,element('span',compare?item.before+' → '+item.after:String(item.after)));
    parent.append(row);
  }
  entries.slice(0,8).forEach(item=>addRow(chart,item));
  if(entries.length>8){
    extra.ontoggle=()=>{if(extra.open && extra.childElementCount===1)entries.slice(8).forEach(item=>addRow(extra,item));};
    chart.append(extra);
  }
  return chart;
}

function valueHistory(steps, index, jump, preference) {
  const series = new Map();
  steps.forEach((step,i) => {
    for (const {name,value} of step.variables || []) {
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(String(value)) || !Number.isFinite(+value)) continue;
      if (!series.has(name)) series.set(name,[]);
      series.get(name).push([i,Number(value)]);
    }
  });
  const choices=[...series].filter(([,points])=>points.length>1);
  if (!choices.length) return null;
  const chart=element('figure',undefined,'cf-data-chart');
  const select=element('select');select.setAttribute('aria-label','Variable history');
  for(const [name] of choices) select.add(new Option(name,name));
  if(choices.some(([name])=>name===preference.name))select.value=preference.name;
  const caption=element('figcaption','Value over time ');caption.append(select);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 320 76');svg.setAttribute('role','img');
  const note=element('small');
  const slider=element('input');slider.type='range';slider.min='1';slider.max=String(steps.length);slider.value=String(index+1);slider.setAttribute('aria-label','Inspect recorded step');
  slider.onchange=()=>jump(Number(slider.value)-1);
  function plot() {
    const points=series.get(select.value), values=points.map(point=>point[1]);
    const low=Math.min(...values),high=Math.max(...values);
    const x=i=>5+310*i/(steps.length-1);
    const y=n=>high===low?38:70-64*(n-low)/(high-low);
    const shape=(tag,attrs)=>{const node=document.createElementNS(svg.namespaceURI,tag);for(const [key,v] of Object.entries(attrs))node.setAttribute(key,v);svg.append(node);return node;};
    svg.replaceChildren();
    for(const height of [6,38,70])shape('line',{x1:5,x2:315,y1:height,y2:height,stroke:'currentColor',opacity:.14});
    let last=-2,path='';
    for(const [i,n] of points){path+=(i===last+1?' L':' M')+x(i)+' '+y(n);last=i;}
    shape('path',{d:path,stroke:'currentColor',fill:'none','stroke-width':2});
    shape('line',{x1:x(index),x2:x(index),y1:0,y2:76,stroke:'currentColor','stroke-dasharray':'2 3',opacity:0.55});
    for(const [i,n] of points){
      const dot=shape('circle',{cx:x(i),cy:y(n),r:i===index?4:2,fill:'currentColor'});
      dot.onclick=()=>jump(i);
    }
    const point=points.find(p=>p[0]===index);
    note.textContent='Step '+(index+1)+' · '+select.value+' = '+(point?point[1]:'unrecorded')+' · Range '+low+' to '+high;
    svg.setAttribute('aria-label',note.textContent);
  }
  select.onchange=()=>{preference.name=select.value;plot();};
  plot();chart.append(caption,svg,slider,note);return chart;
}

export function traceCharts(steps, index, jump, preference={}) {
  const group = element('div', undefined, 'cf-trace-charts');
  const visits = new Map();
  steps.forEach((step,i) => {
    if (!Number.isInteger(+step.line) || +step.line < 1) return;
    const hits = visits.get(step.line) || [];
    hits.push(i); visits.set(step.line,hits);
  });
  if (visits.size) {
    const chart = element('figure',undefined,'cf-data-chart');
    chart.append(element('figcaption','Most visited lines'));
    const entries = [...visits].sort((a,b)=>b[1].length-a[1].length).slice(0,6);
    for (const [line,hits] of entries) {
      const row=element('button',undefined,'cf-data-row');row.type='button';
      const track=element('span',undefined,'cf-data-track'), bar=element('i');
      bar.style.width=(100*hits.length/entries[0][1].length)+'%';track.append(bar);
      row.append(element('span','Line '+line),track,element('span',String(hits.length)));
      row.title='Jump to next recorded visit to line '+line;
      row.onclick=()=>jump(hits.find(i=>i>index) ?? hits[0]);chart.append(row);
    }
    group.append(chart);
  }
  const changed = element('figure',undefined,'cf-data-chart');
  changed.append(element('figcaption',index ? 'Changes since previous step' : 'Initial values'));
  const prev = new Map((steps[index-1]?.variables || []).map(v=>[v.name,v.value]));
  const current = new Map((steps[index]?.variables || []).map(v=>[v.name,v.value]));
  for (const name of new Set([...prev.keys(),...current.keys()])) {
    if (current.has(name) && prev.has(name) && current.get(name)===prev.get(name)) continue;
    const row=element('div',undefined,'cf-value-change');
    row.append(element('b',name),element('code',prev.has(name)?String(prev.get(name)):'∅'),element('span','→'),element('code',current.has(name)?String(current.get(name)):'∅'));
    changed.append(row);
  }
  if (changed.childElementCount===1) changed.append(element('small','No recorded value changes'));
  changed.classList.add('cf-step-changes');
  group.prepend(changed);
  const history=valueHistory(steps,index,jump,preference);
  if(history)changed.after(history);
  return group;
}
