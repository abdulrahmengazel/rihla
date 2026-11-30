export const prayerKeys=['Fajr','Dhuhr','Asr','Maghrib','Isha'] as const;
export function nextPrayer(now:Date,date:string,timezone:string,today:Record<string,string>,tomorrow:Record<string,string>){
const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
if([parts.year,parts.month,parts.day].join('-')!==date)return null;
const seconds=(s:string)=>{const m=/^([01]\d|2[0-3]):([0-5]\d)/.exec(s);if(!m)throw Error('Invalid prayer time');return +m[1]*3600+ +m[2]*60};
const current=+parts.hour*3600+ +parts.minute*60+ +parts.second;
const entries=prayerKeys.map((key,index)=>({key,index,time:today[key].slice(0,5),at:seconds(today[key])}));const next=entries.find(p=>p.at>current)??{key:'Fajr',index:0,time:tomorrow.Fajr.slice(0,5),at:86400+seconds(tomorrow.Fajr)};
const remaining=next.at-current;return {...next,countdown:[Math.floor(remaining/3600),Math.floor(remaining%3600/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':')};
}
