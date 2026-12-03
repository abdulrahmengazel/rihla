// Generated from QCF4 index.json and verses.json at 5130511027e769f0a8f4eeb7f00f46bde3788d60.
// Each canonical verse occurs once, in source verse order. Page assignment uses the source verse index.
export const SURAH_VERSE_COUNTS:readonly number[]=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const pageCounts:readonly number[]=[7,5,11,8,5,8,11,9,4,8,7,7,5,5,8,4,7,7,7,8,7,4,8,10,6,7,5,5,4,6,6,8,5,4,5,6,3,4,8,3,4,4,3,5,5,5,7,1,4,9,6,7,7,8,8,7,9,9,7,6,8,9,8,7,6,11,8,8,5,4,8,8,7,6,8,6,6,5,3,5,4,3,7,4,7,7,8,6,9,5,7,5,3,7,4,8,8,6,7,6,7,7,8,8,5,3,3,4,4,4,6,8,5,5,4,5,7,7,6,7,6,7,5,8,5,5,7,8,10,9,8,9,8,7,9,5,8,9,4,7,9,8,6,6,7,5,4,5,6,8,11,11,8,7,6,8,6,10,6,8,6,8,9,16,10,7,6,6,6,4,4,7,8,9,8,11,8,8,9,8,7,5,7,9,8,6,6,7,7,6,5,5,4,7,7,7,7,4,7,7,7,6,7,5,6,5,7,6,8,6,5,8,9,11,8,9,8,10,9,9,8,7,7,9,9,8,8,9,9,10,7,9,11,9,10,10,8,8,7,6,9,11,6,9,8,9,8,8,5,8,5,10,6,8,6,5,8,6,9,9,10,15,16,20,19,20,15,8,12,8,8,12,10,8,7,8,6,9,8,8,10,7,10,10,11,11,9,8,9,11,10,8,11,11,5,7,7,11,8,8,13,9,14,13,11,14,13,13,13,12,19,15,25,14,13,12,11,11,15,12,10,10,14,11,9,13,15,9,9,11,11,5,10,8,7,8,8,9,9,8,6,17,10,15,17,15,15,15,14,10,10,7,4,5,7,10,5,3,5,9,9,12,11,12,12,10,19,20,21,23,28,25,23,24,23,21,13,9,13,9,11,8,13,12,10,8,8,7,7,8,7,9,11,7,7,10,8,9,7,8,7,7,11,11,10,9,8,9,9,10,11,8,9,6,11,9,10,6,9,7,8,5,8,7,4,8,11,7,7,8,9,8,9,9,8,7,12,8,6,13,15,13,14,16,13,24,27,25,26,24,27,29,16,10,16,19,22,10,5,11,10,9,7,9,11,7,8,9,9,8,7,9,9,8,11,8,11,9,9,9,8,8,10,5,7,9,13,7,12,12,11,14,13,13,16,18,21,20,13,9,10,10,9,6,8,7,11,8,10,9,9,6,8,5,5,7,7,15,20,16,24,21,23,17,18,26,18,24,21,22,24,23,28,25,34,26,23,8,7,6,5,6,5,10,4,6,7,8,5,6,7,9,8,7,7,9,9,5,7,7,5,12,14,20,26,18,27,27,30,14,18,13,15,19,19,29,28,26,20,25,31,30,26,30,40,31,23,29,27,23,27,31,26,26,26,25,26,17,16,25,17,14,14,15];
export type Track={key:string;page:number};
export const tracks:readonly Track[]=(()=>{const all=SURAH_VERSE_COUNTS.flatMap((n,s)=>Array.from({length:n},(_,a)=>(s+1)+':'+(a+1)));let i=0;return pageCounts.flatMap((n,p)=>all.slice(i,i+=n).map(key=>({key,page:p+1})))})();
const byKey=new Map(tracks.map((t,i)=>[t.key,i]));
const byPage=new Map<number,Track[]>();for(const track of tracks){const group=byPage.get(track.page)??[];group.push(track);byPage.set(track.page,group)}
export function pageTracks(page:number):readonly Track[]{return byPage.get(page)??[]}
export function trackFor(key:string):Track|undefined{const i=byKey.get(key);return i===undefined?undefined:tracks[i]}
export const AUDIO_BASE='https://everyayah.com/data/Minshawy_Teacher_128kbps/';
export function recitationUrl(key:string){if(!byKey.has(key))throw new RangeError('Unknown Quran verse');return AUDIO_BASE+key.split(':').map(x=>x.padStart(3,'0')).join('')+'.mp3'}
export type RepeatMode='none'|'verse'|'page'|'surah';
export type PlaybackScope='continuous'|'page'|'verse'|'surah'|'surah-tail';
export type PlaybackRange={first:number;last:number};
export function surahFor(key:string){return Number(key.split(':')[0])}
export function surahTracks(surah:number):readonly Track[]{
 const i=byKey.get(surah+':1'),count=SURAH_VERSE_COUNTS[surah-1];
 return i===undefined||!count?[]:tracks.slice(i,i+count);
}
export function playbackRange(track:Track,scope:PlaybackScope):PlaybackRange|undefined{
 const i=byKey.get(track.key);if(i===undefined||tracks[i].page!==track.page)return;
 const group=scope==='page'?pageTracks(track.page):scope==='surah'||scope==='surah-tail'?surahTracks(surahFor(track.key)):undefined;
 if(scope==='continuous')return {first:i,last:tracks.length-1};
 if(scope==='verse')return {first:i,last:i};
 if(!group?.length)return;
 return {first:scope==='surah-tail'?i:byKey.get(group[0].key)!,last:byKey.get(group.at(-1)!.key)!};
}
export function nextTrack(track:Track,mode:RepeatMode,range?:PlaybackRange):Track|undefined{
 const i=byKey.get(track.key);if(i===undefined||tracks[i].page!==track.page)return;
 const first=range?.first??0,last=range?.last??tracks.length-1;
 if(i<first||i>last)return;
 if(mode==='verse')return tracks[i];
 if(mode==='page'||mode==='surah'){
  const group=mode==='page'?pageTracks(track.page):surahTracks(surahFor(track.key));
  const start=Math.max(first,byKey.get(group[0].key)!);
  const end=Math.min(last,byKey.get(group.at(-1)!.key)!);
  return tracks[i>=end?start:i+1];
 }
 return i<last?tracks[i+1]:undefined;
}
