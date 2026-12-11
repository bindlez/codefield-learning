const cache=new Map();
let worker, ready, nextId=0, idleTimer;
const waiting=new Map();
// A Python runtime is only needed while the learner is inspecting methods.
// Release it after a quiet minute so a closed panel does not keep the whole VM
// alive for the rest of the session.
function scheduleIdleClose(){
  clearTimeout(idleTimer);
  if(!worker)return;
  idleTimer=setTimeout(()=>{
    if(waiting.size){scheduleIdleClose();return;}
    worker.terminate();worker=null;ready=null;cache.clear();
  },60000);
}
function runtime(){
  if(ready)return ready;
  ready=new Promise((resolve,reject)=>{
    let timer;
    function fail(message){clearTimeout(timer);worker?.terminate();worker=null;ready=null;for(const item of waiting.values()){clearTimeout(item.timer);item.reject(Error(message));}waiting.clear();reject(Error(message));}
    try{worker=new Worker(new URL('./python-worker.js',import.meta.url),{type:'module'});}catch(error){worker=null;ready=null;reject(error);return;}
    timer=setTimeout(()=>fail('Python reference timed out'),60000);
    worker.onerror=()=>fail('Python reference could not start');
    worker.onmessage=({data})=>{
      if(data.type==='ready'){clearTimeout(timer);resolve(worker);return;}
      if(data.type==='failure'){fail(data.error || 'Python reference failed');return;}
      const item=waiting.get(data.id);if(item){waiting.delete(data.id);clearTimeout(item.timer);item.resolve(data.docs || {});}
    };
  });
  return ready;
}
export async function pythonDocs(type){
  // A lookup must not lose its worker to the idle timer while it starts.
  clearTimeout(idleTimer);
  if(cache.has(type)){scheduleIdleClose();return cache.get(type);}
  try{
    const active=await runtime(),id=++nextId;
    const docs=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{waiting.delete(id);reject(Error('Python method lookup timed out'));},5000);waiting.set(id,{resolve,reject,timer});active.postMessage({type:'complete',id,staticType:type});});
    cache.set(type,docs);return docs;
  }finally{scheduleIdleClose();}
}
