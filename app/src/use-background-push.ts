import {useEffect} from 'react';
import {clearPushGate,hasPushDevice,pushSyncKey,syncBackgroundPush} from './push-client';

export const pushStatusEvent='rihla-push-status';
export function useBackgroundPush(revision:number){
 useEffect(()=>{
  let stopped=false,running=false,lastKey='',lastSuccess=0,retryAt=0;
  const run=async()=>{
   if(stopped||running||!hasPushDevice())return;
   try{
    const key=pushSyncKey(),now=Date.now();
    if(key===lastKey&&now-lastSuccess<3600000)return;
    if(now<retryAt)return;
    running=true;
    await clearPushGate();
    await syncBackgroundPush();
    lastKey=key;lastSuccess=Date.now();retryAt=0;
    window.dispatchEvent(new CustomEvent(pushStatusEvent,{detail:'updated'}));
   }catch{
    retryAt=Date.now()+60000;
    window.dispatchEvent(new CustomEvent(pushStatusEvent,{detail:'failed'}));
   }finally{running=false}
  };
  const tick=()=>void run();
  tick();
  const timer=setInterval(tick,5000);
  window.addEventListener('storage',tick);
  window.addEventListener('online',tick);
  window.addEventListener('rihla-reminder-input-change',tick);
  document.addEventListener('visibilitychange',tick);
  return()=>{stopped=true;clearInterval(timer);window.removeEventListener('storage',tick);window.removeEventListener('online',tick);window.removeEventListener('rihla-reminder-input-change',tick);document.removeEventListener('visibilitychange',tick)};
 },[revision]);
}
