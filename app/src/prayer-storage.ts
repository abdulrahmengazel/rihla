import {storageKeys,readStored,writeStored} from './storage';
export type PrayerLocation={city:string;country:string;method:string}|{latitude:number;longitude:number;method:string};
export const prayerMethods=[{id:'13',label:'رئاسة الشؤون الدينية التركية'},{id:'3',label:'رابطة العالم الإسلامي'},{id:'4',label:'أم القرى'},{id:'5',label:'الهيئة المصرية العامة للمساحة'},{id:'2',label:'الجمعية الإسلامية لأمريكا الشمالية (ISNA)'},{id:'1',label:'جامعة العلوم الإسلامية، كراتشي'},{id:'8',label:'دبي'},{id:'9',label:'الكويت'},{id:'10',label:'قطر'}] as const;
export const validMethod=(v:unknown):v is string=>typeof v==='string'&&prayerMethods.some(m=>m.id===v);
export const validPlace=(v:unknown):v is string=>typeof v==='string'&&v.length<=200;
export function validPrayerLocation(v:unknown):v is PrayerLocation{
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==3)return false;
 const p=v as Record<string,unknown>;
 return validMethod(p.method)&&((validPlace(p.city)&&!!p.city.trim()&&validPlace(p.country)&&!!p.country.trim())||(typeof p.latitude==='number'&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&typeof p.longitude==='number'&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180));
}
export function readPrayerField(storage:Storage,field:'city'|'country'|'method'){
 const valid=field==='method'?validMethod:validPlace;
 return readStored(storage,storageKeys[field],String,valid,readStored(storage,'rihla-'+field,String,valid,field==='method'?'13':''));
}
export function readPrayerLocation(storage:Storage):PrayerLocation|null{
 const saved=readStored<PrayerLocation|null>(storage,storageKeys.prayerLocation,JSON.parse,validPrayerLocation,null);
 if(saved)return saved;
 const candidate={city:readPrayerField(storage,'city'),country:readPrayerField(storage,'country'),method:readPrayerField(storage,'method')};
 return validPrayerLocation(candidate)?candidate:null;
}
export function savePrayerLocation(storage:Storage,value:PrayerLocation){writeStored(storage,storageKeys.prayerLocation,value,validPrayerLocation,JSON.stringify);if(typeof window!=='undefined'&&storage===window.localStorage)window.dispatchEvent(new Event('rihla-reminder-input-change'))}
export function savePrayerField(storage:Storage,field:'city'|'country'|'method',value:string){writeStored(storage,storageKeys[field],value,field==='method'?validMethod:validPlace,String)}
