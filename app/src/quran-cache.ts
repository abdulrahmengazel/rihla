import {surahs,readSurah,evictSurah} from './core/api';
const cacheName='rihla-quran-data-v1';
const url=(key:string)=>new URL('./quran-data/'+key,location.href).href;
export async function cachedQuran<T>(key:string,load:()=>Promise<T>,valid:(data:unknown)=>boolean):Promise<T>{
 if(!navigator.onLine){try{const response=await (await caches.open(cacheName)).match(url(key));if(response){const data=await response.json();if(valid(data))return data as T}}catch{}}
 try{
  const data=await load();if(!valid(data))throw Error('Invalid Quran data');
  try{const cache=await caches.open(cacheName);await cache.put(url(key),new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}}))}catch{}
  return data;
 }catch(error){
  try{const response=await (await caches.open(cacheName)).match(url(key));if(response){const data=await response.json();if(valid(data))return data as T}}catch{}
  throw error;
 }
}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const validIndex=(v:unknown)=>Array.isArray(v)&&v.length>0&&v.every(s=>object(s)&&Number.isInteger(s.number)&&typeof s.name==='string'&&Number.isInteger(s.numberOfAyahs));
const validEditions=(v:unknown)=>Array.isArray(v)&&v.length===3&&v.every(e=>object(e)&&Array.isArray(e.ayahs)&&e.ayahs.length>0&&e.ayahs.every(a=>object(a)&&Number.isInteger(a.number)&&Number(a.number)>=1&&Number(a.number)<=6236&&typeof a.text==='string'))&&v.every(e=>e.ayahs.length===v[0].ayahs.length&&e.ayahs.every((a:{number:number},i:number)=>a.number===v[0].ayahs[i].number))&&v[0].ayahs.every((a:{number:number;text:string},i:number)=>a.text.trim().length>0&&(i===0||a.number===v[0].ayahs[i-1].number+1));
export const cachedSurahs=()=>cachedQuran('index',surahs,validIndex);
export const cachedReadSurah=(n:number)=>cachedQuran('surah-'+n,()=>readSurah(n),validEditions);

export async function downloadedSurahs():Promise<number[]>{
 const cache=await caches.open(cacheName);
 const keys=await cache.keys();
 const result:number[]=[];
 for(const key of keys){const match=new URL(key.url).pathname.match(/\/quran-data\/surah-(\d+)$/);if(!match)continue;const n=Number(match[1]);if(n<1||n>114)continue;try{const response=await cache.match(key);if(response&&validEditions(await response.json()))result.push(n)}catch{}}
 return [...new Set(result)].sort((a,b)=>a-b);
}
export async function removeDownloadedSurah(n:number){
 if(!Number.isInteger(n)||n<1||n>114)throw Error('Invalid surah');
 evictSurah(n);
 await (await caches.open(cacheName)).delete(url('surah-'+n));
 const api=await caches.open('rihla-v4-api-v1');
 for(const request of await api.keys()){const u=new URL(request.url);if(u.origin==='https://api.alquran.cloud'&&u.pathname.startsWith('/v1/surah/'+n+'/editions/'))await api.delete(request)}
}
