import {trackFor} from './mushaf-audio-data';
import {mushafIndex} from './mushaf-index';
export const BOOKMARK_KEY='rihla-mushaf-preview-bookmarks-v1';
type ReaderStorage=Pick<Storage,'getItem'|'setItem'>;
export function validMushafBookmarks(value:unknown):value is string[]{return Array.isArray(value)&&value.every(key=>typeof key==='string'&&!!trackFor(key))&&new Set(value).size===value.length}
export function readMushafBookmarks(storage:ReaderStorage):string[]{
 try{const data:unknown=JSON.parse(storage.getItem(BOOKMARK_KEY)??'[]');return Array.isArray(data)?[...new Set(data.filter((key):key is string=>typeof key==='string'&&!!trackFor(key)))]:[]}catch{return []}
}
export function writeMushafBookmarks(storage:ReaderStorage,keys:readonly string[]){
 if(keys.some(key=>!trackFor(key)))throw new RangeError('Invalid bookmark');
 storage.setItem(BOOKMARK_KEY,JSON.stringify([...new Set(keys)]));
}
export function verseLabel(key:string){const [s,a]=key.split(':').map(Number);return (mushafIndex.surah[s-1]?.name??'')+' · الآية '+a}
