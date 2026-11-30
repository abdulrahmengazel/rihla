import {storageKeys,readStored,writeStored} from './storage';
export type ReadingPosition={surah:number;ayah:number};
export function validReadingPosition(v:unknown):v is ReadingPosition{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==2)return false;const p=v as ReadingPosition;return Number.isInteger(p.surah)&&p.surah>=1&&p.surah<=114&&Number.isInteger(p.ayah)&&p.ayah>=1&&p.ayah<=286}
const validBookmark=(v:unknown):v is string=>typeof v==='string'&&/^\d+$/.test(v)&&Number(v)>=1&&Number(v)<=6236;
export const validBookmarks=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(validBookmark);
export function readReadingPosition(storage:Storage){return readStored<ReadingPosition|null>(storage,storageKeys.readingPosition,JSON.parse,validReadingPosition,null)}
export function saveReadingPosition(storage:Storage,p:ReadingPosition){writeStored(storage,storageKeys.readingPosition,p,validReadingPosition,JSON.stringify)}
export function readQuranBookmarks(storage:Storage){return readStored(storage,storageKeys.bookmarks,raw=>{const v=JSON.parse(raw);return Array.isArray(v)?[...new Set(v.filter(validBookmark))]:v},validBookmarks,[])}
export function saveQuranBookmarks(storage:Storage,ids:string[]){writeStored(storage,storageKeys.bookmarks,ids,validBookmarks,JSON.stringify)}
