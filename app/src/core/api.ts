import {ApiResponseError,createJsonClient} from '../shared/json-client';
// Provider-specific envelope and cache policy stay outside shared infrastructure.
export function apiTtl(url:string){
 const u=new URL(url);
 if(u.origin==='https://api.alquran.cloud')return 30*60_000;
 if(u.origin==='https://api.aladhan.com')return 5*60_000;
 return 0;
}
export function decodeApiEnvelope(body:unknown):unknown{
 if(!body||typeof body!=='object'||!('code' in body)||body.code!==200)throw new ApiResponseError();
 return 'data' in body?body.data:undefined;
}
const client=createJsonClient({decode:decodeApiEnvelope,ttl:apiTtl,maxEntries:24,timeoutMs:15000});
// Transitional compatibility: feature-level schema validators retain ownership.
// Existing consumers use different data shapes; migrate their types in A2/A3.
export async function json(url:string):Promise<any>{return client.get(url)}
export const surahs=()=>json("https://api.alquran.cloud/v1/surah");
export const readSurah=(n:number)=>json("https://api.alquran.cloud/v1/surah/"+n+"/editions/quran-uthmani,ar.muyassar,ar.alafasy");
export async function times(date:string,city:string,country:string,method:string){const [y,m,d]=date.split("-");return json("https://api.aladhan.com/v1/timingsByCity/"+d+"-"+m+"-"+y+"?"+new URLSearchParams({city,country,method}))}

export function evictSurah(n:number){client.evict(key=>key.startsWith('https://api.alquran.cloud/v1/surah/'+n+'/editions/'))}
