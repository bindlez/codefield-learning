// Native textarea undo is inconsistent after programmatic whole-file edits.
// Keep bounded checkpoints for editor commands while ordinary typing continues
// to use the browser's native editing history.
export function createEditJournal(limit=20) {
  let past=[],future=[];
  return {
    record(before,after) { if(before===after)return;past.push({before,after});future=[];while(past.length>limit || past.reduce((n,x)=>n+x.before.length+x.after.length,0)>2000000)past.shift(); },
    undo(current) { const item=past.at(-1);if(!item || item.after!==current)return null;past.pop();future.push(item);return item.before; },
    redo(current) { const item=future.at(-1);if(!item || item.before!==current)return null;future.pop();past.push(item);return item.after; },
    clearRedo() {future=[];},
    reset() {past=[];future=[];}
  };
}
