import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkPublicQuranBackend} from '../scripts/public-quran-gate.mjs';
const base='https://example.invalid',origin='https://abdulrahmengazel.github.io';
const response=(page,overrides={},headers={})=>new Response(JSON.stringify({source:'quran-foundation',mushaf:19,page,words:[{key:'1:1',position:1,line:1,text:'sample',kind:'word',codes:[0xe000]}],...overrides}),{headers:{'content-type':'application/json','access-control-allow-origin':origin,...headers}});
const pageFor=url=>Number(url.split('/').at(-1));
test('checks both required pages before returning origin',async()=>{
 const checked=[];
 assert.equal(await checkPublicQuranBackend(base,{fetcher:async(url,options)=>{checked.push(pageFor(url));assert.equal(options.redirect,'error');assert.equal(options.headers.Origin,origin);return response(pageFor(url))}}),base);
 assert.deepEqual(checked,[1,604]);
});
test('rejects missing or unsafe configuration without fetching',async()=>{
 for(const value of ['', 'http://example.invalid','https://user:pass@example.invalid','https://example.invalid/path','https://example.invalid/?key=secret']){
  await assert.rejects(checkPublicQuranBackend(value,{fetcher:async()=>{assert.fail('unexpected fetch')}}),/configuration|origin/);
 }
});
test('fails closed on outage, wrong CORS, content type, page, or words',async()=>{
 for(const invalid of [
  ()=>new Response('',{status:503}),
  ()=>response(604,{}, {'access-control-allow-origin':'https://wrong.invalid'}),
  ()=>response(604,{}, {'content-type':'text/html'}),
  ()=>response(603),
  ()=>response(604,{source:'wrong'}),
  ()=>response(604,{words:[{key:'invalid'}]})
 ]){
  let attempts=0;
  await assert.rejects(checkPublicQuranBackend(base,{fetcher:async(url)=>{if(pageFor(url)===1)return response(1);attempts++;return invalid()}}),/page 604/);
  assert.equal(attempts,2);
 }
});
test('recovers from one transient network failure',async()=>{
 let calls=0;
 assert.equal(await checkPublicQuranBackend(base,{fetcher:async(url)=>{if(++calls===1)throw Error('network');return response(pageFor(url))}}),base);
 assert.equal(calls,3);
});
