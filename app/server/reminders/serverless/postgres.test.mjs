import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createECDH,randomBytes} from 'node:crypto';
import pg from 'pg';
import {createPostgresStore} from './postgres-store.mjs';
import {createDeviceApi} from '../device-api.mjs';
import {dispatchBatch,readConfig,createRuntime} from './runtime.mjs';
import cron,{config as cronConfig} from './functions/reminder-cron.mjs';
import api,{config as apiConfig} from './functions/reminder-api.mjs';

const origin='https://app.example.invalid',provider='https://push.example.invalid';
const start=Date.parse('2026-12-09T12:00:00Z');
const event={id:'2026-12-09:prayer2:dhikr',date:'2026-12-09',kind:'dhikr',at:start+60000,expires:start+3600000,categories:['prayer2']};
const connectionString=process.env.RIHLA_TEST_POSTGRES_URL;

test('functions remain disabled without explicit configuration',async()=>{
 assert.equal(readConfig({}),null);
 assert.throws(()=>readConfig({RIHLA_PUSH_ENABLED:'true'}));
 const previous=process.env.RIHLA_PUSH_ENABLED;
 try{
  delete process.env.RIHLA_PUSH_ENABLED;
  assert.equal((await api(new Request(origin+'/v1/reminders/config'))).status,503);
  assert.equal(await (await cron()).text(),'Disabled');
  assert.equal(cronConfig.schedule,'* * * * *');
  assert.ok(apiConfig.path.includes('/v1/reminders/devices/:device'));
 }finally{if(previous!==undefined)process.env.RIHLA_PUSH_ENABLED=previous}
});

test('PostgreSQL storage and API enforce concurrent claims and consent',async()=>{
 assert.ok(connectionString,'A disposable PostgreSQL database is mandatory');
 const schema='test_'+randomBytes(8).toString('hex');
 const admin=new pg.Pool({connectionString,max:1});
 let pool;
 try{
  await admin.query('CREATE SCHEMA '+schema);
  pool=new pg.Pool({connectionString,max:8,options:'-c search_path='+schema});
  await pool.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
  let now=start;
  const store=createPostgresStore(pool,{allowedOrigins:[provider],clock:()=>now});
  const publicAppOrigin='https://abdulrahmengazel.github.io';
  const handler=createDeviceApi({registry:store,appOrigin:origin,publicAppOrigin,publicKey:'test-public-key'});
  const req=(path,method,body,token,from=origin)=>handler(new Request('https://api.example.invalid'+path,{method,headers:{origin:from,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}));
  const ec=createECDH('prime256v1');ec.generateKeys();
  const subscription={endpoint:provider+'/test-device',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
  const enrollmentToken=await store.provision();
  const body={enrollmentToken,subscription,consent:true};
  assert.equal((await handler(new Request(origin+'/v1/reminders/config',{headers:{'sec-fetch-site':'same-origin'}}))).status,200);
  assert.equal((await handler(new Request(origin+'/v1/reminders/config',{headers:{'sec-fetch-site':'cross-site'}}))).status,403);
  assert.equal((await handler(new Request(origin+'/v1/reminders/devices',{method:'POST',headers:{'sec-fetch-site':'same-origin','content-type':'application/json'},body:JSON.stringify(body)}))).status,403);
  assert.equal((await req('/v1/reminders/devices','POST',{...body,consent:false})).status,400);
  assert.equal((await req('/v1/reminders/devices','POST',{...body,enrollmentToken:undefined},undefined,publicAppOrigin)).status,401);
  const responses=await Promise.all([req('/v1/reminders/devices','POST',body,undefined,publicAppOrigin),req('/v1/reminders/devices','POST',body,undefined,publicAppOrigin)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[201,401]);
  const device=await responses.find(r=>r.status===201).json(),path='/v1/reminders/devices/'+device.id;
  assert.equal((await req(path,'PUT',{events:[event]},enrollmentToken)).status,401);
  assert.equal((await req(path,'PUT',{events:[event]},device.token,publicAppOrigin)).status,200);
  const sends=[];
  const send=async(id,e,opts)=>{sends.push({id,e,opts})};
  now=event.at;
  await Promise.all([dispatchBatch(store,send,()=>now),dispatchBatch(store,send,()=>now)]);
  assert.equal(sends.length,1);
  assert.equal(sends[0].opts.ttl,120);
  await dispatchBatch(store,send,()=>now);assert.equal(sends.length,1);
  const later={...event,id:'2026-12-09:prayer3:dhikr',categories:['prayer3','evening'],at:now+60000};
  assert.equal((await req(path,'PUT',{events:[later]},device.token)).status,200);
  now=later.at;
  const claimed=await store.claim(now);
  assert.equal(claimed.length,1);
  assert.equal((await req(path,'PUT',{events:[]},device.token)).status,200);
  assert.equal(await store.isClaimed(device.id,later.id,now),false);
  assert.equal((await req(path,'DELETE',undefined,device.token,publicAppOrigin)).status,204);
  assert.equal(await store.loadSubscription(device.id),null);
  assert.deepEqual(await store.claim(now),[]);
 }finally{await pool?.end();await admin.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');await admin.end()}
});

test('provider expiry removes device and remaining schedule',async()=>{
 assert.ok(connectionString,'A disposable PostgreSQL database is mandatory');
 const schema='test_'+randomBytes(8).toString('hex');
 const admin=new pg.Pool({connectionString,max:1});
 let pool;
 try{
  await admin.query('CREATE SCHEMA '+schema);
  pool=new pg.Pool({connectionString,max:4,options:'-c search_path='+schema});
  await pool.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
  let now=start;
  const store=createPostgresStore(pool,{allowedOrigins:[provider],clock:()=>now});
  const ec=createECDH('prime256v1');ec.generateKeys();
  const subscription={endpoint:provider+'/expired-device',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
  const d=await store.enroll(await store.provision(),subscription,true);
  const later={...event,id:'2026-12-09:prayer3:dhikr',categories:['prayer3','evening'],at:event.at+60000};
  await store.replace(d.id,d.token,[event,later]);now=event.at;
  const result=await dispatchBatch(store,async()=>{throw Object.assign(Error('gone'),{statusCode:410})},()=>now);
  assert.equal(result.failed,1);
  assert.equal(await store.loadSubscription(d.id),null);
  assert.deepEqual(await store.claim(later.at),[]);
 }finally{await pool?.end();await admin.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');await admin.end()}
});

test('self enrollment requires possession proof, binds subscription, consumes atomically and limits attempts',async()=>{
 assert.ok(connectionString,'A disposable PostgreSQL database is mandatory');
 const schema='test_'+randomBytes(8).toString('hex');
 const admin=new pg.Pool({connectionString,max:1});
 let pool;
 try{
  await admin.query('CREATE SCHEMA '+schema);
  let now=start,proof;
  const publicAppOrigin='https://abdulrahmengazel.github.io';
  const runtime=createRuntime({connectionString,origin,publicAppOrigin,allowedOrigins:[provider],vapid:{subject:'mailto:test@example.invalid',publicKey:'test-key',privateKey:'test-private'},selfEnrollment:true},{clock:()=>now,poolOptions:{max:8,options:'-c search_path='+schema},transportLibrary:{sendNotification:async(sub,raw,opts)=>{assert.equal(sub.endpoint,provider+'/self-device');assert.equal(opts.TTL,120);const payload=JSON.parse(raw);assert.equal(payload.kind,'enrollment');proof=payload.proof;}}});
  pool=runtime.pool;
  await pool.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
  const store=runtime.store;
  const ec=createECDH('prime256v1');ec.generateKeys();
  const subscription={endpoint:provider+'/self-device',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')}};
  const id=randomBytes(32).toString('base64url');
  const handler=runtime.api;
  const request=(path,method='GET',body,from=publicAppOrigin)=>handler(new Request('https://api.example.invalid/v1/reminders/'+path,{method,headers:{origin:from,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));
  assert.equal((await (await request('config')).json()).selfEnrollment,true);
  assert.equal((await (await request('config','GET',undefined,origin)).json()).selfEnrollment,undefined);
  const body={id,subscription,consent:true};
  assert.equal((await request('enrollment/challenge','POST',body,origin)).status,404);
  assert.equal((await request('enrollment/challenge','POST',{...body,consent:false})).status,400);
  const issued=await request('enrollment/challenge','POST',body);
  assert.equal(issued.status,202);assert.deepEqual(await issued.json(),{accepted:true});
  assert.ok(proof);
  assert.equal((await request('enrollment/challenge','POST',{...body,id:randomBytes(32).toString('base64url')})).status,429);
  assert.equal((await request('enrollment/confirm','POST',{...body,proof:randomBytes(32).toString('base64url')})).status,401);
  assert.equal((await request('enrollment/confirm','POST',{...body,proof,subscription:{...subscription,endpoint:provider+'/other'}})).status,401);
  const results=await Promise.all([request('enrollment/confirm','POST',{...body,proof}),request('enrollment/confirm','POST',{...body,proof})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,401]);
  const device=await results.find(r=>r.status===201).json();assert.ok(device.token);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM rihla_push_devices')).rows[0].n,1);
  // Simultaneous claims cannot bypass the durable per-device delivery budget.
  const second={...event,id:'2026-12-09:prayer3:dhikr',categories:['prayer3','evening'],at:event.at+30000};
  await store.replace(device.id,device.token,[event,second]);
  now=event.at;
  const claims=await Promise.all([store.claim(now),store.claim(now)]);
  assert.equal(claims.flat().length,1);
  await store.finish(device.id,event.id,'sent');
  now=second.at;assert.deepEqual(await store.claim(now),[]);
  now=event.at+120000;assert.equal((await store.claim(now)).length,1);
  await store.finish(device.id,second.id,'sent');
  const expiredId=randomBytes(32).toString('base64url'),expiredSub={...subscription,endpoint:provider+'/expired-proof'};
  const expired=await store.issueChallenge(expiredId,expiredSub,true);
  now+=120001;
  await assert.rejects(store.confirmChallenge(expiredId,expired.proof,expiredSub,true),{status:401});
  // Consumed and expired challenges still count for the persistent hourly quota.
  const attempts=await Promise.allSettled(Array.from({length:12},(_,i)=>store.issueChallenge(randomBytes(32).toString('base64url'),{...subscription,endpoint:provider+'/quota-'+i},true)));
  assert.equal(attempts.filter(r=>r.status==='fulfilled').length,10);
  assert.equal(attempts.filter(r=>r.status==='rejected'&&r.reason.status===429).length,2);
  now+=3600001;await store.prune(now);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM rihla_push_challenges')).rows[0].n,0);
  // The device cap counts all active devices, including operator invitations.
  for(let i=0;i<23;i++)await store.enroll(await store.provision(),{...subscription,endpoint:provider+'/capacity-'+i},true);
  await assert.rejects(store.issueChallenge(randomBytes(32).toString('base64url'),{...subscription,endpoint:provider+'/full'},true),{status:429});
  await store.revoke(device.id,device.token);
  assert.equal(await store.loadSubscription(device.id),null);
 }finally{await pool?.end();await admin.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');await admin.end()}
});
