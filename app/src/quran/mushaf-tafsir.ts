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
export async function loadTafsir(key:string,signal?:AbortSignal,fetcher:typeof fetch=fetch){
 const response=await fetcher(tafsirUrl(key),{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Tafsir request failed: '+response.status);
 return validateTafsir(await response.json(),key);
}
