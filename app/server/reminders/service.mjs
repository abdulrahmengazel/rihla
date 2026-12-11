import {createHttpServer} from './http-adapter.mjs';
export {createHttpServer} from './http-adapter.mjs';
import {mkdirSync,statSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createECDH} from 'node:crypto';
import {openReminderQueue,dispatchDue} from './dispatch.mjs';
import {openDeviceRegistry} from './device-registry.mjs';
import {createDeviceApi} from './device-api.mjs';
import {createWebPushTransport} from './web-push-transport.mjs';

export function loadConfig(env){
 const directory=env.RIHLA_PUSH_DATA_DIR;
 if(!directory||!directory.startsWith('/'))throw Error('Absolute private data directory required');
 const origin=env.RIHLA_PUSH_APP_ORIGIN;
 const u=new URL(origin);
 if(u.protocol!=='https:'||u.origin!==origin)throw Error('HTTPS app origin required');
 const allowedOrigins=(env.RIHLA_PUSH_PROVIDER_ORIGINS??'').split(',').map(v=>v.trim()).filter(Boolean);
 if(!allowedOrigins.length)throw Error('Explicit push provider allowlist required');
 for(const value of allowedOrigins){const p=new URL(value);if(p.protocol!=='https:'||p.origin!==value)throw Error('Invalid provider origin')}
 const port=Number(env.RIHLA_PUSH_PORT??8787);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid port');
 const subject=env.RIHLA_VAPID_SUBJECT,publicKey=env.RIHLA_VAPID_PUBLIC_KEY,privateKey=env.RIHLA_VAPID_PRIVATE_KEY;
 if(!subject||!/^mailto:[^\s@]+@[^\s@]+$/.test(subject)||!publicKey||!privateKey)throw Error('VAPID configuration required');
 const ec=createECDH('prime256v1');
 ec.setPrivateKey(Buffer.from(privateKey,'base64url'));
 if(ec.getPrivateKey().length>32||Buffer.from(privateKey,'base64url').length!==32||Buffer.from(privateKey,'base64url').toString('base64url')!==privateKey||ec.getPublicKey().toString('base64url')!==publicKey)throw Error('Invalid VAPID key pair');
 return {directory,origin,allowedOrigins,port,vapid:{subject,publicKey,privateKey}};
}
export function openStores(config,clock=Date.now){
 const directory=resolve(config.directory);
 mkdirSync(directory,{recursive:true,mode:0o700});
 if((statSync(directory).mode&0o077)!==0)throw Error('Data directory must be private (0700)');
 const paths=['queue.sqlite','devices.sqlite'].map(name=>join(directory,name));
 for(const path of paths){try{if((statSync(path).mode&0o077)!==0)throw Error('Database permissions must be private')}catch(e){if(e.code!=='ENOENT')throw e}}
 const queue=openReminderQueue(paths[0]);
 try{
  const registry=openDeviceRegistry(paths[1],{queue,allowedOrigins:config.allowedOrigins,clock});
  return {queue,registry,close(){registry.close();queue.close()}};
 }catch(e){queue.close();throw e}
}

export function createReminderService({config,webPush,clock=Date.now,intervalMs=15000}){
 const stores=openStores(config,clock);
 const {queue,registry}=stores;
 let server;
 try{
  const transport=createWebPushTransport({webPush,loadSubscription:id=>registry.loadSubscription(id),allowedOrigins:config.allowedOrigins,vapid:config.vapid});
  const send=async(...args)=>{try{await transport(...args)}catch(e){if(e?.statusCode===404||e?.statusCode===410)registry.revokeInternal(args[0]);throw e}};
  const handler=createDeviceApi({registry,appOrigin:config.origin,publicKey:config.vapid.publicKey});
  server=createHttpServer(handler,{clock});
  let timer,active=null,stopped=false;
  const tick=()=>{
   if(stopped)return Promise.resolve([]);
   if(active)return active;
   active=Promise.resolve().then(()=>{registry.prune();return dispatchDue(queue,send,clock)}).finally(()=>{active=null});
   return active;
  };
  async function start(port=config.port){
   if(stopped||server.listening)throw Error('Service not startable');
   await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(port,'127.0.0.1',()=>{server.removeListener('error',reject);resolve()});
   });
   timer=setInterval(()=>void tick().catch(()=>{console.error('Reminder dispatch cycle failed')}),intervalMs);
   return server.address();
  }
  async function stop(){
   if(stopped)return;
   stopped=true;clearInterval(timer);
   if(server.listening)await new Promise(resolve=>server.close(resolve));
   await active?.catch(()=>{});
   stores.close();
  }
  return {start,stop,tick,registry};
 }catch(e){stores.close();throw e}
}
