import {randomBytes,randomUUID} from 'node:crypto';
const rooms=new Map();
const capacities={duel:2,ffa:6,teams:4,coop:6};
function requireThat(condition,message){if(!condition)throw Object.assign(Error(message),{status:400});}
export function roomAction(data){
  const {action}=data, now=Date.now();
  for(const [id,item] of rooms)if(item.expires<now)rooms.delete(id);
  let room=rooms.get(String(data.room).toUpperCase()),key=data.key;
  if(action==='create'){
    requireThat(rooms.size<500 && Object.hasOwn(capacities,data.mode),'Room unavailable');
    requireThat(/^[a-z0-9-]{1,150}$/.test(data.problem) && /^[a-z]{1,16}$/.test(data.language),'Open a problem first');
    requireThat(typeof data.source==='string' && data.source.length<=65536,'Starter too long');
    requireThat([5,15,30,60].includes(data.minutes),'Invalid duration');
    room={id:randomBytes(5).toString('hex').toUpperCase(),mode:data.mode,problem:data.problem,language:data.language,minutes:data.minutes,source:data.source,players:[],boards:[],end:0,expires:now+7200000};
  }
  requireThat(room,'Room expired or unknown');
  if(action==='create'||action==='join'){
    requireThat(!room.end && room.players.length<capacities[room.mode],'Room full or already started');
    const name=String(data.name||'').trim().slice(0,32);requireThat(name,'Enter a name');
    key=randomUUID();const index=room.players.length, team=room.mode==='teams'?index%2:room.mode==='coop'?0:index;
    room.players.push({key,name,team});room.boards[team]??={text:room.source,revision:0,writer:index,best:0,total:0,solved:0};
    rooms.set(room.id,room);
  }
  const index=room.players.findIndex(p=>p.key===key);requireThat(index>=0,'Rejoin this room');
  const me=room.players[index],board=room.boards[me.team];
  if(action==='start'){
    requireThat(index===0 && !room.end && room.players.length>=(room.mode==='teams'?4:2),'Waiting for players or host');
    room.end=now+room.minutes*60000;
  }
  if(['edit','pen','score'].includes(action)){
    requireThat(room.end>now && (!board.solved || room.mode==='coop'),'Board closed');
    if(action==='pen'){requireThat(['teams','coop'].includes(room.mode) && board.writer===index,'Only the current writer can pass');const teammates=room.players.map((p,i)=>({p,i})).filter(({p})=>p.team===me.team);requireThat(teammates.length>1,'No teammate');board.writer=teammates[(teammates.findIndex(item=>item.i===index)+1)%teammates.length].i;}
    else{
      requireThat(board.writer===index && data.revision===board.revision,'Board changed. Refresh before editing.');
      if(action==='edit'){requireThat(typeof data.text==='string' && data.text.length<=65536,'Board too large');board.text=data.text;board.revision++;}
      else{requireThat(Number.isInteger(data.pass)&&Number.isInteger(data.total)&&data.total>0&&data.total<=100&&data.pass>=0&&data.pass<=data.total,'Invalid example count');board.best=Math.max(board.best,data.pass);board.total=data.total;if(data.pass===data.total)board.solved=now;}
    }
  }
  return {room:room.id,key,index,mode:room.mode,problem:room.problem,language:room.language,end:room.end,minutes:room.minutes,players:room.players.map(({name,team})=>({name,team})),board, scores:room.boards.map(({best,total,solved})=>({best,total,solved}))};
}
