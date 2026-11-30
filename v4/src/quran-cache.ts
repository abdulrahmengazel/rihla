import {surahs,readSurah} from '../../v3/src/api';
const cacheName='rihla-quran-data-v1';
const url=(key:string)=>new URL('./quran-data/'+key,location.href).href;
export async function cachedQuran<T>(key:string,load:()=>Promise<T>,valid:(data:unknown)=>boolean):Promise<T>{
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
const validEditions=(v:unknown)=>Array.isArray(v)&&v.length===3&&v.every(e=>object(e)&&Array.isArray(e.ayahs)&&e.ayahs.length>0&&e.ayahs.every(a=>object(a)&&Number.isInteger(a.number)&&typeof a.text==='string'));
export const cachedSurahs=()=>cachedQuran('index',surahs,validIndex);
export const cachedReadSurah=(n:number)=>cachedQuran('surah-'+n,()=>readSurah(n),validEditions);
