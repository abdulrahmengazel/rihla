export type PersonalDua={id:string;title:string;text:string};
export const personalDuaKey='rihla-v4-personal-duas';
export function validPersonalDuas(v:unknown):v is PersonalDua[]{return Array.isArray(v)&&v.every(d=>d&&typeof d==='object'&&Object.keys(d).length===3&&typeof d.id==='string'&&/^p-[a-f0-9-]{36}$/.test(d.id)&&typeof d.title==='string'&&d.title.trim().length>0&&d.title.length<=120&&typeof d.text==='string'&&d.text.trim().length>0&&d.text.length<=5000)&&new Set(v.map(d=>d.id)).size===v.length}
export function readPersonalDuas(storage:Storage):PersonalDua[]{try{const v=JSON.parse(storage.getItem(personalDuaKey)??'[]');return validPersonalDuas(v)?v:[]}catch{return []}}
export function savePersonalDuas(storage:Storage,v:PersonalDua[]){if(!validPersonalDuas(v))throw Error('Invalid personal duas');storage.setItem(personalDuaKey,JSON.stringify(v))}
