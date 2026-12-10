import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createECDH,randomBytes} from 'node:crypto';
import {loadConfig,createReminderService,createHttpServer} from '../server/reminders/service.mjs';

const origin='https://app.example.invalid',provider='https://push.example.invalid';
const start=Date.parse('2026-12-09T12:00:00Z');
function config(directory){
 const ec=createECDH('prime256v1');ec.generateKeys();
 return {RIHLA_PUSH_DATA_DIR:directory,RIHLA_PUSH_APP_ORIGIN:origin,RIHLA_PUSH_PROVIDER_ORIGINS:provider,RIHLA_VAPID_SUBJECT:'mailto:test@example.invalid',RIHLA_VAPID_PUBLIC_KEY:ec.getPublicKey().toString('base64url'),RIHLA_VAPID_PRIVATE_KEY:ec.getPrivateKey().toString('base64url')};
}
test('configuration fails closed for missing or mismatched credentials',()=>{
 const env=config('/tmp/example');
 assert.equal(loadConfig(env).port,8787);
 assert.throws(()=>loadConfig({...env,RIHLA_PUSH_APP_ORIGIN:'http://example.invalid'}));
 assert.throws(()=>loadConfig({...env,RIHLA_PUSH_PROVIDER_ORIGINS:''}));
 assert.throws(()=>loadConfig({...env,RIHLA_VAPID_PUBLIC_KEY:'invalid'}));
});
test('HTTP service enrolls, schedules and sends once, then deletes expired provider subscriptions',async()=>{
 const previous=process.umask(0o077);
 const directory=mkdtempSync(join(tmpdir(),'rihla-service-'));
 let service;
 try{
  let now=start,expired=false;
  const sends=[];
  service=createReminderService({config:loadConfig(config(directory)),webPush:{sendNotification:async(sub,payload,opts)=>{sends.push({sub,payload:JSON.parse(payload),ttl:opts.TTL});if(expired)throw Object.assign(Error('gone'),{statusCode:410})}},clock:()=>now,intervalMs:60000});
  const address=await service.start(0);
  assert.equal(address.address,'127.0.0.1');
  const base='http://127.0.0.1:'+address.port;
  const request=(path,method='GET',body,token)=>fetch(base+path,{method,headers:{origin,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const ec=createECDH('prime256v1');ec.generateKeys();
  const subscription={endpoint:provider+'/device',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
  const created=await request('/v1/reminders/devices','POST',{enrollmentToken:service.registry.provision(),consent:true,subscription});
  assert.equal(created.status,201);
  const device=await created.json(),path='/v1/reminders/devices/'+device.id;
  const event={id:'2026-12-09:prayer2:dhikr',date:'2026-12-09',kind:'dhikr',at:start+60000,expires:start+3600000,categories:['prayer2']};
  const later={...event,id:'2026-12-09:prayer3:dhikr',categories:['prayer3','evening'],at:start+120000};
  assert.equal((await request(path,'PUT',{events:[event,later]},device.token)).status,200);
  await service.tick();assert.equal(sends.length,0);
  now=event.at;await service.tick();await service.tick();
  assert.equal(sends.length,1);assert.equal(sends[0].payload.id,event.id);
  expired=true;now=later.at;await service.tick();
  assert.equal(sends.length,2);assert.equal(service.registry.loadSubscription(device.id),null);
  assert.equal((await request(path,'PUT',{events:[]},device.token)).status,401);
 }finally{await service?.stop();rmSync(directory,{recursive:true,force:true});process.umask(previous)}
});
test('loopback request budget and body limit reject excess requests',async()=>{
 const server=createHttpServer(async()=>new Response('ok'),{requestLimit:2});
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(url,{method:'POST',body:'x'.repeat(66000)})).status,413);
  assert.equal((await fetch(url)).status,200);
  assert.equal((await fetch(url)).status,429);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
