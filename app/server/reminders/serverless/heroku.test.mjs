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
 assert.throws(()=>herokuConfig({...env,RIHLA_PUSH_SELF_ENROLLMENT:'true'}));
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
  assert.equal(checked,2);
  const data=await (await fetch('http://127.0.0.1:'+port+'/v1/reminders/config')).json();
  assert.equal(data.path,'/v1/reminders/config');
  const one=svc.tick(),two=svc.tick();
  assert.equal(one,two);
  assert.equal(dispatched,1);
  release();assert.deepEqual(await one,{sent:1});
 }finally{release();await svc.stop()}
 assert.equal(closed,1);
});

test('private preview rejects missing password and never serves assets without a valid session',async()=>{
 const {mkdtemp,writeFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {createPreview,previewConfig}=await import('./preview.mjs');
 const origin='https://preview.example.invalid',password='test-only-password-with-32-characters';
 assert.throws(()=>previewConfig({RIHLA_PREVIEW_ENABLED:'true',RIHLA_PUSH_APP_ORIGIN:origin}));
 const directory=await mkdtemp(join(tmpdir(),'rihla-preview-'));
 let now=Date.now();
 try{
  await writeFile(join(directory,'index.html'),'<h1>Private app</h1>');
  await writeFile(join(directory,'sw.js'),'// private worker');
  await writeFile(join(directory,'.env'),'private');
  let apiCalls=0;
  const handler=await createPreview({origin,password,directory},async()=>{apiCalls++;return Response.json({publicKey:'test'})},{clock:()=>now});
  const get=(path,cookie='')=>handler(new Request(origin+path,{headers:{cookie}}));
  const loginPage=await get('/');
  assert.equal(loginPage.headers.get('referrer-policy'),'same-origin');
  assert.match(await loginPage.text(),/كلمة مرور المعاينة/);
  assert.equal((await get('/sw.js')).status,401);
  assert.equal((await get('/v1/reminders/config')).status,401);
  const login=(value,from=origin)=>handler(new Request(origin+'/__preview/login',{method:'POST',headers:{origin:from,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({password:value})}));
  assert.equal((await login(password,'https://other.invalid')).status,403);
  assert.equal((await login(password,'null')).status,403);
  assert.equal((await login('incorrect')).status,401);
  const response=await login(password);
  assert.equal(response.status,303);
  const raw=response.headers.get('set-cookie'),cookie=raw.split(';')[0];
  assert.match(raw,/Secure; HttpOnly; SameSite=Strict/);
  assert.match(await (await get('/',cookie)).text(),/Private app/);
  assert.equal((await get('/sw.js',cookie)).headers.get('content-type'),'text/javascript; charset=utf-8');
  assert.equal((await get('/.env',cookie)).status,404);
  assert.equal((await get('/%2e%2e%2f.env',cookie)).status,404);
  assert.equal((await get('/v1/reminders/config',cookie)).status,200);
  assert.equal(apiCalls,1);
  assert.equal((await get('/sw.js',cookie+'x')).status,401);
  now+=8*86400000;
  assert.equal((await get('/sw.js',cookie)).status,401);
  assert.match(await (await get('/__preview/login')).text(),/كلمة مرور المعاينة/);
 }finally{await rm(directory,{recursive:true,force:true})}
});

test('public Pages API bypasses only preview session, keeps token auth and exact CORS',async()=>{
 const {mkdtemp,writeFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {createDeviceApi}=await import('../device-api.mjs');
 const directory=await mkdtemp(join(tmpdir(),'rihla-public-push-'));
 const origin='https://preview.example.invalid',publicAppOrigin='https://abdulrahmengazel.github.io',password='test-only-password-with-32-characters';
 const validToken='a'.repeat(43),device='b'.repeat(32);
 let enrolled=0,replaced=0,revoked=0;
 const registry={
  enroll:async(token,subscription,consent)=>{if(token!==validToken||consent!==true)throw Object.assign(Error('Invalid enrollment'),{status:401});enrolled++;return {id:device,token:validToken,expires:Date.now()+1000}},
  replace:async(id,token)=>{assert.equal(id,device);if(token!==validToken)throw Object.assign(Error('Unauthorized device'),{status:401});replaced++;return {expires:Date.now()+1000}},
  revoke:async(id,token)=>{assert.equal(id,device);assert.equal(token,validToken);revoked++}
 };
 let svc;
 try{
  await writeFile(join(directory,'index.html'),'<h1>Private app</h1>');
  await writeFile(join(directory,'sw.js'),'// private worker');
  svc=createHerokuService({settings:{enabled:true,cron:false,port:8787,publicAppOrigin,preview:{origin,password,directory},config:{origin,publicAppOrigin}},host:'127.0.0.1',runtimeFactory:()=>({pool:{query:async()=>{},end:async()=>{}},api:createDeviceApi({registry,appOrigin:origin,publicAppOrigin,publicKey:'test-key'})})});
  const {port}=await svc.start(0),base='http://127.0.0.1:'+port,path='/v1/reminders/devices/'+device;
  const req=(path,method='GET',from=publicAppOrigin,body,token)=>fetch(base+path,{method,headers:{origin:from,...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const config=await req('/v1/reminders/config');
  assert.equal(config.status,200);assert.equal(config.headers.get('access-control-allow-origin'),publicAppOrigin);assert.equal(config.headers.get('access-control-allow-credentials'),null);
  assert.equal((await req('/v1/reminders/config','OPTIONS')).status,204);
  assert.equal((await req('/sw.js')).status,401);
  assert.equal((await req('/v1/reminders/config','GET',origin)).status,401);
  assert.equal((await req('/v1/reminders/config','GET','https://other.invalid')).status,401);
  assert.equal((await req('/v1/reminders/devices','POST',publicAppOrigin,{consent:true})).status,401);
  assert.equal((await req('/v1/reminders/devices','POST',publicAppOrigin,{consent:true,enrollmentToken:validToken})).status,201);
  assert.equal((await req(path,'PUT',publicAppOrigin,{events:[]})).status,401);
  assert.equal((await req(path,'PUT',publicAppOrigin,{events:[]},validToken)).status,200);
  assert.equal((await req(path,'DELETE',publicAppOrigin,undefined,validToken)).status,204);
  assert.deepEqual([enrolled,replaced,revoked],[1,1,1]);
 }finally{await svc?.stop();await rm(directory,{recursive:true,force:true})}
});
