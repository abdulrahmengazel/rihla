import {test,expect} from '@playwright/test';
import {categories,countKey,readDhikrCounts,summarizeDhikr,summarizeDhikrCategories} from '../src/adhkar-progress';
import {adhkar} from '../src/adhkar';
import {shift} from '../src/core/model';
test('daily weekly and rolling monthly totals remain independent',()=>{
 const date='2026-11-30',previous=shift(date,-1);
 const morning=categories.find(c=>c.id==='morning')!;
 const counts=Object.fromEntries(morning.indices.map(i=>[countKey(morning.id,i),adhkar[i].target+10]));
 const map=new Map<string,string>([
 ['rihla-v4-dhikr-'+date,JSON.stringify({...counts,'1':150,'prayer0-2':33,'prayer1-2':2})],
 ['rihla-v4-dhikr-'+previous,JSON.stringify({'1':50,'evening-11':3})],
 ['rihla-v4-dhikr-'+shift(date,-30),JSON.stringify({'1':999})]
 ]);
 const storage={getItem:(k:string)=>map.get(k)??null} as Storage;
 expect(summarizeDhikr(storage,[date])).toEqual({completed:19,total:100,istighfar:150});
 const week=Array.from({length:7},(_,i)=>shift(date,-i));
 const month=Array.from({length:30},(_,i)=>shift(date,-i));
 expect(summarizeDhikr(storage,week)).toEqual({completed:20,total:700,istighfar:200});
 expect(summarizeDhikr(storage,month)).toEqual({completed:20,total:3000,istighfar:200});
 const breakdown=summarizeDhikrCategories(storage,month);
 expect(breakdown.find(c=>c.id==='morning')).toMatchObject({completed:17,total:510,completedDays:1});
 expect(breakdown.find(c=>c.id==='prayer0')?.completed).toBe(1);
 expect(breakdown.find(c=>c.id==='prayer1')?.completed).toBe(0);
 expect(breakdown.reduce((n,c)=>n+c.completed,0)).toBe(20);
});
test('invalid counters are ignored and current storage takes precedence',()=>{
 const date='2026-11-30';
 const map=new Map([['rihla-v3-dhikr-'+date,'{"1":50}'],['rihla-v4-dhikr-'+date,'{"1":0,"7":-2,"8":"5"}']]);
 const storage={getItem:(k:string)=>map.get(k)??null} as Storage;
 expect(readDhikrCounts(storage,date)).toEqual({'1':0});
 map.delete('rihla-v4-dhikr-'+date);
 expect(readDhikrCounts(storage,date)).toEqual({'1':50});
 map.set('rihla-v4-dhikr-'+date,'invalid');
 expect(readDhikrCounts(storage,date)).toEqual({});
});

test('Dhuhr has twelve independent counters',()=>{const c=categories.find(c=>c.id==='prayer1')!;expect(c.title).toBe('أذكار صلاة الظهر');expect(c.indices).toHaveLength(12);expect(new Set(c.indices).size).toBe(12);expect(c.indices.reduce((n,i)=>n+adhkar[i].target,0)).toBe(110);});

test('Fajr has fourteen independent counters and the two specific remembrances',()=>{const c=categories.find(c=>c.id==='prayer0')!;expect(c.title).toBe('أذكار صلاة الفجر');expect(c.indices).toHaveLength(14);expect(new Set(c.indices).size).toBe(14);expect(c.indices.reduce((n,i)=>n+adhkar[i].target,0)).toBe(121);expect(adhkar[c.indices[4]].target).toBe(10);expect(adhkar[c.indices[5]].source).toContain('925');expect(c.indices.map(i=>countKey(c.id,i))).not.toContain('prayer1-17');});

for(const [id,title,length,repetitions] of [['prayer2','أذكار صلاة العصر',12,110],['prayer3','أذكار صلاة المغرب',13,120],['prayer4','أذكار صلاة العشاء',12,110]] as const)test(title+' has the approved independent counters',()=>{const c=categories.find(c=>c.id===id)!;expect(c.title).toBe(title);expect(c.indices).toHaveLength(length);expect(new Set(c.indices).size).toBe(length);expect(c.indices.reduce((n,i)=>n+adhkar[i].target,0)).toBe(repetitions);expect(c.indices.includes(25)).toBe(id==='prayer3');expect(c.indices.includes(26)).toBe(false);});

 test('Morning has seventeen independent counters',()=>{const c=categories.find(c=>c.id==='morning')!;expect(c.indices).toHaveLength(17);expect(new Set(c.indices).size).toBe(17);expect(c.indices.every(i=>!!adhkar[i])).toBe(true);expect(c.indices.map(i=>countKey(c.id,i))).toContain('morning-34');});

for(const [id,length] of [['evening',15],['daily',5]] as const)test(id+' counters have the approved targets',()=>{const c=categories.find(c=>c.id===id)!;expect(c.indices).toHaveLength(length);expect(new Set(c.indices).size).toBe(length);expect(c.indices.every(i=>!!adhkar[i])).toBe(true);if(id==='daily')expect(c.indices.map(i=>adhkar[i].target)).toEqual([100,100,100,100,100]);});
