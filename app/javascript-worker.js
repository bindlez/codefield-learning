// JavaScript sessions use a persistent worker. Use var or globalThis for persistent bindings.
function errorDetails(error) {
  const className = String(error?.name || 'Error');
  const message = String(error?.message || error || 'JavaScript stopped.');
  const detail = String(error?.stack || '');
  const frames = [];
  const seen = new Set();
  for (const row of detail.split('\n')) {
    const pairs = [...row.matchAll(/:(\d+):(\d+)/g)];
    if (!pairs.length) continue;
    const match = pairs[pairs.length - 1];
    const readLine = Number(match[1]);
    const column = Number(match[2]);
    if (!Number.isInteger(readLine) || readLine < 1) continue;
    let label = row.slice(0, match.index).replace(/^\s*at\s+/i, '').replace(/\($/, '').trim();
    // An indirect eval stack contains both the worker frame and a synthetic
    // `<anonymous>` frame. The synthetic frame's line is relative to the
    // learner's source, so keep it even though the worker path is on the row.
    const anonymous = /<anonymous>/.test(label);
    if (/javascript-worker\.js|^node:/i.test(label) && !anonymous) continue;
    if (anonymous) label = '<anonymous>';
    const key = readLine + ':' + column + ':' + label;
    if (seen.has(key)) continue;
    seen.add(key);
    frames.push({line: readLine, column, label: label || 'eval'});
    if (frames.length >= 16) break;
  }
  const own = frames[0] || null;
  return {runtime: 'javascript', className, message, detail, ...(own?.line ? {line: own.line} : {}), ...(own?.column ? {column: own.column} : {}), frames};
}
self.onmessage = async event => {
  if (event.data.type === 'judge') {
    try {
      (0, eval)(event.data.source);
    } catch (error) {
      self.postMessage({ type: 'judge', id: event.data.id, report: { ok: false, loadError: `${error.name}: ${error.message}` }, results: [] });
    }
    return;
  }
  if (event.data.type === 'complete') {
    // Parenthesized JavaScript calls need semantic analysis; do not guess.
    if (event.data.chain?.length && !event.data.staticType) { self.postMessage({type:'completion',id:event.data.id,methods:[]}); return; }
    let value;
    const receiver = event.data.receiver;
    if (event.data.staticType === 'String') value = '';
    else if (event.data.staticType === 'Array') value = [];
    else if (/^["']/.test(receiver)) value = '';
    else if (receiver.startsWith('[')) value = [];
    else {
      const descriptor = Object.getOwnPropertyDescriptor(self, receiver);
      if (descriptor && 'value' in descriptor) value = descriptor.value;
    }
    const methods = new Set();
    try { for (let current = value == null ? null : Object(value); current; current = Object.getPrototypeOf(current)) for (const key of Object.getOwnPropertyNames(current)) methods.add(key); } catch {}
    const receiverType = value == null ? null : Array.isArray(value) ? 'Array' : typeof value === 'string' ? 'String' : typeof value;
    self.postMessage({type:'completion',id:event.data.id,methods:[...methods].sort(),receiverType});
    return;
  }
  const lines=[];
  const outputLimit=200000;
  let outputBytes=0,outputLimited=false;
  const write=message=>{
    if(outputBytes>=outputLimit){outputLimited=true;return}
    const room=outputLimit-outputBytes;const line=message.length>room?message.slice(0,room):message;
    lines.push(line);outputBytes+=line.length;if(message.length>room)outputLimited=true;
  };
  const format = v => {if(typeof v==='string') return v.slice(0,50000);if(v===undefined)return 'undefined';try{return JSON.stringify(v,null,2) ?? String(v)}catch{return String(v).slice(0,50000)}};
  const outputText=()=>{const joined=lines.join('\n');if(joined.length>outputLimit){outputLimited=true;return joined.slice(0,outputLimit)}return joined};
  const code=/^\s*p[ \t]+\S/m.test(event.data.code) ? (await import('../src/debug-print.js')).debugSource('javascript',event.data.code) : event.data.code;
  const old=console.log; console.log=(...args)=>{write(args.map(format).join(' '))};
  try { const value=(0,eval)(code); self.postMessage({type:'result',result:{ok:true,value:format(value).slice(0,200000),type:value===null?'null':typeof value,output:outputText(),outputLimited,methods:value == null?[]:Object.getOwnPropertyNames(Object.getPrototypeOf(value)).sort().slice(0,400)}}); }
  catch(error){self.postMessage({type:'result',result:{ok:false,error:`${error.name}: ${error.message}`,errorInfo:errorDetails(error),output:outputText(),outputLimited}})} finally {console.log=old}
};
self.postMessage({type:'ready'});
