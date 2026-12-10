import {test,expect} from '@playwright/test';
import {fresh,update,shift,parse,programActive,suggestedRizqProgram} from '../src/core/model';
import {quranPeriod,activeQuranGoal} from '../src/quran-plan';
import {validReadingSize,readingSizeKey} from '../src/reading-settings';
import {validExtra,decodeBackup} from '../src/backup';
test('Quran plan normalizes percentages and parts without counting outside dates',()=>{
 let s={...fresh(),start:'2026-11-01'};
 s=update(s,s.start,d=>({...d,read:50}));
 s=update(s,shift(s.start,3),d=>({...d,read:2.5}));
 s=update(s,shift(s.start,4),d=>({...d,read:8}));
 s=update(s,shift(s.start,-1),d=>({...d,read:100}));
 const result=quranPeriod(s,[-1,0,1,3,4,10].map(i=>shift(s.start,i)));
 expect(result).toMatchObject({planned:3,completed:1,readingDays:3,average:67});
 expect(result.trend.map(d=>d.value)).toEqual([null,50,null,50,100,null]);
 expect(quranPeriod(s,[shift(s.start,10)]).average).toBeNull();
});
test('Quran font settings accept only supported sizes in backups',()=>{
 for(const n of [22,28,44]){expect(validReadingSize(n)).toBe(true);expect(validExtra(readingSizeKey,String(n))).toBe(true)}
 for(const n of [0,21,23,45,NaN,Infinity])expect(validReadingSize(n)).toBe(false);
 for(const v of ['','28.0','23','null','100'])expect(validExtra(readingSizeKey,v)).toBe(false);
});

test('explicit goals and paused programs survive backup without default targets',()=>{
 const date='2026-11-01';
 const s={...fresh(),start:date};
 expect(quranPeriod(s,[date])).toMatchObject({planned:0,average:null});
 s.quranGoals=[{id:'goal1',start:date,duration:3,target:10,unit:'pages',readings:{[date]:5}}];
 expect(quranPeriod(s,[date,shift(date,1),shift(date,3)]).trend.map(x=>x.value)).toEqual([50,0,null]);
 s.quranGoals[0].stoppedOn=shift(date,1);
 expect(activeQuranGoal(s,shift(date,1))).toBeUndefined();
 expect(quranPeriod(s,[date,shift(date,1)]).trend.map(x=>x.value)).toEqual([50,null]);
 s.programs=[{...suggestedRizqProgram(date),paused:true}];
 expect(programActive(s.programs[0],date)).toBe(false);
 expect(decodeBackup({format:'rihla-v4-backup',version:1,state:s,extras:{}}).state).toEqual(s);
 expect(()=>parse(JSON.stringify({...s,quranGoals:[{...s.quranGoals[0],target:0}]}))).toThrow();
 expect(()=>parse(JSON.stringify({...s,programs:[{...s.programs[0],paused:'yes'}]}))).toThrow();
});
