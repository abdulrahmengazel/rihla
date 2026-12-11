export type Habit={id:string;name:string;type:"check"|"count";target:number;group:string};
export type Day={values:Record<string,number>;notes:Record<string,string>;charity:{kind:string;detail:string}[];read:number};
export type QuranGoal={id:string;start:string;duration:number;target:number;unit:"pages"|"parts"|"minutes";stoppedOn?:string;readings:Record<string,number>};
export type State={version:2;theme:string;start:string;habits:Habit[];programs:{id:string;name:string;start:string;duration:number;ids:string[];paused?:boolean}[];quranGoals?:QuranGoal[];days:Record<string,Day>};
export const key="rihla-v2";
export const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export function shift(s:string,n:number){const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return dateKey(d)}
export const empty=():Day=>({values:{},notes:{},charity:[],read:0});
export const prayers=["الفجر","الظهر","العصر","المغرب","العشاء"];
export function suggestedRizqProgram(date:string):State["programs"][number]{return {id:"rizq",name:"أسباب الرزق",start:date,duration:0,ids:["w0","w1","w2","w3","w4","ist","good","dua","effort"]}}
export function fresh():State{return {version:2,theme:"light",start:dateKey(),habits:[...prayers.concat(["أذكار الصباح","أذكار المساء","الوتر","قيام الليل"]).map((name,i):Habit=>({id:"w"+i,name,type:"check",target:1,group:i<5?"prayer":"other"})),{id:"ist",name:"الاستغفار",type:"count",target:100,group:"dhikr"},{id:"good",name:"عمل خير",type:"count",target:1,group:"charity"},{id:"dua",name:"الدعاء",type:"check",target:1,group:"other"},{id:"effort",name:"السعي والأخذ بالأسباب",type:"check",target:1,group:"other"}],programs:[],quranGoals:[],days:{}}}
export const programActive=(p:State['programs'][number],date:string)=>!p.paused&&p.start<=date&&(p.duration===0||date<shift(p.start,p.duration));
export function parse(raw:string|null):State{if(!raw)return fresh();const s=JSON.parse(raw);if(s.version!==2||!Array.isArray(s.habits)||!Array.isArray(s.programs)||!s.days||typeof s.days!=="object"||Array.isArray(s.days)||typeof s.start!=="string"||!s.habits.every((h:Habit)=>typeof h.id==="string"&&typeof h.name==="string"&&["check","count"].includes(h.type)&&Number.isFinite(h.target)&&h.target>0)||!s.programs.every((p:State['programs'][number])=>p&&(p.paused===undefined||typeof p.paused==='boolean'))||!validQuranGoals(s.quranGoals)||!Object.values(s.days).every((d:any)=>d&&d.values&&d.notes&&Array.isArray(d.charity)&&Number.isFinite(d.read)))throw Error("Invalid V2 data");return s}
function validQuranGoals(goals:unknown):boolean{
 if(goals===undefined)return true;
 const validDate=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 return Array.isArray(goals)&&goals.every(g=>g&&typeof g.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(g.id)&&validDate(g.start)&&Number.isInteger(g.duration)&&g.duration>=0&&g.duration<=3650&&Number.isFinite(g.target)&&g.target>0&&['pages','parts','minutes'].includes(g.unit)&&(g.stoppedOn===undefined||(validDate(g.stoppedOn)&&g.stoppedOn>=g.start))&&g.readings&&typeof g.readings==='object'&&!Array.isArray(g.readings)&&Object.entries(g.readings).every(([d,n])=>validDate(d)&&typeof n==='number'&&Number.isFinite(n)&&n>=0))&&new Set(goals.map(g=>g.id)).size===goals.length;
}
export function update(s:State,date:string,fn:(d:Day)=>Day):State{return {...s,days:{...s.days,[date]:fn(s.days[date]??empty())}}}
export function completion(s:State,date:string){return s.habits.length?s.habits.reduce((n,h)=>n+Math.min(1,Math.max(0,(s.days[date]?.values[h.id]??0)/h.target)),0)/s.habits.length:0}
export function lastThird(maghrib:string,fajr:string){const minutes=(t:string)=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw Error("Invalid time");const [h,m]=t.split(":").map(Number);return h*60+m};const a=minutes(maghrib),b=minutes(fajr);const night=(b-a+1440)%1440;if(!night)throw Error("Invalid night");const t=Math.round(a+night*2/3)%1440;return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0")}
