import {test,expect} from '@playwright/test';
import {fresh,update,shift} from '../../v3/src/model';
import {quranPeriod} from '../src/quran-plan';
import {validReadingSize,readingSizeKey} from '../src/reading-settings';
import {validExtra} from '../src/backup';
test('Quran plan normalizes percentages and parts without counting outside dates',()=>{
 let s={...fresh(),start:'2026-11-01'};
 s=update(s,s.start,d=>({...d,read:50}));
 s=update(s,shift(s.start,3),d=>({...d,read:2.5}));
 s=update(s,shift(s.start,4),d=>({...d,read:8}));
 s=update(s,shift(s.start,-1),d=>({...d,read:100}));
 const result=quranPeriod(s,[-1,0,1,3,4,10].map(i=>shift(s.start,i)));
 expect(result).toMatchObject({planned:4,completed:1,readingDays:3,average:50});
 expect(result.trend.map(d=>d.value)).toEqual([null,50,0,50,100,null]);
 expect(quranPeriod(s,[shift(s.start,10)]).average).toBeNull();
});
test('Quran font settings accept only supported sizes in backups',()=>{
 for(const n of [22,28,44]){expect(validReadingSize(n)).toBe(true);expect(validExtra(readingSizeKey,String(n))).toBe(true)}
 for(const n of [0,21,23,45,NaN,Infinity])expect(validReadingSize(n)).toBe(false);
 for(const v of ['','28.0','23','null','100'])expect(validExtra(readingSizeKey,v)).toBe(false);
});
