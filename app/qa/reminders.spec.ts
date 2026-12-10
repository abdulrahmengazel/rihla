import {test,expect} from '@playwright/test';
import {dhikrWindows,reminderSchedule} from '../src/reminder-schedule';
import {dueReminders,reminderMessage} from '../src/reminder-delivery';
import {defaultReminderPreferences,validReminderPreferences} from '../src/reminder-preferences';
import {categories,countKey} from '../src/adhkar-progress';
import {adhkar} from '../src/adhkar';

const date='2026-12-09',zone='Europe/Istanbul';
const timings={Fajr:'06:10',Sunrise:'07:45',Dhuhr:'12:25',Asr:'15:05',Maghrib:'17:15',Isha:'18:40'};
const prefs={prayer:true,dhikr:true,delayMinutes:15};
const events=reminderSchedule(dhikrWindows(date,zone,timings,timings),prefs);
const evening=events.find(e=>e.kind==='dhikr'&&e.categories.includes('evening'))!;

test('notification schedule rejects disabled, late and delivered events',()=>{
 expect(defaultReminderPreferences).toEqual({prayer:false,dhikr:false,delayMinutes:15});
 expect(validReminderPreferences({...prefs,delayMinutes:99})).toBe(false);
 expect(dueReminders(events,evening.at,prefs,{})).toEqual([evening]);
 expect(dueReminders(events,evening.at,prefs,{[evening.id]:evening.at})).toEqual([]);
 expect(dueReminders(events,evening.at,{...prefs,dhikr:false},{})).toEqual([]);
 expect(dueReminders(events,evening.at+120001,prefs,{})).toEqual([]);
});

test('evening reminder includes only incomplete categories',()=>{
 const counts:Record<string,number>={};
 const storage={getItem:()=>JSON.stringify(counts)} as unknown as Storage;
 expect(reminderMessage(evening,storage)?.title).toContain('أذكار المساء');
 for(const id of ['prayer3','evening']){
  const c=categories.find(c=>c.id===id)!;
  for(const i of c.indices)counts[countKey(id,i)]=adhkar[i].target;
  if(id==='prayer3'){
   expect(reminderMessage(evening,storage)?.title).toBe('أذكار المساء');
   expect(reminderMessage(evening,storage)?.query).toContain('category=evening');
  }
 }
 expect(reminderMessage(evening,storage)).toBeNull();
});

test('settings require explicit permission action and remember preferences',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(Notification,'permission',{configurable:true,get:()=> 'default'});
  Object.defineProperty(Notification,'requestPermission',{configurable:true,value:async()=>{sessionStorage.setItem('permission-requested','yes');return 'denied'}});
 });
 await page.goto('/');
 const open=()=>page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 await open();
 const prayer=page.getByRole('checkbox',{name:'إشعارات مواقيت الصلاة',exact:true});
 const dhikr=page.getByRole('checkbox',{name:'إشعارات الأذكار',exact:true});
 await expect(prayer).not.toBeChecked();
 await expect(dhikr).not.toBeChecked();
 await dhikr.check();
 await page.getByRole('combobox',{name:'التذكير بالأذكار بعد الأذان'}).selectOption('20');
 expect(await page.evaluate(()=>sessionStorage.getItem('permission-requested'))).toBeNull();
 await page.getByRole('button',{name:'السماح بالإشعارات',exact:true}).click();
 await expect(page.getByText('الإشعارات محظورة في إعدادات المتصفح',{exact:true})).toBeVisible();
 await page.reload();
 await open();
 await expect(dhikr).toBeChecked();
 await expect(prayer).not.toBeChecked();
 await expect(page.getByRole('combobox',{name:'التذكير بالأذكار بعد الأذان'})).toHaveValue('20');
});

test('notification link opens the specified group and consumes query',async({page})=>{
 await page.goto('/?section=adhkar&category=evening&date=2026-12-09');
 await expect(page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByRole('button',{name:'زيادة العداد',exact:true})).toBeVisible();
 await expect(page.getByText('أذكار المساء',{exact:true})).toBeVisible();
 await expect(page.locator('input[type=date]')).toHaveValue(date);
 expect(new URL(page.url()).search).toBe('');
});
