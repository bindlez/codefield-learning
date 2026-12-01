// A probe returns the original int and evaluates its initializer once.
export function observeCIntegers(source){
  const withoutIncludes=source.replace(/^\s*#\s*include\s*<[^>]+>\s*$/gm,'');
  if(source.includes('cf_watch_int') || /\/\*|\\\r?\n|^\s*#/m.test(withoutIncludes))return source;
  let depth=0,changed=false;
  const lines=source.split('\n').map((line,index)=>{
    const lexical=line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$/g,'');
    const inside=depth>0;
    depth+=(lexical.match(/{/g)||[]).length-(lexical.match(/}/g)||[]).length;
    if(!inside)return line;
    return line.replace(/^(\s*(?:const\s+)?int\s+)([a-zA-Z_]\w*)(\s*=\s*)([^;{}"'#]+);(\s*)$/,
      (_,head,name,equals,expr,tail)=>{
        changed=true;
        return head+name+equals+'cf_watch_int('+(index+1)+',"'+name+'",('+expr+'));'+tail;
      });
  });
  if(!changed)return source;
  return '#include <stdio.h>\nstatic int cf_watch_int(int line,const char *name,int value){static unsigned count;if(count<120){++count;printf("[step] L%d %s = %d\\n",line,name,value);}return value;}\n'+lines.join('\n');
}
export function splitCObservations(output){
  const observations=[],printed=[];
  for(const line of output.split(/\r?\n/)){
    const match=/^\[step\] L(\d+) (\w+) = (-?\d+)$/.exec(line);
    if(match)observations.push({line:Number(match[1]),name:match[2],value:match[3]});
    else printed.push(line);
  }
  return {output:printed.join('\n'),observations,observationsLimited:observations.length===120};
}
