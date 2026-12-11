import pg from 'pg';
import webPush from 'web-push';
import {createECDH} from 'node:crypto';
import {createPostgresStore} from './postgres-store.mjs';
import {createDeviceApi} from '../device-api.mjs';
import {createWebPushTransport} from '../web-push-transport.mjs';
import {MAX_LATENESS} from '../contracts.mjs';

export function readConfig(env){
 if(env.RIHLA_PUSH_ENABLED!=='true')return null;
 const connectionString=env.RIHLA_PUSH_DATABASE_URL||env.NETLIFY_DB_URL;
 if(!connectionString||!['postgres:','postgresql:'].includes(new URL(connectionString).protocol))throw Error('Database configuration required');
 const origin=env.RIHLA_PUSH_APP_ORIGIN;
 const u=new URL(origin);
 if(u.protocol!=='https:'||u.origin!==origin)throw Error('HTTPS app origin required');
 const allowedOrigins=(env.RIHLA_PUSH_PROVIDER_ORIGINS??'').split(',').map(x=>x.trim()).filter(Boolean);
 const vapid={subject:env.RIHLA_VAPID_SUBJECT,publicKey:env.RIHLA_VAPID_PUBLIC_KEY,privateKey:env.RIHLA_VAPID_PRIVATE_KEY};
 if(!/^mailto:[^\s@]+@[^\s@]+$/.test(vapid.subject??'')||!vapid.publicKey||!vapid.privateKey)throw Error('VAPID configuration required');
 const privateBytes=Buffer.from(vapid.privateKey,'base64url'),ec=createECDH('prime256v1');
 if(privateBytes.length!==32||privateBytes.toString('base64url')!==vapid.privateKey)throw Error('Invalid VAPID key');
 ec.setPrivateKey(privateBytes);
 if(ec.getPublicKey().toString('base64url')!==vapid.publicKey)throw Error('Invalid VAPID key pair');
 return {connectionString,origin,allowedOrigins,vapid};
}

// Small bounded batch, concurrent delivery: scheduled functions have a 30s limit.
// Claims are at-most-once attempts. An uncertain provider result is not retried.
export async function dispatchBatch(store,send,clock=Date.now){
 const now=clock();
 await store.prune(now);
 const rows=await store.claim(now,8);
 const outcomes=await Promise.allSettled(rows.map(async ({device,event})=>{
  const at=clock();
  if(!await store.isClaimed(device,event.id,at))return 'skipped';
  const ttl=Math.floor(Math.min(event.expires-clock(),MAX_LATENESS-(clock()-event.at))/1000);
  if(ttl<=0){await store.finish(device,event.id,'failed');return 'skipped'}
  try{await send(device,event,{ttl})}
  catch(e){
   if(e?.statusCode===404||e?.statusCode===410)await store.revokeInternal(device);
   else await store.finish(device,event.id,'failed');
   return 'failed';
  }
  await store.finish(device,event.id,'sent');return 'sent';
 }));
 return {claimed:rows.length,sent:outcomes.filter(r=>r.status==='fulfilled'&&r.value==='sent').length,failed:outcomes.filter(r=>r.status==='rejected'||r.value==='failed').length};
}
export function createRuntime(config,{poolOptions={},clock=Date.now,transportLibrary=webPush}={}){
 const pool=new pg.Pool({connectionString:config.connectionString,max:4,connectionTimeoutMillis:3000,statement_timeout:4000,query_timeout:5000,idleTimeoutMillis:10000,allowExitOnIdle:true,...poolOptions});
 pool.on('error',()=>console.error('Reminder database connection interrupted'));
 const store=createPostgresStore(pool,{...config,clock});
 const send=createWebPushTransport({webPush:transportLibrary,loadSubscription:store.loadSubscription,allowedOrigins:config.allowedOrigins,vapid:config.vapid});
 const selfEnrollment=config.selfEnrollment?{challenge:async body=>{
  const {subscription,proof}=await store.issueChallenge(body.id,body.subscription,body.consent);
  // Only validated provider endpoints are contacted; the proof is never returned over HTTP.
  await transportLibrary.sendNotification(subscription,JSON.stringify({version:1,kind:'enrollment',id:body.id,proof}),{TTL:120,urgency:'high',vapidDetails:config.vapid,timeout:10000});
 }}:undefined;
 const api=createDeviceApi({registry:store,appOrigin:config.origin,publicAppOrigin:config.publicAppOrigin,publicKey:config.vapid.publicKey,selfEnrollment});
 return {pool,store,api,dispatch:()=>dispatchBatch(store,send,clock)};
}
let runtime;
export function getRuntime(){
 const config=readConfig(process.env);
 if(!config)return null;
 return runtime??=createRuntime(config);
}
