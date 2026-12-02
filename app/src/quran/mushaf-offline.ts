import {loadMushafPage,pageNumber,requiredFonts,pageVerseKeys} from './mushaf-repository';
import {downloadMushafFont} from './mushaf-fonts';
import {loadTafsir} from './mushaf-tafsir';
import {recitationUrl} from './mushaf-audio-data';
import {AUDIO_CACHE,cached,saveResource,dropResource,fetchResource} from './mushaf-cache';
export type DownloadOptions={audio:boolean;tafsir:boolean};
export type DownloadProgress={done:number;total:number;page:number;phase:'page'|'fonts'|'tafsir'|'audio'};
export const AUDIO_HINT='rihla-mushaf-audio-cached';
export function mayHaveAudio(){try{return localStorage.getItem(AUDIO_HINT)==='1'||!navigator.onLine}catch{return !navigator.onLine}}
export function clearAudioHint(){try{localStorage.removeItem(AUDIO_HINT)}catch{}}
async function validAudio(response:Response){const type=response.headers.get('content-type')??'';if(!/^(audio\/(mpeg|mp3|x-mpeg)|application\/octet-stream)(;|$)/i.test(type))throw Error('Unexpected audio type');const blob=await response.blob();const bytes=new Uint8Array(await blob.slice(0,3).arrayBuffer());if(blob.size<128||!(bytes[0]===73&&bytes[1]===68&&bytes[2]===51||bytes[0]===255&&(bytes[1]&224)===224))throw Error('Invalid MP3 data');return blob}
export async function cachedAudio(key:string){const url=recitationUrl(key),hit=await cached(AUDIO_CACHE,url);if(hit){try{return await validAudio(hit)}catch{await dropResource(AUDIO_CACHE,url)}}return undefined}
export async function downloadAudio(key:string,signal?:AbortSignal){signal?.throwIfAborted();if(await cachedAudio(key))return;const url=recitationUrl(key),response=await fetchResource(url,signal,60000);await validAudio(response.clone());signal?.throwIfAborted();await saveResource(AUDIO_CACHE,url,response);try{localStorage.setItem(AUDIO_HINT,'1')}catch{}}
export async function downloadMushafRange(from:number,to:number,options:DownloadOptions,progress:(p:DownloadProgress)=>void,signal:AbortSignal){
 if(!pageNumber(from)||!pageNumber(to)||from>to)throw new RangeError('Invalid download range');
 const total=to-from+1;let done=0;const fonts=new Set<string>(),verses=new Set<string>();
 for(let page=from;page<=to;page++){
  signal.throwIfAborted();progress({done,total,page,phase:'page'});const data=await loadMushafPage(page,fetch,true,signal);
  progress({done,total,page,phase:'fonts'});for(const name of requiredFonts(data))if(!fonts.has(name)){await downloadMushafFont(name,signal);fonts.add(name)}
  for(const key of pageVerseKeys(data)){signal.throwIfAborted();if(verses.has(key))continue;
   if(options.tafsir){progress({done,total,page,phase:'tafsir'});await loadTafsir(key,signal,fetch,true)}
   if(options.audio){progress({done,total,page,phase:'audio'});await downloadAudio(key,signal)}
   verses.add(key);
  }
  done++;progress({done,total,page,phase:'page'});
 }
}
