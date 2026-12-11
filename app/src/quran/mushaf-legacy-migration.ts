import {readQuranBookmarks,readReadingPosition} from '../quran-storage';
import {tracks,trackFor} from './mushaf-audio-data';
import {readMushafBookmarks,writeMushafBookmarks} from './mushaf-bookmarks';
export const PAGE_KEY='rihla-mushaf-preview-page';
export const MIGRATION_KEY='rihla-mushaf-legacy-migrated-v1';
// Copy old data once; preserve original keys for backup and rollback.
export function migrateLegacyReaderData(storage:Storage){
 if(storage.getItem(MIGRATION_KEY)==='1')return;
 const old=readQuranBookmarks(storage).flatMap(id=>{const t=tracks[Number(id)-1];return t?[t.key]:[]});
 if(old.length)writeMushafBookmarks(storage,[...readMushafBookmarks(storage),...old]);
 const position=readReadingPosition(storage);
 const page=Number(storage.getItem(PAGE_KEY));
 if(!Number.isInteger(page)||page<1||page>604){
  const target=position&&trackFor(position.surah+':'+position.ayah);
  if(target)storage.setItem(PAGE_KEY,String(target.page));
 }
 storage.setItem(MIGRATION_KEY,'1');
}
