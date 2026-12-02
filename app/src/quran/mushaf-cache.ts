import {QCF4_REVISION} from './mushaf-source';
export const PAGE_CACHE='rihla-mushaf-qcf4-'+QCF4_REVISION.slice(0,12);
export const FONT_CACHE='rihla-mushaf-fonts-'+QCF4_REVISION.slice(0,12);
export const TAFSIR_CACHE='rihla-mushaf-tafsir-muyassar-v1';
export const AUDIO_CACHE='rihla-mushaf-minshawy-teacher-v1';
const stores=[PAGE_CACHE,FONT_CACHE,TAFSIR_CACHE,AUDIO_CACHE] as const;
export async function cached(name:string,url:string):Promise<Response|undefined>{try{return await (await caches.open(name)).match(url)}catch{return undefined}}
export async function saveResource(name:string,url:string,response:Response){await (await caches.open(name)).put(url,response)}
export async function dropResource(name:string,url:string){try{await (await caches.open(name)).delete(url)}catch{}}
export async function storageSummary(){return Promise.all(stores.map(async name=>{const store=await caches.open(name);return (await store.keys()).length}))}
export async function clearMushafContent(){for(const name of stores)await caches.delete(name)}
export function requestSignal(signal?:AbortSignal,timeout=15000){return signal?AbortSignal.any([signal,AbortSignal.timeout(timeout)]):AbortSignal.timeout(timeout)}
export async function fetchResource(url:string,signal?:AbortSignal,timeout=15000){const response=await fetch(url,{signal:requestSignal(signal,timeout)});if(!response.ok||response.type==='opaque')throw Error('Resource unavailable: '+response.status);return response}
