import {categories,completedCount,readDhikrCounts} from './adhkar-progress';
import {prayers} from './core/model';
import {reminderSchedule} from './reminder-schedule';
import type {ReminderPreferences} from './reminder-preferences';

export type ScheduledReminder=ReturnType<typeof reminderSchedule>[number];
export const reminderSentKey='rihla-v4-reminder-sent';
export const maxReminderLateness=120_000;
export function dueReminders(events:readonly ScheduledReminder[],now:number,enabled:ReminderPreferences,sent:Record<string,number>){
 return events.filter(e=>enabled[e.kind]&&now>=e.at&&now<e.expires&&now-e.at<=maxReminderLateness&&!Object.prototype.hasOwnProperty.call(sent,e.id));
}
export function readSentReminders(storage:Storage,now:number):Record<string,number>{
 try{const data=JSON.parse(storage.getItem(reminderSentKey)??'{}');return Object.fromEntries(Object.entries(data).filter((entry):entry is [string,number]=>typeof entry[1]==='number'&&Number.isFinite(entry[1])&&entry[1]>=now-3*86400000&&entry[1]<=now))}catch{return {}}
}
export function reminderMessage(event:ScheduledReminder,storage:Storage){
 if(event.kind==='prayer'){
  const name=event.prayerIndex===undefined?undefined:prayers[event.prayerIndex];
  if(!name)return null;
  return {title:'حان وقت صلاة '+name,body:'حان موعد الصلاة',query:'?section=prayer'};
 }
 const counts=readDhikrCounts(storage,event.date);
 const remaining=event.categories.flatMap(id=>{const c=categories.find(x=>x.id===id);return c&&completedCount(c,counts)<c.indices.length?[c]:[]});
 if(!remaining.length)return null;
 return {title:remaining.map(c=>c.title).join(' و'),body:'تذكّر أذكارك',query:'?'+new URLSearchParams({section:'adhkar',category:remaining[0].id,date:event.date})};
}
