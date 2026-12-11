import {useEffect} from 'react';
import {dateKey,shift} from './core/model';
import {readPrayerLocation} from './prayer-storage';
import {cachedLocationTimes} from './prayer-times';
import {dhikrWindows,reminderSchedule} from './reminder-schedule';
import {notificationPermission,readReminderPreferences} from './reminder-preferences';
import {dueReminders,readSentReminders,reminderMessage,reminderSentKey,type ScheduledReminder} from './reminder-delivery';
import {hasPushDevice} from './push-client';
import {hasReligiousConsent} from './privacy-gate';

export function useReminders(revision:number){
 useEffect(()=>{
  let stopped=false,running=false,scheduleKey='',events:ScheduledReminder[]=[],retryAt=0;
  async function tick(){
   if(stopped||running||document.visibilityState!=='visible'||hasPushDevice()||!hasReligiousConsent()||notificationPermission()!=='granted')return;
   const prefs=readReminderPreferences(localStorage);
   const location=readPrayerLocation(localStorage);
   if(!(prefs.prayer||prefs.dhikr)||!location)return;
   running=true;
   try{
    const date=dateKey(),key=JSON.stringify([date,location,prefs]);
    if(key!==scheduleKey){scheduleKey=key;events=[];retryAt=0}
    if(!events.length&&Date.now()>=retryAt){
     retryAt=Date.now()+60_000;
     const [today,tomorrow,yesterday]=await Promise.all([cachedLocationTimes(date,location),cachedLocationTimes(shift(date,1),location),cachedLocationTimes(shift(date,-1),location).catch(()=>null)]);
     if(stopped||date!==dateKey())return;
     const zone=today.meta.timezone;
     if(tomorrow.meta.timezone!==zone)return;
     events=reminderSchedule([...(yesterday?.meta.timezone===zone?dhikrWindows(shift(date,-1),zone,yesterday.timings,today.timings):[]),...dhikrWindows(date,zone,today.timings,tomorrow.timings)],prefs);
    }
    const registration=await navigator.serviceWorker.getRegistration();
    if(stopped||!registration?.active)return;
    const deliver=async()=>{
     if(stopped||document.visibilityState!=='visible'||hasPushDevice()||!hasReligiousConsent()||notificationPermission()!=='granted')return;
     const now=Date.now(),latest=readReminderPreferences(localStorage);
     if(JSON.stringify([dateKey(),readPrayerLocation(localStorage),latest])!==key)return;
     const sent=readSentReminders(localStorage,now);
     for(const event of dueReminders(events,now,latest,sent)){
      const message=reminderMessage(event,localStorage);
      if(!message)continue;
      sent[event.id]=now;
      localStorage.setItem(reminderSentKey,JSON.stringify(sent));
      try{await registration.showNotification(message.title,{body:message.body,tag:'rihla:'+event.id,icon:'./icon.svg',lang:'ar',dir:'rtl',data:{query:message.query}})}
      catch{delete sent[event.id];localStorage.setItem(reminderSentKey,JSON.stringify(sent))}
     }
    };
    if(navigator.locks)await navigator.locks.request('rihla-reminder-delivery',deliver);
    else await deliver();
   }catch{/* No valid schedule or available delivery; retry on a later tick. */}
   finally{running=false}
  }
  const run=()=>void tick();
  run();
  const timer=setInterval(run,15_000);
  document.addEventListener('visibilitychange',run);
  window.addEventListener('storage',run);
  return()=>{stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',run);window.removeEventListener('storage',run)};
 },[revision]);
}
