import {createHttpServer} from '../http-adapter.mjs';
import {createRuntime} from './runtime.mjs';
import {createPreview} from './preview.mjs';

export function createHerokuService({settings,runtimeFactory=createRuntime,intervalMs=15000,host='0.0.0.0'}){
 let runtime=null;
 if(settings.enabled)runtime=runtimeFactory(settings.config,{poolOptions:settings.poolOptions});
 let timer,active=null,stopped=false,preview;
 const response=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 const handler=async req=>{
  if(req.method==='GET'&&new URL(req.url).pathname==='/healthz')return response(200,{status:'running',reminders:!!runtime,cron:!!runtime&&settings.cron});
  if(settings.publicAppOrigin&&req.headers.get('origin')===settings.publicAppOrigin&&new URL(req.url).pathname.startsWith('/v1/reminders/'))return api(req);
  if(preview)return preview(req);
  return api(req);
 };
 const api=req=>runtime?runtime.api(req):response(503,{error:'Reminder service disabled'});
 const server=createHttpServer(handler,{origin:settings.preview?.origin??settings.config?.origin??'https://disabled.example.invalid',...(settings.preview?{requestLimit:600}:{})});
 const tick=()=>{
  if(stopped||!settings.cron||!runtime)return Promise.resolve(null);
  if(active)return active;
  active=Promise.resolve().then(()=>runtime.dispatch()).finally(()=>{active=null});
  return active;
 };
 async function start(port=settings.port){
  if(stopped||server.listening)throw Error('Service not startable');
  if(settings.preview)preview=await createPreview(settings.preview,api);
  // Fail before accepting subscriptions if the database/schema isn't ready.
  if(runtime){await runtime.pool.query('SELECT self_enrolled,last_claim FROM rihla_push_devices LIMIT 1');await runtime.pool.query('SELECT 1 FROM rihla_push_challenges LIMIT 1');}
  await new Promise((resolve,reject)=>{
   server.once('error',reject);
   server.listen(port,host,()=>{server.removeListener('error',reject);resolve()});
  });
  if(runtime&&settings.cron){
   const run=()=>void tick().catch(()=>console.error('Reminder dispatch failed'));
   timer=setInterval(run,intervalMs);run();
  }
  return server.address();
 }
 async function stop(){
  if(stopped)return;
  stopped=true;clearInterval(timer);
  if(server.listening)await new Promise(resolve=>server.close(resolve));
  await active?.catch(()=>{});
  await runtime?.pool.end();
 }
 return {start,stop,tick};
}
