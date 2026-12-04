import {test} from 'node:test';
import assert from 'node:assert/strict';
import {askModel,listModels,aiEndpoint,rankGeminiModels} from '../app/ai-client.js';
import {readProblemSource,parseProblems} from '../app/problem-set.js';

test('model requests compose cancellation with a deadline and report cancellation clearly',async t=>{
  const controller = new AbortController();
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.notEqual(init.signal, controller.signal);
    assert.equal(init.signal.aborted, false);
    controller.abort();
    assert.equal(init.signal.aborted, true);
    throw new DOMException('Aborted', 'AbortError');
  });
  await assert.rejects(listModels({provider:'openai',base:'http://localhost:47831/v1',signal:controller.signal}),/timed out or was cancelled/);
});

test('second-PC Strata discovers the served ID and authenticates both requests',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    calls.push({url,init});
    return Response.json(calls.length===1?{data:[{id:'iq2_xs'}]}:{choices:[{message:{content:'ready'}}]});
  });
  const result=await askModel({provider:'remote',base:'http://192.168.1.20:47832/v1',key:'test-only',messages:[{role:'user',content:'hello'}]});
  assert.equal(result,'ready');
  assert.match(calls[0].url,/\/v1\/models$/);
  assert.equal(JSON.parse(calls[1].init.body).model,'iq2_xs');
  assert.ok(calls.every(c=>c.init.headers.Authorization==='Bearer test-only'));
  assert.throws(()=>aiEndpoint('http://example.org/v1','remote'));
});
test('Gemini discovers a chat model and sends its key only to Google',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    calls.push({url,init});
    return Response.json(calls.length===1?{models:[{name:'models/gemini-flash',supportedGenerationMethods:['generateContent']}]}:{candidates:[{content:{parts:[{text:'answer'}]}}]});
  });
  assert.equal(await askModel({provider:'gemini',base:'https://example.org',key:'test-only',messages:[{role:'system',content:'Teach'},{role:'user',content:'Hello'}]}),'answer');
  assert.ok(calls.every(c=>new URL(c.url).hostname==='generativelanguage.googleapis.com' && c.init.headers['x-goog-api-key']==='test-only'));
  assert.equal(JSON.parse(calls[1].init.body).contents[0].parts[0].text,'Hello');
});
test('denied credentials produce a sign-in error',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:401}));
  await assert.rejects(listModels({provider:'openai',base:'http://localhost:47831/v1'}),/API key/);
});

test('Gemini discovery prefers verified stable text models over moving aliases and special-purpose models',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({models:['gemini-flash-latest','gemini-3.5-flash-lite','gemini-3-flash-preview','gemini-3.5-transcribe','gemini-2.5-computer-use-preview-10-2025'].map(name=>({name:'models/'+name,supportedGenerationMethods:['generateContent']}))}));
  assert.deepEqual(await listModels({provider:'gemini',key:'test-only'}),['gemini-3.5-flash-lite','gemini-flash-latest','gemini-3-flash-preview']);
  assert.equal(rankGeminiModels(['gemini-3.1-flash-lite','gemini-3.5-flash-lite','gemini-3.5-flash-lite'])[0],'gemini-3.5-flash-lite');
});

test('Gemini honors bounded output and the reasoning toggle on the verified model',async t=>{
  const payloads=[];
  t.mock.method(globalThis,'fetch',async(url,init)=>{payloads.push(JSON.parse(init.body));return Response.json({candidates:[{content:{parts:[{thought:true,text:'internal'},{text:'answer'}]}}]});});
  const options={provider:'gemini',model:'gemini-3.5-flash-lite',key:'test-only',messages:[{role:'user',content:'hello'}]};
  assert.equal(await askModel({...options,maxOutputTokens:256}),'answer');
  assert.equal(payloads[0].generationConfig.maxOutputTokens,256);
  assert.equal(payloads[0].generationConfig.thinkingConfig.thinkingLevel,'minimal');
  await askModel({...options,think:true});
  assert.equal(payloads[1].generationConfig.thinkingConfig.thinkingLevel,'high');
});

test('Gemini quota errors are actionable and never echo the key',async t=>{
  const key='dummy-test-credential';
  t.mock.method(globalThis,'fetch',async()=>Response.json({error:{message:'Quota exceeded for '+key}},{status:429}));
  await assert.rejects(listModels({provider:'gemini',key}),error=>/HTTP 429.*quota/i.test(error.message)&&!error.message.includes(key)&&error.message.includes('[redacted]'));
});

test('Gemini network failures describe the remote API connection',async t=>{
  t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('Failed to fetch')});
  await assert.rejects(listModels({provider:'gemini',key:'test-only'}),error=>/Could not reach Gemini/.test(error.message)&&!error.message.includes('local bridge'));
});

test('Gemini unavailable models and empty token-limited replies explain recovery',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({error:{message:'Model retired'}},{status:404}));
  await assert.rejects(listModels({provider:'gemini',key:'test-only'}),/Choose another available model/);
  t.mock.method(globalThis,'fetch',async()=>Response.json({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[]}}]}));
  await assert.rejects(askModel({provider:'gemini',model:'gemini-3.5-flash-lite',key:'test-only',messages:[]}),/output limit/);
});
test('reads a Codewars kata and validates a complete practice set before saving',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url,'https://www.codewars.com/api/v1/code-challenges/example');
    return Response.json({name:'Example',description:'Compute a sum.'});
  });
  assert.equal(await readProblemSource('https://www.codewars.com/kata/example/train/ruby'),'Example\nCompute a sum.');
  const item={title:'Sum',description:'Sum these values.',hint:'Iterate',starter:'a = [2,3]',expected:'5'};
  const raw=JSON.stringify({problems:[item]});
  assert.deepEqual(parseProblems(raw,1,'ruby'),[{...item,language:'ruby'}]);
  assert.throws(()=>parseProblems(raw,3,'ruby'));
  assert.throws(()=>parseProblems('{"problems":[{}]}',1,'ruby'));
});
