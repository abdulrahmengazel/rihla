import {storageKeys,writeStored} from './storage';
import {adhkar} from './adhkar';
const prayerOpening=[17,18,19,20];
const prayerEnding=[2,3,4,5,21,22,23,24];
const fullPrayer=[...prayerOpening,...prayerEnding];
const prayerExtras:Record<number,number[]>={0:[25,26],3:[25]};
export const categories=[{id:'morning',title:'أذكار الصباح',indices:[11,12,13,14,6,9,10,0,21,27,28,29,30,31,32,33,34]},{id:'evening',title:'أذكار المساء',indices:[11,12,13,15,6,9,10,16,0,21,35,28,29,30,31]},{id:'daily',title:'الأذكار اليومية',indices:[1,7,8,36,37]},...['الفجر','الظهر','العصر','المغرب','العشاء'].map((name,i)=>({id:'prayer'+i,title:'أذكار صلاة '+name,indices:prayerExtras[i]?[...prayerOpening,...prayerExtras[i],...prayerEnding]:fullPrayer}))];
export const countKey=(id:string,i:number)=>id==='daily'?String(i):id+'-'+i;
export function completedCount(c:typeof categories[number],counts:Record<string,number>){return c.indices.filter(i=>Number.isFinite(counts[countKey(c.id,i)])&&counts[countKey(c.id,i)]>=adhkar[i].target).length}
export function habitProgress(counts:Record<string,number>,changedKey?:string){const values:Record<string,number>={};for(const c of categories.filter(c=>c.id==='morning'||c.id==='evening')){if(c.indices.some(i=>changedKey===undefined?Object.prototype.hasOwnProperty.call(counts,countKey(c.id,i)):countKey(c.id,i)===changedKey))values[c.id==='morning'?'w5':'w6']=Number(completedCount(c,counts)===c.indices.length)}if((changedKey===undefined||changedKey==='1')&&Number.isFinite(counts['1'])&&counts['1']>=0)values.ist=counts['1'];return values}

export const dhikrStorageKey=storageKeys.dhikr;
const validCountKeys=new Set([...Array.from({length:9},(_,i)=>String(i)),...categories.flatMap(c=>c.indices.map(i=>countKey(c.id,i)))]);
export const validCounts=(v:unknown):v is Record<string,number>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,n])=>validCountKeys.has(k)&&typeof n==='number'&&Number.isFinite(n)&&n>=0);
export function saveDhikrCounts(storage:Storage,date:string,counts:Record<string,number>){writeStored(storage,dhikrStorageKey(date),counts,validCounts,JSON.stringify);if(typeof window!=='undefined'&&storage===window.localStorage)window.dispatchEvent(new Event('rihla-reminder-input-change'))}
export function readDhikrCounts(storage:Storage,date:string):Record<string,number>{try{const raw=JSON.parse(storage.getItem(dhikrStorageKey(date))??storage.getItem('rihla-v3-dhikr-'+date)??'{}');if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};return Object.fromEntries(Object.entries(raw).filter((entry):entry is [string,number]=>validCounts(Object.fromEntries([entry]))))}catch{return {}}}
export function summarizeDhikr(storage:Storage,dates:string[]){const total=categories.reduce((n,c)=>n+c.indices.length,0)*dates.length;let completed=0,istighfar=0;for(const date of dates){const counts=readDhikrCounts(storage,date);completed+=categories.reduce((n,c)=>n+completedCount(c,counts),0);istighfar+=counts['1']??0}return {completed,total,istighfar}}

export function summarizeDhikrCategories(storage:Storage,dates:string[]){const records=dates.map(date=>readDhikrCounts(storage,date));return categories.map(c=>({id:c.id,title:c.title,completed:records.reduce((sum,counts)=>sum+completedCount(c,counts),0),total:c.indices.length*dates.length,completedDays:records.filter(counts=>completedCount(c,counts)===c.indices.length).length}))}
