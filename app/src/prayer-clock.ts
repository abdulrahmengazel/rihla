export const prayerKeys=['Fajr','Dhuhr','Asr','Maghrib','Isha'] as const;
export const validPrayerTime=(s:unknown):s is string=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d(?:$|\s)/.test(s);
function localParts(now:Date,timezone:string){return Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]))}
export function prayerDate(now:Date,timezone:string){const p=localParts(now,timezone);return [p.year,p.month,p.day].join('-')}
export function wallTime(date:string,time:string,timezone:string){
 if(!validPrayerTime(time))throw Error('Invalid prayer time');
 const wanted=Date.parse(date+'T'+time.slice(0,5)+':00Z');let instant=wanted;
 for(let i=0;i<4;i++){const p=localParts(new Date(instant),timezone);const actual=Date.parse(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':'+p.second+'Z');if(actual===wanted)return instant;instant+=wanted-actual}
 throw Error('Unresolvable local prayer time');
}
export function nextPrayer(now:Date,date:string,timezone:string,today:Record<string,string>,tomorrow?:Record<string,string>){
 if(prayerDate(now,timezone)!==date)return null;
 const entries=prayerKeys.map((key,index)=>({key,index,time:today[key].slice(0,5),at:wallTime(date,today[key],timezone)}));
 const nextDate=new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const upcoming=entries.find(p=>p.at>now.getTime());if(!upcoming&&!tomorrow)return null;
 const next=upcoming??{key:'Fajr',index:0,time:tomorrow!.Fajr.slice(0,5),at:wallTime(nextDate,tomorrow!.Fajr,timezone)};
 const remaining=Math.max(0,Math.ceil((next.at-now.getTime())/1000));return {...next,countdown:[Math.floor(remaining/3600),Math.floor(remaining%3600/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':')};
}

export function nightThird(date:string,timezone:string,maghrib:string,fajr:string){
 const tomorrow=new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const start=wallTime(date,maghrib,timezone),end=wallTime(tomorrow,fajr,timezone);
 if(end<=start)throw Error('Invalid night interval');
 const p=localParts(new Date(start+Math.floor((end-start)*2/3)),timezone);
 return {start:p.hour+':'+p.minute,end:fajr.slice(0,5)};
}
