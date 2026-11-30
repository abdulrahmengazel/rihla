import {test,expect} from '@playwright/test';
import {decodeBackup,restore,validExtra} from '../src/backup';
import {parse} from '../../v3/src/model';
test('session counters survive backup restoration',()=>{
 const key='rihla-v4-dhikr-2026-11-30';
 const value=JSON.stringify({'morning-11':3,'evening-11':1,'prayer0-2':33,'prayer1-2':2,'evening-16':3});
 expect(validExtra(key,value)).toBe(true);
 expect(validExtra(key,JSON.stringify({'prayer5-2':1}))).toBe(false);
 expect(validExtra(key,JSON.stringify({'morning-11':-1}))).toBe(false);
 const backup=decodeBackup({format:'rihla-v4-backup',version:1,state:parse(null),extras:{[key]:value}});
 const map=new Map<string,string>();
 const storage={get length(){return map.size},key:(i:number)=>[...map.keys()][i]??null,getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)},removeItem:(k:string)=>{map.delete(k)},clear:()=>map.clear()} as Storage;
 restore(storage,backup);
 expect(storage.getItem(key)).toBe(value);
});
