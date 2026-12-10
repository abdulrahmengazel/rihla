import {test,expect} from '@playwright/test';
import {categories,countKey} from '../src/adhkar-progress';
import {adhkar} from '../src/adhkar';

test.use({timezoneId:'Europe/Istanbul'});
const date='2026-12-09';
const timings={Fajr:'06:10',Sunrise:'07:45',Dhuhr:'12:25',Asr:'15:05',Maghrib:'17:15',Isha:'18:40'};
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('rihla-v4-prayer-location',JSON.stringify({city:'Malatya',country:'Turkey',method:'13'})));
 await page.route('https://api.aladhan.com/v1/timingsByCity/**',route=>route.fulfill({json:{code:200,data:{meta:{timezone:'Europe/Istanbul'},timings}}}));
});

test('replaces time-based groups and opens the current category directly',async({page})=>{
 await page.clock.setFixedTime(new Date(date+'T10:00:00+03:00'));
 await page.goto('/');
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 await expect(button('أذكار الصباح')).toBeVisible();
 await expect(page.getByRole('heading',{name:'الظهر',exact:true})).toBeVisible();
 await page.clock.setFixedTime(new Date(date+'T12:25:00+03:00'));
 await expect(button('أذكار صلاة الظهر')).toBeVisible();
 await expect(button('أذكار الصباح')).toHaveCount(0);
 await page.clock.setFixedTime(new Date(date+'T17:15:00+03:00'));
 await expect(button('أذكار صلاة المغرب')).toBeVisible();
 await expect(button('أذكار المساء')).toBeVisible();
 await expect(button('أذكار صلاة الظهر')).toHaveCount(0);
 await button('أذكار المساء').click();
 await expect(page.getByRole('button',{name:'زيادة العداد',exact:true})).toBeVisible();
 await expect(page.getByText('أذكار المساء',{exact:true})).toBeVisible();
 await page.getByRole('navigation').getByRole('button',{name:'اليوم',exact:true}).click();
 await page.clock.setFixedTime(new Date(date+'T18:40:00+03:00'));
 await expect(button('أذكار صلاة العشاء')).toBeVisible();
 await expect(button('أذكار المساء')).toHaveCount(0);
});

test('hides only completed categories during the combined evening window',async({page})=>{
 await page.clock.setFixedTime(new Date(date+'T18:00:00+03:00'));
 const group=categories.find(c=>c.id==='prayer3')!;
 const counts=Object.fromEntries(group.indices.map(i=>[countKey(group.id,i),adhkar[i].target]));
 await page.addInitScript(({date,counts})=>localStorage.setItem('rihla-v4-dhikr-'+date,JSON.stringify(counts)),{date,counts});
 await page.goto('/');
 await expect(page.getByRole('button',{name:'أذكار المساء',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'أذكار صلاة المغرب',exact:true})).toHaveCount(0);
});

test('opens the prior evening record before fajr and restores the current day on home',async({page})=>{
 await page.clock.setFixedTime(new Date(date+'T01:00:00+03:00'));
 await page.goto('/');
 await page.getByRole('button',{name:'أذكار صلاة العشاء',exact:true}).click();
 await expect(page.locator('input[type=date]')).toHaveValue('2026-12-08');
 await page.getByRole('button',{name:'زيادة العداد',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-v4-dhikr-2026-12-08'))).not.toBeNull();
 await page.getByRole('navigation').getByRole('button',{name:'اليوم',exact:true}).click();
 await expect(page.locator('input[type=date]')).toHaveCount(0);
 await page.getByRole('button',{name:'مواقيت الصلاة والأذكار',exact:true}).click();
 await expect(page.locator('input[type=date]')).toHaveValue(date);
});

for(const width of [320,390,1280])for(const theme of ['light','dark'])test('populated evening dashboard '+width+' '+theme,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.clock.setFixedTime(new Date(date+'T18:00:00+03:00'));
 await page.addInitScript(theme=>{localStorage.setItem('rihla-v4-preview',JSON.stringify({version:2,theme,start:'2026-12-09',habits:[{id:'w0',name:'الفجر',type:'check',group:'prayer',target:1}],programs:[],days:{}}))},theme);
 await page.goto('/');
 await expect(page.locator('.rds')).toHaveAttribute('data-theme',theme);
 await expect(page.getByRole('heading',{name:'العشاء',exact:true})).toBeVisible();
 await expect(page.getByRole('list',{name:'مواقيت الصلوات الخمس'}).getByRole('listitem')).toHaveCount(5);
 await expect(page.getByRole('button',{name:'أذكار صلاة المغرب',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'أذكار المساء',exact:true})).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:test.info().outputPath('dashboard-evening-'+width+'-'+theme+'.png'),fullPage:true});
});
