export function progressCharts(difficulties, attempts) {
  const panel=document.createElement('section');
  panel.className='progress-charts';
  const title=document.createElement('h3');title.textContent='Your practice';panel.append(title);
  const solved=new Map(Object.entries(attempts || {}).filter(([slug,item])=>item?.passed && !slug.endsWith(':harder')));
  const counts={Easy:0,Medium:0,Hard:0};
  for(const slug of solved.keys()){const difficulty=difficulties?.[slug];if(Object.hasOwn(counts,difficulty))counts[difficulty]++;}
  const grid=document.createElement('div');grid.className='progress-chart-grid';
  const difficulty=document.createElement('figure');difficulty.className='progress-figure';
  const caption=document.createElement('figcaption');caption.textContent='Problems with examples passed';difficulty.append(caption);
  const max=Math.max(1,...Object.values(counts));
  for(const [label,count] of Object.entries(counts)){
    const row=document.createElement('div');row.className='progress-chart-row';
    const name=document.createElement('span');name.textContent=label;
    const track=document.createElement('span');track.className='progress-track';
    const bar=document.createElement('i');bar.style.width=(100*count/max)+'%';track.append(bar);
    const value=document.createElement('strong');value.textContent=count;
    row.append(name,track,value);difficulty.append(row);
  }
  grid.append(difficulty);
  const activity=document.createElement('figure');activity.className='progress-figure';
  const heading=document.createElement('figcaption');heading.textContent='Example passes · last 7 days';activity.append(heading);
  const days=[];
  for(let offset=6;offset>=0;offset--){
    const day=new Date();day.setHours(0,0,0,0);day.setDate(day.getDate()-offset);
    const end=new Date(day);end.setDate(end.getDate()+1);
    const count=[...solved.values()].filter(item=>{const date=new Date(item.at);return !Number.isNaN(date.getTime()) && date>=day && date<end;}).length;
    days.push({day,count});
  }
  const maximum=Math.max(1,...days.map(day=>day.count)),bars=document.createElement('div');bars.className='activity-bars';
  for(const {day,count} of days){
    const column=document.createElement('div');column.className='activity-day';
    const value=document.createElement('strong');value.textContent=count;
    const track=document.createElement('span');track.className='activity-track';
    const bar=document.createElement('i');bar.style.height=(count?Math.max(6,100*count/maximum):0)+'%';track.append(bar);
    const label=document.createElement('small');label.textContent=day.toLocaleDateString(undefined,{weekday:'short'});
    column.setAttribute('aria-label',day.toLocaleDateString()+': '+count+' problems');column.append(value,track,label);bars.append(column);
  }
  activity.append(bars);
  const note=document.createElement('small');note.textContent='Latest recorded pass per problem · saved on this device';activity.append(note);grid.append(activity);
  panel.append(grid);return panel;
}
