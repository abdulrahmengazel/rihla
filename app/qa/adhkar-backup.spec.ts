import {test,expect} from '@playwright/test';
import {decodeBackup,restore,validExtra} from '../src/backup';
import {parse} from '../src/core/model';
test('session counters survive backup restoration',()=>{
 const key='rihla-v4-dhikr-2026-11-30';
 const value=JSON.stringify({'morning-11':3,'morning-21':1,'morning-34':10,'prayer2-17':3,'prayer2-24':1,'evening-11':1,'prayer0-2':33,'prayer0-17':3,'prayer0-25':10,'prayer0-26':1,'prayer1-2':2,'prayer1-17':3,'prayer1-24':1,'prayer3-17':3,'prayer3-25':10,'prayer4-17':2,'prayer4-24':1,'evening-16':3,'evening-35':1,'evening-28':1,'7':25,'8':50,'36':100,'37':12});
 expect(validExtra(key,value)).toBe(true);
 expect(validExtra(key,JSON.stringify({'prayer5-2':1}))).toBe(false);
 expect(validExtra(key,JSON.stringify({'prayer1-25':1}))).toBe(false);
 expect(validExtra(key,JSON.stringify({'prayer4-25':1}))).toBe(false);
 expect(validExtra(key,JSON.stringify({'prayer3-26':1}))).toBe(false);
 expect(validExtra(key,JSON.stringify({'morning-11':-1}))).toBe(false);
 const backup=decodeBackup({format:'rihla-v4-backup',version:1,state:parse(null),extras:{[key]:value}});
 const map=new Map<string,string>();
 const storage={get length(){return map.size},key:(i:number)=>[...map.keys()][i]??null,getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)},removeItem:(k:string)=>{map.delete(k)},clear:()=>map.clear()} as Storage;
 restore(storage,backup);
 expect(storage.getItem(key)).toBe(value);
});

import {reconcileDhikr} from '../src/state';
import {adhkar} from '../src/adhkar';
import {categories,countKey} from '../src/adhkar-progress';
import {update} from '../src/core/model';
test('existing dhikr counters reconcile without duplicate credit',()=>{
 const date='2026-11-30',other='2026-11-29';
 const initial=update(update(parse(null),date,d=>({...d,values:{...d.values,w6:1,w0:1}})),other,d=>({...d,values:{...d.values,ist:42}}));
 const counts:Record<string,number>={'1':75};
 const morning=categories.find(c=>c.id==='morning')!;
 for(const n of morning.indices)counts[countKey(morning.id,n)]=adhkar[n].target;
 const map=new Map([['rihla-v4-dhikr-'+date,JSON.stringify(counts)]]);
 const storage={get length(){return map.size},key:(i:number)=>[...map.keys()][i]??null,getItem:(k:string)=>map.get(k)??null} as Storage;
 const result=reconcileDhikr(storage,initial);
 expect(result.days[date].values).toMatchObject({w5:1,w6:1,w0:1,ist:75});
 expect(result.days[other].values.ist).toBe(42);
 expect(reconcileDhikr(storage,result)).toBe(result);
 counts['morning-11']=0;map.set('rihla-v4-dhikr-'+date,JSON.stringify(counts));
 expect(reconcileDhikr(storage,result).days[date].values.w5).toBe(0);
});
