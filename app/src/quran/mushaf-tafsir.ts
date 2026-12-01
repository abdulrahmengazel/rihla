import {TAFSIR_CACHE,cached,saveResource,dropResource,requestSignal} from './mushaf-cache';
import {trackFor} from './mushaf-audio-data';
export const TAFSIR_EDITION='ar.muyassar';
const base='https://api.alquran.cloud/v1/ayah/';
export function tafsirUrl(key:string){if(!trackFor(key))throw new RangeError('Invalid verse');return base+key+'/'+TAFSIR_EDITION}
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
export function validateTafsir(value:unknown,key:string):string{
 const [s,a]=key.split(':').map(Number);
 if(!trackFor(key)||!object(value)||value.code!==200||!object(value.data))throw Error('Invalid tafsir response');
 const data=value.data;
 if(!object(data.surah)||data.surah.number!==s||data.numberInSurah!==a||!object(data.edition)||data.edition.identifier!==TAFSIR_EDITION||typeof data.text!=='string'||!data.text.trim())throw Error('Tafsir verse or edition mismatch');
 return data.text;
}
export async function loadTafsir(key:string,signal?:AbortSignal,fetcher:typeof fetch=fetch,persist=false){
 signal?.throwIfAborted();const url=tafsirUrl(key);const hit=await cached(TAFSIR_CACHE,url);if(hit){try{return validateTafsir(await hit.json(),key)}catch{await dropResource(TAFSIR_CACHE,url)}}
 const response=await fetcher(url,{signal:requestSignal(signal)});
 if(!response.ok)throw Error('Tafsir request failed: '+response.status);
 const data:unknown=await response.json();const text=validateTafsir(data,key);signal?.throwIfAborted();if(persist)await saveResource(TAFSIR_CACHE,url,new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}}));return text;
}
