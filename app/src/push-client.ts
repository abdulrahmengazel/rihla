import {categories,completedCount,readDhikrCounts} from './adhkar-progress';
import {dateKey,shift} from './core/model';
import {readPrayerLocation} from './prayer-storage';
import {cachedLocationTimes} from './prayer-times';
import {dhikrWindows,reminderSchedule} from './reminder-schedule';
import {notificationPermission,readReminderPreferences} from './reminder-preferences';
import {reminderMessage,readSentReminders,type ScheduledReminder} from './reminder-delivery';

export const pushCache='rihla-v4-push-state-v1';
const deviceKey='rihla-v4-push-device';
const consentKey='rihla-v4-religious-consent-v1';
type Device={origin:string;id:string;token:string;expires:number;revoking?:boolean};
export function approvedPushOrigin(value:string){
 try{const u=new URL(value);return u.protocol==='https:'&&u.origin===value&&!u.username&&!u.password?u.origin:''}catch{return ''}
}
export const pushOrigin=approvedPushOrigin(String(import.meta.env?.VITE_RIHLA_PUSH_ORIGIN??'').trim());
const path='/v1/reminders/devices';
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
function validDevice(v:any):v is Device{return !!v&&typeof v.origin==='string'&&!!v.origin&&approvedPushOrigin(v.origin)===v.origin&&typeof v.id==='string'&&/^[A-Za-z0-9_-]{32}$/.test(v.id)&&typeof v.token==='string'&&tokenPattern.test(v.token)&&Number.isFinite(v.expires)}
export function readPushDevice():Device|null{try{const d=JSON.parse(localStorage.getItem(deviceKey)??'null');return validDevice(d)?d:null}catch{return null}}
export function hasPushDevice(){return !!readPushDevice()}
export function pushSyncKey(){
 const date=dateKey();
 const completion=Array.from({length:8},(_,i)=>{const counts=readDhikrCounts(localStorage,shift(date,i-1));return categories.filter(c=>completedCount(c,counts)===c.indices.length).map(c=>c.id)});
 return JSON.stringify([fingerprint(),localStorage.getItem(consentKey),notificationPermission(),completion]);
}
function consent(){return localStorage.getItem(consentKey)==='accepted'}
async function api(origin:string,route:string,method:string,body?:unknown,token?:string){
 const response=await fetch(origin+route,{method,cache:'no-store',credentials:origin===window.location.origin?'same-origin':'omit',redirect:'error',referrerPolicy:origin===window.location.origin?'same-origin':'no-referrer',signal:AbortSignal.timeout(15000),headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 if(!response.ok)throw Object.assign(Error('Push request failed'),{status:response.status});
 return response.status===204?null:response.json();
}
async function registration(){const r=await navigator.serviceWorker.getRegistration();if(!r?.active)throw Error('Service worker not ready');return r}
export async function clearPushGate(){if('caches' in window)await caches.delete(pushCache)}
async function setGate(r:ServiceWorkerRegistration,events:ScheduledReminder[]){
 const cache=await caches.open(pushCache);
 const entries=events.flatMap(event=>{const message=reminderMessage(event,localStorage);return message?[{event,message}]:[]});
 await cache.put(new URL('__rihla_push_gate__',r.scope).href,new Response(JSON.stringify({entries}),{headers:{'Content-Type':'application/json'}}));
}
async function exclusive<T>(fn:()=>Promise<T>):Promise<T>{
 if(!navigator.locks)throw Error('Safe device synchronization unavailable');
 return navigator.locks.request('rihla-push-device',fn);
}
function fingerprint(){return JSON.stringify([dateKey(),readPrayerLocation(localStorage),readReminderPreferences(localStorage)])}
async function schedule(){
 const place=readPrayerLocation(localStorage);
 if(!place)throw Error('Prayer location required');
 const date=dateKey(),key=pushSyncKey(),prefs=readReminderPreferences(localStorage);
 const days:Awaited<ReturnType<typeof cachedLocationTimes>>[]=[];
 for(let i=0;i<8;i++)days.push(await cachedLocationTimes(shift(date,i),place));
 const zone=days[0].meta.timezone;
 if(days.some(d=>d.meta.timezone!==zone))throw Error('Inconsistent timezone');
 const windows=days.slice(0,7).flatMap((d,i)=>dhikrWindows(shift(date,i),zone,d.timings,days[i+1].timings));
 if(windows.length!==42)throw Error('Incomplete schedule');
 const now=Date.now(),sent=readSentReminders(localStorage,now);
 const events=reminderSchedule(windows,prefs).filter(e=>e.at>now+30000&&e.at<=now+7*86400000&&!Object.hasOwn(sent,e.id)).flatMap(e=>{
  const msg=reminderMessage(e,localStorage);
  if(!msg)return [];
  if(e.kind==='prayer')return [e];
  // Keep original event identity for the server; exclude fully completed groups.
  // Partial completion is re-evaluated in the local worker allowlist separately.
  return [e];
 });
 if(key!==pushSyncKey()||!consent()||notificationPermission()!=='granted')throw Error('Preferences changed');
 return {events,key};
}
async function syncDevice(d:Device){
 await clearPushGate();
 const {events,key}=await schedule();
 const r=await registration();
 if(!await r.pushManager.getSubscription())throw Error('Missing browser subscription');
 const result=await api(d.origin,path+'/'+d.id,'PUT',{events},d.token);
 if(!Number.isFinite(result?.expires))throw Error('Invalid lease');
 if(key!==pushSyncKey()||!consent()||notificationPermission()!=='granted')throw Error('Preferences changed');
 localStorage.setItem(deviceKey,JSON.stringify({...d,expires:result.expires}));
 await setGate(r,events);
 if(key!==pushSyncKey()){await clearPushGate();throw Error('Preferences changed')}
 return result.expires as number;
}
export async function syncBackgroundPush(){
 if(!hasPushDevice())return;
 return exclusive(async()=>{
  const d=readPushDevice();
  if(!d)return;
  if(d.revoking||!consent()||notificationPermission()!=='granted'){await revokeDevice(d);return}
  if(d.origin!==pushOrigin){await clearPushGate();return}
  const prefs=readReminderPreferences(localStorage);
  if(!prefs.prayer&&!prefs.dhikr){await revokeDevice(d);return}
  return syncDevice(d);
 });
}
function decodeKey(value:unknown){
 if(typeof value!=='string'||!/^[A-Za-z0-9_-]{87}$/.test(value))throw Error('Invalid VAPID public key');
 const bytes=Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
 if(bytes.length!==65||bytes[0]!==4)throw Error('Invalid VAPID public key');
 return bytes;
}
export async function backgroundPushSelfEnrollment():Promise<boolean>{
 if(!pushOrigin)return false;
 const config=await api(pushOrigin,'/v1/reminders/config','GET');
 return config?.selfEnrollment===true;
}
async function selfEnroll(r:ServiceWorkerRegistration,subscription:PushSubscription){
 const bytes=crypto.getRandomValues(new Uint8Array(32));
 const id=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const marker=new URL('__rihla_push_enrollment__/'+id,r.scope).href;
 await clearPushGate();
 const cache=await caches.open(pushCache),expires=Date.now()+90000;
 await cache.put(marker,new Response(JSON.stringify({expires})));
 try{
  const sub=subscription.toJSON();
  await api(pushOrigin,'/v1/reminders/enrollment/challenge','POST',{id,subscription:sub,consent:true});
  while(Date.now()<expires){
   if(!consent()||notificationPermission()!=='granted')throw Error('Consent withdrawn');
   const entry=await caches.match(marker,{cacheName:pushCache});
   if(!entry)throw Error('Verification cancelled');
   const value=await entry.json();
   if(typeof value?.proof==='string'&&tokenPattern.test(value.proof)){
    return await api(pushOrigin,'/v1/reminders/enrollment/confirm','POST',{id,proof:value.proof,subscription:sub,consent:true});
   }
   await new Promise(resolve=>setTimeout(resolve,750));
  }
  throw Error('Verification expired');
 }finally{await cache.delete(marker).catch(()=>{})}
}
export async function enableBackgroundPush(enrollmentToken:string,accepted:boolean){
 if(!pushOrigin||!accepted||(!!enrollmentToken&&!tokenPattern.test(enrollmentToken))||!consent()||notificationPermission()!=='granted'||!readPrayerLocation(localStorage))throw Error('Enrollment prerequisites missing');
 const prefs=readReminderPreferences(localStorage);
 if(!prefs.prayer&&!prefs.dhikr)throw Error('Enable reminders first');
 return exclusive(async()=>{
  if(readPushDevice())throw Error('Device already registered');
  const r=await registration();
  const config=await api(pushOrigin,'/v1/reminders/config','GET');
  if(!enrollmentToken&&config?.selfEnrollment!==true)throw Error('Self enrollment unavailable');
  // Under the device lock, no credentials exist. Remove any orphaned browser
  // subscription left by an interrupted enrollment before creating a new one.
  const existing=await r.pushManager.getSubscription();
  if(existing&&!await existing.unsubscribe())throw Error('Unable to remove interrupted subscription');
  const sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(config?.publicKey)});
  let device:Device|null=null;
  try{
   if(!consent()||notificationPermission()!=='granted')throw Error('Consent withdrawn');
   const response=enrollmentToken?await api(pushOrigin,path,'POST',{enrollmentToken,subscription:sub.toJSON(),consent:true}):await selfEnroll(r,sub);
   const candidate={...response,origin:pushOrigin};
   if(!validDevice(candidate))throw Error('Invalid device credentials');
   device=candidate;
   localStorage.setItem(deviceKey,JSON.stringify(device));
   if(!consent()||notificationPermission()!=='granted')throw Error('Consent withdrawn');
   return await syncDevice(device);
  }catch(error){
   if(device){await revokeDevice(device).catch(()=>{})}
   else await sub.unsubscribe().catch(()=>{});
   throw error;
  }
 });
}
async function revokeDevice(d:Device){
 // Persist the revocation intent before attempting network access.
 localStorage.setItem(deviceKey,JSON.stringify({...d,revoking:true}));
 await clearPushGate();
 const r=await navigator.serviceWorker.getRegistration();
 const sub=await r?.pushManager.getSubscription();
 if(sub&&!await sub.unsubscribe())throw Error('Browser unsubscribe failed');
 try{await api(d.origin,path+'/'+d.id,'DELETE',undefined,d.token)}
 catch(error){if(d.expires>Date.now())throw error}
 localStorage.removeItem(deviceKey);
}
export async function disableBackgroundPush(){
 await clearPushGate();
 if(!hasPushDevice())return;
 return exclusive(async()=>{const d=readPushDevice();if(d)await revokeDevice(d)});
}
