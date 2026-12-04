import {debugSource} from '../src/debug-print.js';
import {loadPyodide} from 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs';
let output=[],errors=[],outputBytes=0,errorBytes=0,outputLimited=false,errorLimited=false;
const outputLimit=200000;
const writeOut=line=>{
 const text=String(line);
 if(outputBytes>=outputLimit){outputLimited=true;return}
 const room=outputLimit-outputBytes,chunk=text.length>room?text.slice(0,room):text;
 output.push(chunk);outputBytes+=chunk.length;if(text.length>room)outputLimited=true;
};
const writeErr=line=>{
 const text=String(line);
 if(errorBytes>=outputLimit){errorLimited=true;return}
 const room=outputLimit-errorBytes,chunk=text.length>room?text.slice(0,room):text;
 errors.push(chunk);errorBytes+=chunk.length;if(text.length>room)errorLimited=true;
};
try {
 const python=await loadPyodide({stdout:line=>writeOut(line),stderr:line=>writeErr(line)});
 self.onmessage=async ({data})=>{
  if(data.type==='block-library'){
   const json=python.runPython(`import builtins, json
json.dumps({name: {m: ("method" if callable(getattr(t, m)) else "property") for m in dir(t) if not m.startswith("_")} for name, t in vars(builtins).items() if isinstance(t, type)})`);
   self.postMessage({type:'block-library',groups:JSON.parse(json)});return;
  }
  if(data.type==='complete'){
   const allowed={String:'str',Array:'list',Hash:'dict',Set:'set',Integer:'int',Float:'float'};
   const type=allowed[data.staticType];
   if(!type){self.postMessage({type:'completion',id:data.id,methods:[],docs:{}});return}
   const raw=python.runPython(`import json\n__cf_class = ${type}\njson.dumps({name: (getattr(__cf_class, name).__doc__ or '') for name in dir(__cf_class) if not name.startswith('_')})`);
   const docs=JSON.parse(raw);
   self.postMessage({type:'completion',id:data.id,methods:Object.keys(docs),docs});return;
  }
  output=[];errors=[];outputBytes=0;errorBytes=0;outputLimited=false;errorLimited=false;
  try {const value=await python.runPythonAsync(debugSource('python',data.code));self.postMessage({type:'result',result:{ok:true,output:output.join('\n'),outputLimited,stderr:errors.join('\n'),errorLimited,value:value==null?'':String(value).slice(0,200000),methods:[]}});if(value?.destroy)value.destroy()}
  catch(error){self.postMessage({type:'result',result:{ok:false,output:output.join('\n'),outputLimited,stderr:errors.join('\n'),errorLimited,error:String(error.message||error)}})}
 };
 self.postMessage({type:'ready'});
} catch(error){self.postMessage({type:'failure',error:String(error)})}
