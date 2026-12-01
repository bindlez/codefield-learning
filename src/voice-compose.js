import {voiceCode} from './voice-code.js';

// Return one editor transaction. Previewing this plan never edits the draft.
export function planVoiceEdit(transcript, language, source, start, end=start) {
  const text=transcript.trim();
  const lineStart=source.slice(0,start).lastIndexOf('\n')+1;
  const followingBreak=source.indexOf('\n',start);
  const lineEnd=followingBreak<0 ? source.length : followingBreak;
  const indent=source.slice(lineStart,lineEnd).match(/^[ \t]*/)[0];
  if(/^finish block[.!]?$/i.test(text)){
    if(!indent)return {message:'Move inside an indented block first.'};
    const parent=source.slice(0,lineStart).split('\n').reverse().find(line=>line.trim() && line.match(/^[ \t]*/)[0].length<indent.length);
    if(!parent)return {message:'No enclosing block found.'};
    const outer=parent.match(/^[ \t]*/)[0];
    let position=lineEnd;
    for(const line of source.slice(lineEnd).split('\n').slice(1)){
      if(line.trim() && !line.startsWith(outer))break;
      if(line.trim() && line.match(/^[ \t]*/)[0].length<=outer.length){
        if(language!=='python' && ['end','end)','}','};'].includes(line.trim()))position+=1+line.length;
        break;
      }
      position+=1+line.length;
    }
    const insert='\n'+outer;
    return {start:position,end:position,insert,caret:position+insert.length};
  }
  const next=/^next (.+)$/i.exec(text);
  const newline=/^new line[.!]?$/i.test(text);
  const template=newline ? {code:''} : voiceCode(next ? next[1] : text,language);
  if(!template)return null;
  let prefix='';
  if(next){start=end=lineEnd;prefix='\n'+indent;}
  if(newline)prefix='\n'+indent;
  const nest=code=>code.replace(/\n/g,'\n'+indent);
  const insert=prefix+nest(template.code);
  const offset=prefix.length+nest(template.code.slice(0,template.caret ?? template.code.length)).length;
  return {start,end,insert,caret:start+offset};
}
