import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedCompletion} from '../app/shared-completion.js';
import {completionContext} from '../src/completion.js';

test('type-based prefix suggestions wrap the receiver for each language',()=>{
  for(const [language,source,expected] of [
    ['python','word = "hello"\nword.le','len(word)'],
    ['go','word := "hello"\nword.le','len(word)'],
    ['elixir','word = "hello"\nword.len','String.length(word)']
  ]) {
    const context=completionContext(source,source.length);
    const item=sharedCompletion(language,source,source.length,context).find(row=>row.insert===expected);
    assert.ok(item?.replaceReceiver,language);
    const start=source.length-context.prefix.length-context.receiver.length-1;
    assert.equal(source.slice(0,start)+item.insert,source.slice(0,source.lastIndexOf('\n')+1)+expected);
  }
});
