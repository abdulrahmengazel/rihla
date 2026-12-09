import {test,expect} from '@playwright/test';

for(const width of [320,390,1280])test('worship layout and navigation at '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 const nav=page.getByRole('group',{name:'أقسام العبادات',exact:true});
 const checkLayout=async(name:string)=>{
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await expect(nav.locator('button[aria-pressed="true"]')).toHaveCount(1);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:test.info().outputPath('worship-'+name+'-'+width+'.png'),fullPage:true});
 };
 await expect(nav.getByRole('button',{name:'الصلاة',exact:true})).toHaveAttribute('aria-pressed','true');
 const prayer=page.getByRole('checkbox',{name:'تسجيل صلاة الفجر',exact:true});
 await prayer.check();
 await expect(prayer).toBeChecked();
 await checkLayout('prayer');
 await nav.getByRole('button',{name:'الأذكار',exact:true}).click();
 await expect(page.getByText('مكتبة الأذكار',{exact:true})).toBeVisible();
 await checkLayout('adhkar');
 await page.getByRole('button',{name:'فتح الأذكار',exact:true}).first().click();
 const counter=page.getByRole('button',{name:'زيادة العداد',exact:true});
 await expect(counter).toBeVisible();
 const reset=page.getByRole('button',{name:'تصفير',exact:true});
 await expect(reset).toHaveCSS('white-space','nowrap');
 expect((await reset.boundingBox())!.width).toBeGreaterThanOrEqual(72);
 await counter.click();
 await expect(counter).toBeVisible();
 await checkLayout('counter');
 await nav.getByRole('button',{name:'الأدعية',exact:true}).click();
 await expect(page.getByRole('heading',{name:'مكتبة الأدعية',exact:true})).toBeVisible();
 const search=page.getByRole('textbox',{name:'البحث في الأدعية',exact:true});
 await search.fill('xyz-no-match-2026');
 await expect(page.getByText('لا توجد نتائج مطابقة',{exact:true})).toBeVisible();
 await search.clear();
 await expect(page.locator('.rihla-dua-results > *').first()).toBeVisible();
 await checkLayout('dua');
 await nav.getByRole('button',{name:'الصلاة',exact:true}).click();
 await expect(prayer).toBeChecked();
});

for(const width of [320,1280])test('prayer overview with available timings at '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.addInitScript(()=>{
  localStorage.setItem('rihla-v4-prayer-location',JSON.stringify({city:'Malatya',country:'Turkey',method:'13'}));
 });
 await page.clock.setFixedTime(new Date('2026-12-09T10:00:00Z'));
 await page.route('https://api.aladhan.com/v1/timingsByCity/**',route=>route.fulfill({
  json:{code:200,data:{meta:{timezone:'Europe/Istanbul'},timings:{Fajr:'06:00',Dhuhr:'12:30',Asr:'15:00',Maghrib:'17:15',Isha:'18:45'}}}
 }));
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.getByText('الموقع الحالي: Malatya، Turkey',{exact:true}).waitFor();
 const overview=page.locator('.rihla-prayer-overview');
 await expect(overview.getByRole('heading',{name:'الصلاة القادمة: العصر',exact:true})).toBeVisible();
 await expect(overview.getByRole('heading',{name:'الثلث الأخير من الليل',exact:true})).toBeVisible();
 const cards=overview.locator(':scope > .rds-card');
 await expect(cards).toHaveCount(2);
 const a=await cards.nth(0).boundingBox(),b=await cards.nth(1).boundingBox();
 expect(a).not.toBeNull();expect(b).not.toBeNull();
 if(width>=768)expect(Math.abs(a!.y-b!.y)).toBeLessThan(2);
 else expect(b!.y).toBeGreaterThan(a!.y);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.evaluate(()=>document.fonts.ready);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:test.info().outputPath('worship-prayer-populated-'+width+'.png'),fullPage:true});
});
