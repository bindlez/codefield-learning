import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedCompletion} from '../app/shared-completion.js';
import {typeForParam} from '../app/js-methods.js';
import {rustMethods} from '../app/rust-methods.js';
import {cppMethods} from '../app/cpp-methods.js';
import {pythonMethods} from '../app/python-methods.js';

const complete = (language,type,prefix='') => sharedCompletion(language,'value.'+prefix,6+prefix.length,{receiver:'value',chain:[],prefix},{value:type});

test('problem parameters offer language-native operations after one letter',()=>{
  for(const [language,type,insert] of [
    ['ruby','string','split'],['python','string','len(value)'],['go','string','strings.ToUpper(value)'],
    ['cpp','integer[]','push_back()'],['rust','integer[]','push()'],['java','string','substring()'],
    ['csharp','integer[]','Length'],['javascript','integer[]','map()'],['crystal','string','chars'],
    ['elixir','string','String.graphemes(value)']
  ]){
    const prefix=insert.includes('.')?insert.split('.')[1][0]:insert[0];
    assert.ok(complete(language,typeForParam(type,language),prefix).some(item=>item.insert===insert),language+' '+insert);
  }
});
test('every bundled Python, Rust and C++ member survives prefix filtering',()=>{
  for(const [language,catalog] of Object.entries({python:pythonMethods,rust:rustMethods,cpp:cppMethods})){
    for(const [type,names] of Object.entries(catalog)){
      for(const name of names) assert.ok(complete(language,type,name).some(item=>item.label===name),language+' '+type+'.'+name);
    }
  }
});
