// Experimental QCF4 provider. Source: MohamadHajjRabee/quran-qcf4.
// JSON: MIT; fonts are subject to separate terms. No font files are bundled.
import {PAGE_CACHE,requestSignal} from './mushaf-cache';
import {QCF4_REVISION,QCF4_REPOSITORY} from './mushaf-source';
export const PAGE_COUNT=604;
const base='https://raw.githubusercontent.com/'+QCF4_REPOSITORY+'/'+QCF4_REVISION;
export type WordType='word'|'end'|'surah_header'|'bismillah'|'quarter';
export type MushafWord={code:number;char:string;font:string;text:string;type:WordType;verse_key?:string;position?:number;sura?:number};
export type MushafLine={line:number;words:MushafWord[]};
export type MushafSurah={id:number;name:string;name_arabic:string;verse_start:number;verse_end:number};
export type MushafPage={page:number;font:string;surahs:MushafSurah[];lines:MushafLine[]};
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const integer=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=min&&x<=max;
const nonempty=(x:unknown):x is string=>typeof x==='string'&&x.trim().length>0;
const hafs=(x:unknown):x is string=>typeof x==='string'&&/^QCF4_Hafs_(?:0[1-9]|[1-3][0-9]|4[0-7])$/.test(x);
export const isFont=(x:unknown):x is string=>x==='QCF4_QBSML'||hafs(x);
export function pageNumber(x:unknown):x is number{return integer(x,1,PAGE_COUNT)}
export function verseKey(x:unknown):x is string{if(typeof x!=='string'||!/^\d{1,3}:\d{1,3}$/.test(x))return false;const [s,a]=x.split(':').map(Number);return integer(s,1,114)&&integer(a,1,286)&&x===s+':'+a}
function surah(x:unknown):x is MushafSurah{return record(x)&&integer(x.id,1,114)&&nonempty(x.name)&&nonempty(x.name_arabic)&&integer(x.verse_start,1,286)&&integer(x.verse_end,x.verse_start,286)}
function word(x:unknown):x is MushafWord{
 if(!record(x)||!integer(x.code,0xe000,0xf8ff)||x.char!==String.fromCodePoint(x.code)||!isFont(x.font)||!nonempty(x.text))return false;
 if(x.type==='word'||x.type==='end')return hafs(x.font)&&verseKey(x.verse_key)&&integer(x.position,1,300);
 if(x.type==='surah_header'||x.type==='bismillah')return integer(x.sura,1,114);
 return x.type==='quarter';
}
export function validatePage(value:unknown,expected:number):value is MushafPage{
 if(!pageNumber(expected)||!record(value)||value.page!==expected||!hafs(value.font)||!Array.isArray(value.surahs)||!value.surahs.length||!value.surahs.every(surah)||!Array.isArray(value.lines)||value.lines.length!==(expected<=2?8:15))return false;
 const ranges=new Map(value.surahs.map(s=>[s.id,s]));if(ranges.size!==value.surahs.length)return false;
 const seen=new Map<string,{position:number;ended:boolean}>();
 for(const [i,line] of value.lines.entries()){
  if(!record(line)||line.line!==i+1||!Array.isArray(line.words)||!line.words.length||!line.words.every(word))return false;
  for(const w of line.words){
   if(w.type!=='word'&&w.type!=='end')continue;
   const key=w.verse_key!,pos=w.position!,[s,a]=key.split(':').map(Number),range=ranges.get(s),prev=seen.get(key);
   if(!range||a<range.verse_start||a>range.verse_end||w.font!==value.font||prev?.ended||(prev&&pos!==prev.position+1))return false;
   seen.set(key,{position:pos,ended:w.type==='end'});
  }
 }
 return seen.size>0;
}
export const pageUrl=(page:number)=>{if(!pageNumber(page))throw new RangeError('Invalid Mushaf page');return base+'/pages/'+String(page).padStart(3,'0')+'.json'};
export function requiredFonts(page:MushafPage){return [...new Set(page.lines.flatMap(l=>l.words.map(w=>w.font)))]}
export function pageVerseKeys(page:MushafPage){return [...new Set(page.lines.flatMap(l=>l.words.flatMap(w=>w.verse_key?[w.verse_key]:[])))]}
const cacheName=PAGE_CACHE;
// Cache validated JSON only. Never substitute a different page on failure.
export async function loadMushafPage(page:number,fetcher:typeof fetch=fetch,strict=false,signal?:AbortSignal):Promise<MushafPage>{
 signal?.throwIfAborted();
 const url=pageUrl(page);
 const cache=typeof caches==='undefined'?null:await caches.open(cacheName).catch(()=>null);
 if(strict&&!cache)throw Error('Local storage unavailable');
 try{const hit=await cache?.match(url);if(hit){const value:unknown=await hit.json();if(validatePage(value,page))return value;await cache?.delete(url)}}catch{}
 const response=await fetcher(url,{signal:requestSignal(signal)});
 if(!response.ok)throw new Error('Mushaf request failed: '+response.status);
 const value:unknown=await response.json();
 if(!validatePage(value,page))throw new Error('Invalid Mushaf page data: '+page);
 signal?.throwIfAborted();
 try{await cache?.put(url,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}))}catch(error){if(strict)throw error}
 return value;
}
