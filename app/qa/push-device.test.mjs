import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createECDH,randomBytes} from 'node:crypto';
import {openReminderQueue} from '../server/reminders/dispatch.mjs';
import {openDeviceRegistry} from '../server/reminders/device-registry.mjs';
import {createDeviceApi} from '../server/reminders/device-api.mjs';

const start=Date.parse('2026-12-09T12:00:00Z');
const origin='https://app.example.invalid';
const provider='https://push.example.invalid';
const event={id:'2026-12-09:prayer2:dhikr',date:'2026-12-09',kind:'dhikr',at:start+60000,expires:start+3600000,categories:['prayer2']};
function fixture(){
 let now=start;
 const queue=openReminderQueue(':memory:');
 const registry=openDeviceRegistry(':memory:',{queue,allowedOrigins:[provider],clock:()=>now});
 const ec=createECDH('prime256v1');ec.generateKeys();
 const subscription={endpoint:provider+'/device',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
 return {queue,registry,subscription,advance:ms=>{now+=ms},close:()=>{registry.close();queue.close()}};
}
test('one-use enrollment requires consent and validates subscription',()=>{
 const f=fixture();
 try{
  const token=f.registry.provision();
  assert.throws(()=>f.registry.enroll(token,f.subscription,false),{status:400});
  assert.throws(()=>f.registry.enroll(token,{...f.subscription,endpoint:'https://other.example.invalid/x'},true),{status:400});
  assert.throws(()=>f.registry.enroll(token,{...f.subscription,keys:{...f.subscription.keys,p256dh:'invalid'}},true),{status:400});
  const d=f.registry.enroll(token,f.subscription,true);
  assert.deepEqual(f.registry.loadSubscription(d.id),f.subscription);
  assert.throws(()=>f.registry.enroll(token,f.subscription,true),{status:401});
  assert.throws(()=>f.registry.replace(d.id,token,[event]),{status:401});
  f.registry.replace(d.id,d.token,[event]);
  assert.equal(f.queue.claim(event.at).length,1);
  f.registry.revoke(d.id,d.token);
  assert.equal(f.registry.loadSubscription(d.id),null);
  assert.equal(f.queue.isClaimed(d.id,event.id,event.at),false);
 }finally{f.close()}
});
test('expired enrollment and devices cannot be used',()=>{
 const f=fixture();
 try{
  const token=f.registry.provision();
  f.advance(900001);
  assert.throws(()=>f.registry.enroll(token,f.subscription,true),{status:401});
  const d=f.registry.enroll(f.registry.provision(),f.subscription,true);
  f.advance(7*86400000+1);
  assert.equal(f.registry.loadSubscription(d.id),null);
  assert.throws(()=>f.registry.replace(d.id,d.token,[]),{status:401});
  f.registry.prune();
 }finally{f.close()}
});
test('API rejects foreign origins, unauthenticated changes and oversized bodies',async()=>{
 const f=fixture();
 try{
  const handler=createDeviceApi({registry:f.registry,appOrigin:origin,publicKey:'test-key'});
  const request=(path,method,body,token,from=origin)=>handler(new Request('https://api.example.invalid'+path,{method,headers:{origin:from,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})}));
  assert.equal((await request('/v1/reminders/config','GET',undefined,undefined,'https://other.example.invalid')).status,403);
  assert.equal((await request('/v1/reminders/config','GET')).status,200);
  assert.equal((await request('/v1/reminders/devices','POST',{text:'x'.repeat(66000)})).status,413);
  const created=await request('/v1/reminders/devices','POST',{enrollmentToken:f.registry.provision(),subscription:f.subscription,consent:true});
  assert.equal(created.status,201);
  const d=await created.json(),path='/v1/reminders/devices/'+d.id;
  assert.equal((await request(path,'PUT',{events:[event]})).status,401);
  assert.equal((await request(path,'PUT',{events:[event]},d.token)).status,200);
  assert.equal((await request(path,'DELETE',undefined,d.token)).status,204);
  assert.equal((await request(path,'PUT',{events:[event]},d.token)).status,401);
  assert.deepEqual(f.queue.claim(event.at),[]);
 }finally{f.close()}
});
