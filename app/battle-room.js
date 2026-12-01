export function battleRoom(context){
  const root=document.querySelector('#battle'),q=s=>root.querySelector(s);
  const params=new URLSearchParams(location.search),id=params.get('room');
  let auth=id && JSON.parse(sessionStorage.getItem('room.'+id)||'null'),room,lastEditor,score,busy=false;
  const status=q('[role=status]');
  async function request(action,extra={}){
    const res=await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,...extra,action})});
    const data=await res.json();if(!res.ok)throw Error(data.error||'Room unavailable');return data;
  }
  async function enter(action){
    try{
      const ctx=context(),data=await request(action,{name:q('[aria-label="Player name"]').value,mode:q('[aria-label="Match mode"]').value,minutes:Number(q('[aria-label="Minutes"]').value),room:q('[aria-label="Room code"]').value.trim(),problem:ctx.problem,source:ctx.source,language:ctx.language});
      sessionStorage.setItem('room.'+data.room,JSON.stringify({room:data.room,key:data.key}));
      location.search=new URLSearchParams({room:data.room,p:data.problem,language:data.language,mode:'problem'});
    }catch(e){status.textContent=e.message;}
  }
  q('[data-create]').onclick=()=>enter('create');q('[data-join]').onclick=()=>enter('join');
  q('[data-leave]').onclick=()=>{location.search='';};
  if(location.hash==='#battle')root.open=true;
  if(id){root.open=true;q('[aria-label="Room code"]').value=id;}
  async function sync(action){
    if(!auth||busy)return;busy=true;
    try{
      const ctx=context(),ed=ctx.editor;
      let next;
      const same=ed && lastEditor===ed && ctx.problem===room?.problem && ctx.language===room?.language;
      if(same && room.end>Date.now() && room.board.writer===room.index && (!room.board.solved || room.mode==='coop')){
        const text=ed.getValue();
        if(text!==room.board.text){
          next=await request('edit',{revision:room.board.revision,text});
          room=next;
        }
        if(score && score.code===room.board.text){
          next=await request('score',{...score,revision:room.board.revision});score=null;room=next;
        }
      }
      next=await request(action||'state');const old=room;room=next;
      q('[data-controls]').hidden=true;q('[data-match]').hidden=false;
      const remaining=Math.max(0,Math.ceil((room.end-Date.now())/1000));
      q('[data-clock]').textContent='Room '+room.room+' · '+(!room.end?'Lobby · '+room.minutes+' minutes':remaining?Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')+' left':'Time up');
      const ranked=room.scores.map((s,i)=>({...s,names:room.players.filter(p=>p.team===i).map(p=>p.name).join(' + ')})).sort((a,b)=>(b.best-a.best)||((a.solved||Infinity)-(b.solved||Infinity)));
      q('[data-standing]').textContent=ranked.map((s,i)=>(i+1)+'. '+s.names+' · '+(s.solved?'✓ Solved':s.total?s.best+'/'+s.total+' examples':'Awaiting results')).join('   |   ');
      q('[data-start]').hidden=room.index!==0||!!room.end;
      const writable=remaining>0 && room.board.writer===room.index && (!room.board.solved || room.mode==='coop');
      q('[data-pen]').hidden=!writable||!['teams','coop'].includes(room.mode);
      if(ed && ctx.problem===room.problem && ctx.language===room.language){
        if(lastEditor!==ed || old?.board.writer!==room.index || !old || old.board.writer!==room.board.writer){if(ed.getValue()!==room.board.text)ed.setValue(room.board.text);}
        lastEditor=ed;const input=document.querySelector('#practice-editor .code-input');if(input)input.readOnly=!writable;
        status.textContent=room.board.solved && room.mode!=='coop'?'All published examples passed.':!room.end?'Share the room code with players on this server.':remaining?(writable?'Your keyboard · run examples to score':'Watching '+room.players[room.board.writer].name+' type'):'Match finished';
      }else status.textContent='Open the room problem and language to play.';
    }catch(e){status.textContent=e.message;}finally{busy=false;}
  }
  q('[data-start]').onclick=()=>sync('start');q('[data-pen]').onclick=()=>sync('pen');
  if(auth){sync();setInterval(()=>sync(),900);}
  return {report(results,code){if(room && context().problem===room.problem && context().language===room.language && results.length)score={code,total:results.length,pass:results.filter(r=>r.passed===true).length};}};
}
