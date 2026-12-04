import {validReadingPosition,validBookmarks} from './quran-storage';
import {validCounts} from './adhkar-progress';
import {saveAppState} from './state-storage';
import {validPrayerLocation,validMethod,validPlace} from './prayer-storage';
import {storageKeys} from './storage';
import {withStorageRollback} from './shared/storage-contract';
import {personalDuaKey,validPersonalDuas} from './personal-dua';
import {duaFavoritesKey,validDuaFavorites} from './dua-favorites';
import {readingSizeKey,validReadingSize} from './reading-settings';
import {BOOKMARK_KEY,validMushafBookmarks} from './quran/mushaf-bookmarks';
import {PAGE_KEY,MIGRATION_KEY} from './quran/mushaf-legacy-migration';
import {THEME_KEY,TAJWEED_KEY,isMushafTheme} from './quran/mushaf-theme';
import {pageNumber} from './quran/mushaf-repository';
import {parse,type State} from './core/model';
const record=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const id=(v:unknown)=>typeof v==='string'&&/^[a-zA-Z0-9_-]+$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const date=(v:unknown)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const nonnegative=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function validateState(raw:unknown):State{const s=parse(JSON.stringify(raw));if(!['light','dark'].includes(s.theme)||!date(s.start)||!s.habits.every(h=>id(h.id)&&typeof h.group==='string')||new Set(s.habits.map(h=>h.id)).size!==s.habits.length||!s.programs.every(p=>record(p)&&id(p.id)&&typeof p.name==='string'&&date(p.start)&&Number.isInteger(p.duration)&&p.duration>=0&&Array.isArray(p.ids)&&p.ids.every(i=>s.habits.some(h=>h.id===i)))||new Set(s.programs.map(p=>p.id)).size!==s.programs.length||!Object.entries(s.days).every(([k,d])=>date(k)&&record(d.values)&&Object.entries(d.values).every(([k,v])=>id(k)&&nonnegative(v))&&record(d.notes)&&Object.entries(d.notes).every(([k,v])=>id(k)&&typeof v==='string')&&nonnegative(d.read)&&d.charity.every(c=>record(c)&&typeof c.kind==='string'&&typeof c.detail==='string')))throw Error('Invalid state');return s}
export function isExtraKey(k:string):boolean{return [storageKeys.city,storageKeys.country,storageKeys.method,storageKeys.readingSize,storageKeys.prayerLocation,storageKeys.readingPosition,storageKeys.bookmarks,storageKeys.personalDuas,storageKeys.duaFavorites,BOOKMARK_KEY,PAGE_KEY,MIGRATION_KEY,THEME_KEY,TAJWEED_KEY].some(key=>key===k)||(k.startsWith(storageKeys.dhikr(''))&&date(k.slice(storageKeys.dhikr('').length)))}
export function validExtra(k:string,v:unknown):v is string{if(typeof v!=='string')return false;if(k===PAGE_KEY)return pageNumber(Number(v))&&String(Number(v))===v;if(k===MIGRATION_KEY)return v==='1';if(k===THEME_KEY)return isMushafTheme(v);if(k===TAJWEED_KEY)return v==='on'||v==='off';if(k===storageKeys.city||k===storageKeys.country)return validPlace(v);if(k===readingSizeKey)return validReadingSize(Number(v))&&String(Number(v))===v;if(k===storageKeys.method)return validMethod(v);try{const a=JSON.parse(v);if(k===BOOKMARK_KEY)return validMushafBookmarks(a);if(k===personalDuaKey)return validPersonalDuas(a);if(k===duaFavoritesKey)return validDuaFavorites(a);if(k===storageKeys.prayerLocation)return validPrayerLocation(a);if(k===storageKeys.readingPosition)return validReadingPosition(a);if(k===storageKeys.bookmarks)return validBookmarks(a);if(k.startsWith(storageKeys.dhikr(''))&&date(k.slice(storageKeys.dhikr('').length)))return validCounts(a);}catch{}return false}
export function decodeBackup(raw:unknown){if(!record(raw))throw Error('Invalid backup');if(raw.format!=='rihla-v4-backup')return {state:validateState(raw),extras:null};if(raw.version!==1||!record(raw.extras)||!Object.entries(raw.extras).every(([k,v])=>validExtra(k,v)))throw Error('Invalid extras');return {state:validateState(raw.state),extras:raw.extras as Record<string,string>}}
export function restore(storage:Storage,backup:ReturnType<typeof decodeBackup>){
 const keys:string[]=[storageKeys.appState];
 if(backup.extras){
  for(let i=0;i<storage.length;i++){const k=storage.key(i)!;if(isExtraKey(k))keys.push(k)}
  keys.push(...Object.keys(backup.extras));
 }
 withStorageRollback(storage,keys,()=>{
  if(backup.extras){
   for(const k of keys)if(k!==storageKeys.appState)storage.removeItem(k);
   for(const [k,v] of Object.entries(backup.extras))storage.setItem(k,v);
  }
  saveAppState(storage,backup.state);
 });
}
