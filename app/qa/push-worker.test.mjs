import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../push-worker.js',import.meta.url),'utf8');
const scope='https://app.example.invalid/rihla/';
const event={id:'2026-12-09:prayer3:dhikr',kind:'dhikr',date:'2026-12-09',at:1796814000000,expires:1796817600000,categories:['prayer3','evening']};
const message={title:'أذكار المساء',body:'تذكّر أذكارك',query:'?section=adhkar&category=evening&date=2026-12-09'};
const payload={version:1,id:event.id,kind:event.kind,date:event.date,expires:event.expires,categories:event.categories};
function fixture(){
 const entries=new Map(),sent=[],listeners={};let now=event.at;
 const gateUrl=new URL('__rihla_push_gate__',scope).href;
 const cache={match:async key=>entries.get(key)?.clone(),put:async(key,response)=>entries.set(key,response.clone())};
 const caches={open:async()=>cache,match:async key=>cache.match(key)};
 const self={registration:{scope,showNotification:async(title,options)=>sent.push({title,options})},addEventListener:(type,fn)=>{listeners[type]=fn}};
 runInNewContext(source,{self,caches,URL,Response,Date:{now:()=>now}});
 const push=async p=>{let pending;listeners.push({data:{json:()=>p},waitUntil:value=>{pending=value}});await pending};
 return {sent,push,cache,authorize:()=>cache.put(gateUrl,new Response(JSON.stringify({entries:[{event,message}]}))),revoke:()=>entries.clear(),clock:v=>{now=v}};
}
test('worker uses locally authorized message and suppresses duplicate push',async()=>{
 const f=fixture();await f.authorize();
 await f.push({...payload,title:'untrusted title',query:'https://elsewhere.invalid'});
 await f.push(payload);
 assert.equal(f.sent.length,1);
 assert.equal(f.sent[0].title,message.title);
 assert.equal(f.sent[0].options.data.query,message.query);
});
test('worker rejects absent or revoked authorization and changed payload',async()=>{
 const f=fixture();
 await f.push(payload);
 await f.authorize();
 await f.push({...payload,categories:['prayer3']});
 await f.push({...payload,version:2});
 await f.push({...payload,expires:event.expires+1});
 f.revoke();await f.push(payload);
 assert.equal(f.sent.length,0);
});
test('worker rejects early, excessively late and expired reminders',async()=>{
 const f=fixture();await f.authorize();
 for(const now of [event.at-1,event.at+120001,event.expires]){
  f.clock(now);await f.push(payload);
 }
 assert.equal(f.sent.length,0);
});

test('enrollment proof is stored only for an unexpired local challenge and never displayed',async()=>{
 const f=fixture(),id='a'.repeat(43),proof='b'.repeat(43),marker=new URL('__rihla_push_enrollment__/'+id,scope).href;
 const payload={version:1,kind:'enrollment',id,proof,title:'untrusted',body:proof};
 await f.push(payload);assert.equal(f.sent.length,0);
 await f.cache.put(marker,new Response(JSON.stringify({expires:event.at+90000})));
 await f.push({...payload,proof:'invalid'});assert.equal(f.sent.length,0);
 await f.push(payload);await f.push(payload);
 assert.equal(f.sent.length,1);assert.equal((await (await f.cache.match(marker)).json()).proof,proof);
 assert.ok(!JSON.stringify(f.sent).includes(proof));
 f.revoke();await f.push(payload);assert.equal(f.sent.length,1);
 await f.cache.put(marker,new Response(JSON.stringify({expires:event.at})));
 await f.push(payload);assert.equal(f.sent.length,1);
});
