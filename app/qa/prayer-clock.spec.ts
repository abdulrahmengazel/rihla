import {test,expect} from '@playwright/test';
import {nightThird,nextPrayer,validPrayerTime} from '../src/prayer-clock';
test('night duration accounts for daylight saving',()=>{
 expect(nightThird('2026-03-28','Europe/Berlin','18:00','06:00')).toEqual({start:'01:20',end:'06:00'});
 expect(nightThird('2026-11-30','Europe/Istanbul','18:00','06:00')).toEqual({start:'02:00',end:'06:00'});
});
test('next prayer works without tomorrow timings',()=>{
 const times={Fajr:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'};
 expect(nextPrayer(new Date('2026-11-30T08:00:00Z'),'2026-11-30','Europe/Istanbul',times)?.countdown).toBe('01:00:00');
 expect(nextPrayer(new Date('2026-11-30T20:00:00Z'),'2026-11-30','Europe/Istanbul',times)).toBeNull();
 expect(validPrayerTime('25:00')).toBe(false);
});
