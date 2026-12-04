import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';

const moduleUrl=async(path,replacements=[])=>{
 let source=await readFile(new URL(path,import.meta.url),'utf8');
 for(const [from,to] of replacements)source=source.replace(from,to);
 const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
 return 'data:text/javascript;base64,'+Buffer.from(outputText).toString('base64');
};
const sharedUrl=await moduleUrl('../src/shared/json-client.ts');
const {createJsonClient,HttpRequestError,ApiResponseError}=await import(sharedUrl);
const {apiTtl,decodeApiEnvelope}=await import(await moduleUrl('../src/core/api.ts',[["'../shared/json-client'",JSON.stringify(sharedUrl)]]));
const url='https://api.alquran.cloud/v1/surah';
const response=(data)=>new Response(JSON.stringify({code:200,data}),{headers:{'content-type':'application/json'}});
function setup(overrides={}){
 let calls=0,time=100;
 const client=createJsonClient({decode:decodeApiEnvelope,ttl:()=>10,timeoutMs:1000,maxEntries:2,now:()=>time,fetcher:async()=>response(++calls),...overrides});
 return {client,advance:ms=>{time+=ms},calls:()=>calls};
}
test('provider policies retain exact TTLs and reject unsuccessful envelopes',()=>{
 assert.equal(apiTtl(url),1800000);
 assert.equal(apiTtl('https://api.aladhan.com/v1/timings/1'),300000);
 assert.equal(apiTtl('https://api.alquran.cloud.example/v1/surah'),0);
 assert.equal(decodeApiEnvelope({code:200,data:null}),null);
 assert.equal(decodeApiEnvelope({code:200}),undefined);
 for(const v of [null,{},'bad',{code:503},{code:'200'}])assert.throws(()=>decodeApiEnvelope(v),ApiResponseError);
});
test('concurrent identical requests share one fetch and cached data expires at its TTL',async()=>{
 const {client,advance,calls}=setup();
 assert.deepEqual(await Promise.all([client.get(url),client.get(url),client.get(url)]),[1,1,1]);
 advance(9);assert.equal(await client.get(url),1);
 advance(1);assert.equal(await client.get(url),2);
 assert.equal(calls(),2);
});
test('cache is bounded FIFO, not access-order LRU',async()=>{
 const {client,calls}=setup();
 await client.get(url+'/a');await client.get(url+'/b');await client.get(url+'/a');await client.get(url+'/c');
 assert.equal(await client.get(url+'/b'),2);
 assert.equal(await client.get(url+'/a'),4);assert.equal(calls(),4);
});
test('noncacheable URLs deduplicate in flight but are not retained',async()=>{
 const {client,calls}=setup({ttl:()=>0});
 assert.deepEqual(await Promise.all([client.get(url),client.get(url)]),[1,1]);
 assert.equal(await client.get(url),2);assert.equal(calls(),2);
});
test('selective eviction preserves unrelated entries and refetches the requested data',async()=>{
 const {client}=setup();
 await client.get(url+'/1');await client.get(url+'/2');
 client.evict(key=>key===url+'/1');
 assert.equal(await client.get(url+'/2'),2);assert.equal(await client.get(url+'/1'),3);
});
test('HTTP, decode and malformed JSON failures are never cached and can be retried',async()=>{
 const replies=[new Response('',{status:503}),new Response('{"code":500}'),new Response('{'),response('ok')];
 const {client}=setup({fetcher:async()=>replies.shift()});
 await assert.rejects(client.get(url),e=>e instanceof HttpRequestError&&e.status===503&&e.message==='HTTP 503');
 await assert.rejects(client.get(url),ApiResponseError);
 await assert.rejects(client.get(url),SyntaxError);
 assert.equal(await client.get(url),'ok');
});
test('network rejection clears the shared pending entry',async()=>{
 let calls=0;
 const {client}=setup({fetcher:async()=>{if(++calls===1)throw Error('network');return response('recovered')}});
 const results=await Promise.allSettled([client.get(url),client.get(url)]);
 assert(results.every(x=>x.status==='rejected'));assert.equal(calls,1);
 assert.equal(await client.get(url),'recovered');assert.equal(calls,2);
});
test('requests receive an abort signal with the configured timeout',async()=>{
 const {client}=setup({timeoutMs:5,fetcher:(_url,{signal})=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('timeout missing')),1000);
  signal.addEventListener('abort',()=>{clearTimeout(timer);reject(signal.reason)},{once:true});
 })});
 await assert.rejects(client.get(url),{name:'TimeoutError'});
});
test('zero capacity disables caching and invalid client policies fail immediately',async()=>{
 const {client}=setup({maxEntries:0});
 assert.equal(await client.get(url),1);assert.equal(await client.get(url),2);
 for(const options of [{maxEntries:-1},{maxEntries:1.5},{timeoutMs:0}])assert.throws(()=>setup(options),RangeError);
});
