const lessons={
  'go-lab-0':{title:'Explore shared slice storage',steps:[
    ['Create a slice','a := []int{1, 2, 3}','a → [1, 2, 3]'],
    ['Take a view','b := a[1:]','a → [1, 2, 3]\nb →     [2, 3]'],
    ['Update the view','b[0] = 9','a → [1, 9, 3]\nb →     [9, 3]'],
    ['Copy to isolate','c := append([]int(nil), b...)','a → [1, 9, 3]\nb →     [9, 3]\nc →     [9, 3]  (separate storage)']]},
  'go-lab-1':{title:'Follow the receiver',steps:[
    ['Create stock','var s Stock','s.Count = 0'],
    ['Call Add','s.Add(3)','Go passes &s to the pointer receiver'],
    ['Update shared state','s.Count += 3','s.Count = 3']]},
  'go-lab-2':{title:'Follow a reader',steps:[
    ['Supply input','strings.NewReader("red\\nblue")','Reader → red ↵ blue'],
    ['Scan','scanner.Scan()','Scanner → red'],
    ['Scan again','scanner.Scan()','Scanner → blue'],
    ['Finish','scanner.Err()','Check the error after scanning ends']]},
  'go-lab-3':{title:'Trace a parse result',steps:[
    ['Valid zero','strconv.Atoi("0")','value = 0   error = nil'],
    ['Invalid input','strconv.Atoi("x")','value = 0   error ≠ nil'],
    ['Branch on error','if err != nil','Handle the error before using the value']]},
  'go-lab-4':{title:'Trace a channel pipeline',steps:[
    ['Start','make(chan int)','producer → channel → receiver'],
    ['Send','out <- 4','producer waits until receiver is ready'],
    ['Receive','v := <-out','receiver gets 4'],
    ['Close','close(out)','range exits after all sent values are received']]}
};
export function goVisual(id){
  const data=lessons[id];if(!data)return null;
  const section=document.createElement('section');section.className='go-visual lesson-section';
  const title=document.createElement('h3');title.textContent=data.title;
  const row=document.createElement('div');row.className='go-visual-tabs';
  const state=document.createElement('pre');state.setAttribute('aria-live','polite');
  const code=document.createElement('code');
  const controls=[];
  function show(index){const step=data.steps[index];code.textContent=step[1];state.textContent=step[2];controls.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));}
  data.steps.forEach(([label],i)=>{const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>show(i);controls.push(button);row.append(button);});
  section.append(title,row,code,state);show(0);return section;
}
