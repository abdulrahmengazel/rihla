import {test,expect} from '@playwright/test';
import {readStored,writeStored,storageKeys} from '../src/storage';
import {readQuranBookmarks,saveQuranBookmarks,saveReadingPosition} from '../src/quran-storage';
import {validExtra,restore} from '../src/backup';
import {loadPreview} from '../src/state-storage';
function memory(){const data=new Map<string,string>();return {get length(){return data.size},key:(i:number)=>[...data.keys()][i]??null,getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)},removeItem:(k:string)=>{data.delete(k)},clear:()=>data.clear()} satisfies Storage}
test('invalid JSON falls back and invalid writes preserve previous value',()=>{const s=memory();const valid=(v:unknown):v is number=>typeof v==='number'&&v>=0;s.setItem('n','{');expect(readStored(s,'n',JSON.parse,valid,0)).toBe(0);writeStored(s,'n',5,valid,JSON.stringify);expect(()=>writeStored(s,'n',-1,valid,JSON.stringify)).toThrow();expect(s.getItem('n')).toBe('5')});
test('Quran storage and backup share validation',()=>{const s=memory();s.setItem(storageKeys.bookmarks,'["1","1","9999"]');expect(readQuranBookmarks(s)).toEqual(['1']);saveQuranBookmarks(s,['1']);expect(validExtra(storageKeys.bookmarks,s.getItem(storageKeys.bookmarks))).toBe(true);expect(validExtra(storageKeys.bookmarks,'["9999"]')).toBe(false);expect(()=>saveReadingPosition(s,{surah:115,ayah:1})).toThrow()});
test('failed restore rolls back extras',()=>{const s=memory();const state=loadPreview(s);s.setItem(storageKeys.bookmarks,'["1"]');const original=s.setItem;s.setItem=(k,v)=>{if(k===storageKeys.appState)throw Error('quota');original(k,v)};expect(()=>restore(s,{state,extras:{[storageKeys.bookmarks]:'["2"]'}})).toThrow('restore-failed');expect(s.getItem(storageKeys.bookmarks)).toBe('["1"]')});

test('full restore clears corrupt owned extras but preserves unrelated keys',()=>{const s=memory();const state=loadPreview(s);s.setItem(storageKeys.bookmarks,'{broken');s.setItem('unrelated','keep');restore(s,{state,extras:{}});expect(s.getItem(storageKeys.bookmarks)).toBeNull();expect(s.getItem('unrelated')).toBe('keep')});
