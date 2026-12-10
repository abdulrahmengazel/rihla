import {test,expect} from '@playwright/test';
import {categories,countKey} from '../src/adhkar-progress';
import {adhkar} from '../src/adhkar';

const date='2026-12-10';
const morning=categories.find(c=>c.id==='morning')!;
const evening=categories.find(c=>c.id==='evening')!;
test.use({timezoneId:'Europe/Istanbul'});
test('resume first incomplete entry, preserve counts and restore library focus',async({page})=>{
 const first=morning.indices[0],second=morning.indices[1];
 const counts={[countKey(morning.id,first)]:adhkar[first].target,[countKey(morning.id,second)]:Math.min(1,adhkar[second].target-1)};
 await page.clock.setFixedTime(new Date(date+'T10:00:00+03:00'));
 await page.addInitScript(({date,counts})=>{const key='rihla-v4-dhikr-'+date;if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(counts))},{date,counts});
 await page.goto('/?section=adhkar&category=morning&date='+date);
 const title=page.getByRole('heading',{name:morning.title,exact:true});
 await expect(title).toBeFocused();
 await expect(page.getByText('الذكر 2 من 17',{exact:true})).toBeVisible();
 const counter=page.getByRole('button',{name:'زيادة العداد'});
 await expect(counter).toHaveText(String(counts[countKey(morning.id,second)]));
 await expect(page.getByText('تقدم الأذكار اليومي',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'السابق',exact:true}).click();
 await expect(counter).toHaveText(String(adhkar[first].target));
 await counter.click();
 await expect(page.getByText('الذكر 2 من 17',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();
 const search=page.getByRole('searchbox',{name:'البحث في أقسام الأذكار'});
 await expect(search).toBeFocused();
 await search.fill('الصَّباح');
 await expect(page.getByRole('button',{name:'فتح الأذكار',exact:true})).toHaveCount(1);
 await page.getByRole('button',{name:'فتح الأذكار',exact:true}).click();
 await expect(page.getByText('الذكر 2 من 17',{exact:true})).toBeVisible();
 expect(await page.evaluate(date=>JSON.parse(localStorage.getItem('rihla-v4-dhikr-'+date)!),date)).toEqual(counts);
});

test('unfinished filter only hides completed groups and empty search can be cleared',async({page})=>{
 const counts=Object.fromEntries(evening.indices.map(i=>[countKey(evening.id,i),adhkar[i].target]));
 await page.clock.setFixedTime(new Date(date+'T18:00:00+03:00'));
 await page.addInitScript(({date,counts})=>localStorage.setItem('rihla-v4-dhikr-'+date,JSON.stringify(counts)),{date,counts});
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.getByRole('button',{name:'الأذكار',exact:true}).click();
 await expect(page.getByRole('button',{name:'فتح الأذكار',exact:true})).toHaveCount(categories.length);
 await page.getByRole('button',{name:'غير المكتملة',exact:true}).click();
 await expect(page.getByRole('heading',{name:evening.title,exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'فتح الأذكار',exact:true})).toHaveCount(categories.length-1);
 const search=page.getByRole('searchbox',{name:'البحث في أقسام الأذكار'});
 await search.fill('المساء');
 await expect(page.getByText('لا توجد نتائج مطابقة',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'الكل',exact:true}).click();
 await expect(page.getByRole('heading',{name:evening.title,exact:true})).toBeVisible();
 await page.getByRole('button',{name:'فتح الأذكار',exact:true}).click();
 await expect(page.getByRole('button',{name:'زيادة العداد'})).toHaveText(String(adhkar[evening.indices[0]].target));
 await page.getByRole('button',{name:'العودة إلى الأقسام',exact:true}).click();
 await expect(search).toHaveValue('المساء');
 await search.clear();
 await expect(page.getByRole('button',{name:'فتح الأذكار',exact:true})).toHaveCount(categories.length);
});

test('keyboard counter retains focus on next entry and returns after final entry',async({page})=>{
 const counts=Object.fromEntries(morning.indices.map(i=>[countKey(morning.id,i),adhkar[i].target]));
 counts[countKey(morning.id,morning.indices[0])]=0;
 await page.clock.setFixedTime(new Date(date+'T10:00:00+03:00'));
 await page.addInitScript(({date,counts})=>localStorage.setItem('rihla-v4-dhikr-'+date,JSON.stringify(counts)),{date,counts});
 await page.goto('/?section=adhkar&category=morning&date='+date);
 const counter=page.getByRole('button',{name:'زيادة العداد'});
 await counter.focus();
 for(let n=0;n<=adhkar[morning.indices[0]].target;n++)await counter.press('Enter');
 await expect(page.getByText('الذكر 2 من 17',{exact:true})).toBeVisible();
 await expect(counter).toBeFocused();
 for(let n=1;n<morning.indices.length;n++)await counter.press('Enter');
 await expect(page.getByRole('searchbox',{name:'البحث في أقسام الأذكار'})).toBeFocused();
 await expect(page.locator('.rds-dhikr-category-compact').filter({has:page.getByRole('heading',{name:morning.title,exact:true})})).toContainText('مكتملة');
});

for(const width of [320,390,1280])for(const theme of ['light','dark'])test('compact dhikr interface '+width+' '+theme,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.clock.setFixedTime(new Date(date+'T10:00:00+03:00'));
 await page.goto('/');
 if(theme==='dark'){
  await page.evaluate(()=>{const key='rihla-v4-preview',state=JSON.parse(localStorage.getItem(key)??'null');if(state)localStorage.setItem(key,JSON.stringify({...state,theme:'dark'}))});
  await page.reload();
 }
 await expect(page.locator('.rds')).toHaveAttribute('data-theme',theme);
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.getByRole('button',{name:'الأذكار',exact:true}).click();
 const cards=page.locator('.rds-dhikr-category-compact');
 await expect(cards).toHaveCount(categories.length);
 for(const button of await cards.getByRole('button').all())expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:test.info().outputPath('worship-compact-library-'+width+'-'+theme+'.png'),fullPage:true});
 await cards.first().getByRole('button').click();
 const counter=page.getByRole('button',{name:'زيادة العداد'});
 await expect(counter).toBeVisible();
 const box=await counter.boundingBox();expect(box!.width).toBeGreaterThanOrEqual(88);expect(box!.height).toBeGreaterThanOrEqual(88);
 await expect(page.getByRole('button',{name:'العودة إلى الأقسام',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:test.info().outputPath('worship-compact-counter-'+width+'-'+theme+'.png'),fullPage:true});
});
