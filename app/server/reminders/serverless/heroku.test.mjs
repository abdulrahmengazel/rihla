import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createECDH} from 'node:crypto';
import {herokuConfig} from './heroku-config.mjs';
import {createHerokuService} from './heroku-service.mjs';

test('Heroku starts disabled without connecting to a database',async()=>{
 const settings=herokuConfig({PORT:'8787',RIHLA_PUSH_CRON_ENABLED:'true'});
 assert.deepEqual(settings,{port:8787,enabled:false,cron:false});
 const svc=createHerokuService({settings,host:'127.0.0.1',runtimeFactory:()=>assert.fail('Disabled service must not access database')});
 try{
  const {port}=await svc.start(0),base='http://127.0.0.1:'+port;
  assert.deepEqual(await (await fetch(base+'/healthz')).json(),{status:'running',reminders:false,cron:false});
  assert.equal((await fetch(base+'/v1/reminders/config')).status,503);
  assert.equal(await svc.tick(),null);
 }finally{await svc.stop()}
});
test('Heroku configuration requires valid credentials and verified TLS',()=>{
 const ec=createECDH('prime256v1');ec.generateKeys();
 const env={PORT:'9000',RIHLA_PUSH_ENABLED:'true',DATABASE_URL:'postgres://user:pass@db.example.invalid/db?sslmode=disable',RIHLA_PUSH_APP_ORIGIN:'https://app.example.invalid',RIHLA_PUSH_PROVIDER_ORIGINS:'https://push.example.invalid',RIHLA_VAPID_SUBJECT:'mailto:test@example.invalid',RIHLA_VAPID_PUBLIC_KEY:ec.getPublicKey().toString('base64url'),RIHLA_VAPID_PRIVATE_KEY:ec.getPrivateKey().toString('base64url')};
 const config=herokuConfig(env);
 assert.equal(config.port,9000);
 assert.equal(config.cron,false);
 assert.equal(new URL(config.config.connectionString).searchParams.has('sslmode'),false);
 assert.equal(config.poolOptions.ssl.rejectUnauthorized,true);
 assert.equal(config.poolOptions.ssl.minVersion,'TLSv1.2');
 assert.throws(()=>herokuConfig({...env,DATABASE_URL:''}));
 assert.throws(()=>herokuConfig({...env,PORT:'not-port'}));
});
test('HTTP runtime exposes API and serializes dispatch, then closes its pool',async()=>{
 let dispatched=0,closed=0,checked=0,release;
 const blocked=new Promise(r=>{release=r});
 const svc=createHerokuService({settings:{enabled:true,cron:true,port:8787,config:{origin:'https://app.example.invalid'}},intervalMs:60000,host:'127.0.0.1',runtimeFactory:()=>({
  pool:{query:async()=>{checked++},end:async()=>{closed++}},
  api:async req=>Response.json({path:new URL(req.url).pathname}),
  dispatch:async()=>{dispatched++;await blocked;return {sent:1}}
 })});
 try{
  const {port}=await svc.start(0);
  assert.equal(checked,1);
  const data=await (await fetch('http://127.0.0.1:'+port+'/v1/reminders/config')).json();
  assert.equal(data.path,'/v1/reminders/config');
  const one=svc.tick(),two=svc.tick();
  assert.equal(one,two);
  assert.equal(dispatched,1);
  release();assert.deepEqual(await one,{sent:1});
 }finally{release();await svc.stop()}
 assert.equal(closed,1);
});
