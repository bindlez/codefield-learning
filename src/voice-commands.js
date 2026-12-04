// Interpret editing commands locally. Speech recognition is intentionally separate.
export function parseVoiceCommand(transcript) {
  const text = String(transcript).trim().replace(/[.!?]+$/, '');
  const line = /^(?:select|highlight) (?:the )?(current|next|previous) line$/i.exec(text);
  if(line)return {type:'select-line', direction:line[1].toLowerCase()};
  const word = /^(?:select|highlight) (?:the )?(current|next|previous) word$/i.exec(text);
  if(word)return {type:'select-word', direction:word[1].toLowerCase()};
  const back = /^highlight back (\d+|one|two|three|four|five|six|seven|eight|nine|ten)$/i.exec(text);
  const numbers = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
  if (back) return {type:'highlight-back', count:numbers[back[1].toLowerCase()] || Number(back[1])};
  const named = /^highlight\s+([\w$]+)$/i.exec(text);
  if (named) return {type:'highlight-name', name:named[1]};
  const method = /^dot\s+([a-z_$][\w$]*)$/i.exec(text);
  if (method) return {type:'insert-method', name:method[1]};
  const symbols = {'open parenthesis':'(', 'close parenthesis':')', 'open paren':'(', 'close paren':')', 'open bracket':'[', 'close bracket':']', 'open brace':'{', 'close brace':'}', 'comma':',', 'colon':':', 'semicolon':';', 'equals':' = ', 'equals equals':' == ', 'not equals':' != ', 'less than':' < ', 'greater than':' > ', 'less than or equal':' <= ', 'greater than or equal':' >= ', 'plus':' + ', 'minus':' - ', 'asterisk':'*', 'multiply':' * ', 'slash':'/', 'divide':' / ', 'modulo':' % ', 'underscore':'_', 'quote':'"', 'single quote':"'", 'space':' '};
  if (Object.hasOwn(symbols,text.toLowerCase())) return {type:'insert-symbol',text:symbols[text.toLowerCase()]};
  return {type:'unknown'};
}

export function resolveVoiceSelection(code, caret, command) {
  const source = String(code), end = Math.max(0, Math.min(source.length, caret));
  if(command.type==='select-line'){
    const starts=[0];for(let i=0;i<source.length;i++)if(source[i]==='\n')starts.push(i+1);
    const current=starts.findLastIndex(start=>start<=end);
    const index=current+(command.direction==='next'?1:command.direction==='previous'?-1:0);
    if(index<0 || index>=starts.length)return null;
    return {start:starts[index],end:index+1<starts.length?starts[index+1]-1:source.length};
  }
  const tokens = [...source.matchAll(/[A-Za-z_$][\w$]*|\d+/g)];
  if(command.type==='select-word'){
    // "Next" from inside a word means that word, not the one after it; the
    // grammar should never skip the word the caret is already in.
    const token=command.direction==='next'?tokens.find(item=>item.index+item[0].length>end):command.direction==='previous'?tokens.findLast(item=>item.index+item[0].length<=end):tokens.find(item=>item.index<=end && end<=item.index+item[0].length);
    return token?{start:token.index,end:token.index+token[0].length}:null;
  }
  if (command.type === 'highlight-back') {
    const previous = tokens.filter(token => token.index + token[0].length <= end);
    if (!Number.isSafeInteger(command.count) || command.count < 1 || previous.length < command.count) return null;
    return {start:previous[previous.length-command.count].index,end:previous.at(-1).index+previous.at(-1)[0].length};
  }
  if (command.type === 'highlight-name') {
    const matches = tokens.filter(token => token[0].toLowerCase() === command.name.toLowerCase());
    if (matches.length !== 1) return null;
    return {start:matches[0].index,end:matches[0].index+matches[0][0].length};
  }
  return null;
}

export function findVoiceMatches(code, name) {
  return [...String(code).matchAll(/[A-Za-z_$][\w$]*|\d+/g)]
    .filter(token => token[0].toLowerCase() === String(name).toLowerCase())
    .map(token => ({start:token.index,end:token.index + token[0].length}));
}
