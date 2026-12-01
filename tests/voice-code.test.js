import test from 'node:test';
import assert from 'node:assert/strict';
import {voiceCode,voiceExpression} from '../src/voice-code.js';
import {planVoiceEdit} from '../src/voice-compose.js';

function compose(language, commands){
  let code='',caret=0;
  for(const command of commands){
    const edit=planVoiceEdit(command,language,code,caret);
    assert.ok(edit && !edit.message,command);
    code=code.slice(0,edit.start)+edit.insert+code.slice(edit.end);
    caret=edit.caret;
  }
  return code;
}
test('spoken edits build and exit nested blocks, then call the function',()=>{
  const commands=['define function double with parameter value','if condition value greater than zero',
    'return expression value times two','finish block','return expression zero','finish block',
    'print expression call double with argument five','next print expression call double with argument zero'];
  const printed=[];
  new Function('console',compose('javascript',commands))({log:value=>printed.push(value)});
  assert.deepEqual(printed,[10,0]);
  assert.equal(compose('python',commands),'def double(value):\n  if value > 0:\n    return value * 2\n  return 0\nprint(double(5))\nprint(double(0))');
  assert.equal(compose('ruby',commands),'def double(value)\n  if value > 0\n    return value * 2\n  end\n  return 0\nend\nputs double(5)\nputs double(0)');
});
test('preview respects selection, literal words, and unknown commands',()=>{
  const edit=planVoiceEdit('print expression text five plus five','python','  old',2,5);
  assert.deepEqual([edit.start,edit.end,edit.insert],[2,5,'print("five plus five")']);
  assert.equal(planVoiceEdit('next problem','javascript','',0),null);
  assert.ok(planVoiceEdit('finish block','python','',0).message);
});
test('voice templates insert loops and Ruby debug output',()=>{
  assert.equal(voiceCode('for each n in nums','ruby').code,'nums.each do |n|\n  \nend');
  assert.equal(voiceCode('for each index i in nums','ruby').code,'nums.each_index do |i|\n  \nend');
  assert.equal(voiceCode('inspect expression n','ruby').code,'p n');
  assert.equal(voiceCode('for each n in nums','python').code,'for n in nums:\n  ');
});
test('declarations and comparisons adapt to every supported language',()=>{
  for(const lang of ['javascript','ruby','python','rust','cpp','csharp','java','crystal','go','elixir']){
    assert.match(voiceCode('variable count equals 3',lang).code,/count = 3/);
    const block=voiceCode('if condition count greater than 2',lang);
    assert.match(block.code,/count > 2/);
    assert.equal(block.code.slice(0,block.caret).endsWith('\n  '),true);
    assert.match(voiceCode('print expression count',lang).code,/count/);
  }
  assert.equal(voiceCode('variable ready equals true','python').code,'ready = True');
  assert.equal(voiceCode('variable count equals 3','rust').code,'let mut count = 3;');
  assert.equal(voiceCode('while condition count less than 3','go').code,'for count < 3 {\n  \n}');
  assert.equal(voiceCode('if condition count greater than 2','elixir').code,'if count > 2 do\n  \nend');
});
test('literal strings and unknown commands are preserved',()=>{
  assert.equal(voiceExpression('"true plus false"','python'),'"true plus false"');
  assert.equal(voiceCode('delete everything','ruby'),null);
  assert.equal(voiceCode('variable x equals 1','unknown'),null);
});
