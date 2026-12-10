import {prayerDate,wallTime} from './prayer-clock';

const keys=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'] as const;
export type DhikrCategoryId='prayer0'|'morning'|'prayer1'|'prayer2'|'prayer3'|'evening'|'prayer4';
type Window={start:number;end:number;date:string;categories:readonly DhikrCategoryId[]};
type Reminder={id:string;kind:'prayer'|'dhikr';at:number;expires:number;date:string;categories:readonly DhikrCategoryId[];prayerIndex?:number};
export const defaultDhikrDelay=15;
const groups:readonly (readonly DhikrCategoryId[])[]=[['prayer0'],['morning'],['prayer1'],['prayer2'],['prayer3','evening'],['prayer4']];
const shiftDate=(date:string,days:number)=>new Date(Date.parse(date+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);

export function dhikrWindows(date:string,timezone:string,timings:Record<string,string>,tomorrow:Record<string,string>):Window[]{
 try{
  const times=[...keys.map(k=>wallTime(date,timings[k],timezone)),wallTime(shiftDate(date,1),tomorrow.Fajr,timezone)];
  if(times.some((at,i)=>i>0&&at<=times[i-1]))return [];
  return groups.map((categories,i)=>({start:times[i],end:times[i+1],date,categories}));
 }catch{return []}
}

export function currentDhikrWindow(now:Date,date:string,timezone:string,timings:Record<string,string>,tomorrow:Record<string,string>,yesterday?:Record<string,string>):Window|null{
 try{
  if(prayerDate(now,timezone)!==date)return null;
  const at=now.getTime();
  const windows=[...(yesterday?dhikrWindows(shiftDate(date,-1),timezone,yesterday,timings):[]),...dhikrWindows(date,timezone,timings,tomorrow)];
  return windows.find(w=>at>=w.start&&at<w.end)??null;
 }catch{return null}
}

export function reminderSchedule(windows:readonly Window[],options:{prayer:boolean;dhikr:boolean;delayMinutes:number}):Reminder[]{
 const delay=Number.isFinite(options.delayMinutes)?Math.max(0,Math.min(30,options.delayMinutes)):defaultDhikrDelay;
 return windows.flatMap(w=>{
  const first=w.categories[0],prayerIndex=first.startsWith('prayer')?Number(first.slice(6)):undefined;
  const base={date:w.date,expires:w.end,categories:w.categories};
  const events:Reminder[]=[];
  if(options.prayer&&prayerIndex!==undefined)events.push({...base,id:w.date+':'+first+':prayer',kind:'prayer',at:w.start,prayerIndex});
  const at=w.start+(prayerIndex===undefined?0:delay*60000);
  if(options.dhikr&&at<w.end)events.push({...base,id:w.date+':'+first+':dhikr',kind:'dhikr',at,prayerIndex});
  return events;
 });
}
