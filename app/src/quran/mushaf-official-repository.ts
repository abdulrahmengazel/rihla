import {qfEndpoint} from './mushaf-public-config';
import {validateOfficialVerseSequence} from './mushaf-official-validation';
import {SURAH_VERSE_COUNTS} from './mushaf-audio-data';
export type OfficialWord={key:string;position:number;line:number;kind:'word'|'end';text:string;codes:number[]};
export type OfficialPage={source:'quran-foundation';mushaf:19;page:number;words:OfficialWord[]};
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const integer=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=min&&x<=max;
const glyph=(x:unknown)=>integer(x,0xe000,0xf8ff)||integer(x,0xfb50,0xfdff)||integer(x,0xfe70,0xfeff);
export function parseOfficialPage(value:unknown,page:number):OfficialPage{
 if(!integer(page,1,604)||!record(value)||value.source!=='quran-foundation'||value.mushaf!==19||value.page!==page||!Array.isArray(value.words)||!value.words.length)throw Error('Invalid official page');
 const words:OfficialWord[]=[];let lastLine=0;
 for(const w of value.words){
  if(!record(w)||typeof w.key!=='string'||!integer(w.position,1,300)||!integer(w.line,1,page<=2?8:15)||w.line<lastLine||(w.kind!=='word'&&w.kind!=='end')||typeof w.text!=='string'||!w.text.trim()||!Array.isArray(w.codes))throw Error('Invalid official word');
  if(w.kind==='end'?w.codes.length!==0:(!w.codes.length||w.codes.length>32||!w.codes.every(glyph)))throw Error('Invalid official glyph');
  lastLine=w.line;words.push({key:w.key,position:w.position,line:w.line,kind:w.kind,text:w.text,codes:[...w.codes]});
 }
 validateOfficialVerseSequence(words,SURAH_VERSE_COUNTS);
 return {source:'quran-foundation',mushaf:19,page,words};
}
export async function fetchOfficialPage(page:number,signal?:AbortSignal,fetcher:typeof fetch=fetch):Promise<OfficialPage>{
 if(!integer(page,1,604))throw RangeError('Invalid official page number');
 const timeout=AbortSignal.timeout(20000);
 const response=await fetcher(qfEndpoint('/api/mushaf/'+page),{cache:'no-store',credentials:'same-origin',signal:signal?AbortSignal.any([signal,timeout]):timeout});
 if(!response.ok)throw Error('Official Mushaf: API HTTP '+response.status);
 if(response.redirected||!response.headers.get('content-type')?.includes('application/json'))throw Error('Official Mushaf: API response not JSON');
 const result=parseOfficialPage(await response.json(),page);
 signal?.throwIfAborted();return result;
}
