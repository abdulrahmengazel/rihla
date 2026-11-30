import {test,expect} from '@playwright/test';
test('phone coordinates load prayer timings without city input',async({page,context})=>{
 await context.grantPermissions(['geolocation']);
 await context.setGeolocation({latitude:38.72,longitude:35.49});
 const requests:string[]=[];await page.route('https://api.bigdatacloud.net/**',r=>r.fulfill({json:{city:'قيصري',countryName:'تركيا'}}));
 await page.route('https://api.aladhan.com/v1/**',route=>{requests.push(route.request().url());return route.fulfill({json:{code:200,data:{timings:{Fajr:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'},meta:{timezone:'Europe/Istanbul'}}}})});
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.getByRole('button',{name:'استخدام موقعي الحالي'}).click();
 await expect(page.getByText('02:00 – 06:00',{exact:true})).toBeVisible();
 await expect(page.getByText('الموقع الحالي: قيصري، تركيا',{exact:true})).toBeVisible();expect(requests).toHaveLength(2);
 for(const request of requests){const url=new URL(request);expect(url.pathname).toContain('/v1/timings/');expect(url.searchParams.get('latitude')).toBe('38.72');expect(url.searchParams.get('longitude')).toBe('35.49')}
});
test('denied location leaves manual entry available',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator.geolocation,'getCurrentPosition',{value:(_success:unknown,error:(e:{code:number})=>void)=>error({code:1})}));
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.getByRole('button',{name:'استخدام موقعي الحالي'}).click();
 await expect(page.getByRole('alert')).toContainText('تم رفض إذن الموقع');
 await expect(page.getByLabel('المدينة',{exact:true})).toHaveCount(0);await page.getByRole('checkbox',{name:'إدخال الموقع يدوياً'}).check();await expect(page.getByLabel('المدينة',{exact:true})).toBeEditable();
});

test('saved GPS timings survive reload and failed network',async({page,context})=>{
 await context.grantPermissions(['geolocation']);
 await context.setGeolocation({latitude:38.72,longitude:35.49});
 await page.route('https://api.bigdatacloud.net/**',r=>r.fulfill({json:{city:'قيصري',countryName:'تركيا'}}));
 let fail=false;
 await page.route('https://api.aladhan.com/v1/**',r=>fail?r.abort():r.fulfill({json:{code:200,data:{timings:{Fajr:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'},meta:{timezone:'Europe/Istanbul'}}}}));
 const open=()=>page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.goto('/');await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');await open();
 await page.getByRole('button',{name:'استخدام موقعي الحالي'}).click();
 await expect(page.getByText('الموقع الحالي: قيصري، تركيا',{exact:true})).toBeVisible();
 await expect(page.getByText('02:00 – 06:00',{exact:true})).toBeVisible();
 await page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'}).check();
 fail=true;await page.reload();await page.getByLabel('التاريخ',{exact:true}).fill('2026-11-30');await open();
 await expect(page.getByText('الموقع الحالي: قيصري، تركيا',{exact:true})).toBeVisible();
 await expect(page.getByText(/مواقيت محفوظة/)).toBeVisible();
 await expect(page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'})).toBeChecked();
 await page.getByLabel('التاريخ',{exact:true}).fill('2026-12-03');
 await expect(page.getByText(/مواقيت محفوظة/)).toHaveCount(0);
 await expect(page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'})).toBeVisible();
 await expect(page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'})).not.toBeChecked();
});

test('manual location supersedes pending GPS callback',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator.geolocation,'getCurrentPosition',{value:(success:PositionCallback)=>{Object.assign(window,{finishGPS:()=>success({coords:{latitude:38.72,longitude:35.49}} as GeolocationPosition)})}});
 });
 const requests:string[]=[];
 await page.route('https://api.aladhan.com/v1/**',r=>{requests.push(r.request().url());return r.fulfill({json:{code:200,data:{timings:{Fajr:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'},meta:{timezone:'Europe/Istanbul'}}}})});
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.getByRole('button',{name:'استخدام موقعي الحالي'}).click();
 await page.getByRole('checkbox',{name:'إدخال الموقع يدوياً'}).check();
 await page.getByLabel('المدينة',{exact:true}).fill('Malatya');
 await page.getByLabel('الدولة',{exact:true}).fill('Turkey');
 await page.getByRole('button',{name:'عرض المواقيت'}).click();
 await expect(page.getByText('الموقع الحالي: Malatya، Turkey',{exact:true})).toBeVisible();
 await expect(page.getByText('02:00 – 06:00',{exact:true})).toBeVisible();
 await page.evaluate(()=> (window as unknown as {finishGPS:()=>void}).finishGPS());
 await expect(page.getByText('الموقع الحالي: Malatya، Turkey',{exact:true})).toBeVisible();
 expect(requests.every(url=>url.includes('timingsByCity'))).toBeTruthy();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('rihla-v4-last-location')??'null'));
 expect(saved.city).toBe('Malatya');
});
