import {test,expect} from '@playwright/test';
// Network mocks must bypass service-worker interception. Offline behavior is tested separately.
test.use({serviceWorkers:'block'});
test('Quran library and reader with mocked API',async({page})=>{
 await page.route('https://api.alquran.cloud/v1/**',async route=>{const url=route.request().url();await route.fulfill({json:{code:200,data:url.includes('/editions/')?[{ayahs:[{number:1,text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'}]},{ayahs:[{number:1,text:'تفسير تجريبي للاختبار'}]},{ayahs:[{number:1,text:'',audio:'https://example.com/test.mp3'}]}]:[{number:1,name:'الفاتحة',numberOfAyahs:7}]}})});
 await page.goto('/');await page.getByRole('navigation').getByRole('button',{name:'القرآن',exact:true}).click();await page.getByRole('button',{name:/الفاتحة/}).click();await expect(page.getByText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',{exact:true})).toBeVisible();await page.getByRole('button',{name:'حفظ الآية',exact:true}).click();await expect(page.getByRole('button',{name:'إزالة الحفظ',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'حفظ موضع القراءة هنا',exact:true}).click();await expect(page.getByText('موضع القراءة المحفوظ',{exact:true})).toBeVisible();
 await page.getByRole('slider',{name:'حجم خط المصحف'}).fill('36');await page.reload();await page.getByRole('navigation').getByRole('button',{name:'القرآن',exact:true}).click();await page.getByRole('button',{name:/متابعة القراءة/}).click();await expect(page.getByRole('slider',{name:'حجم خط المصحف'})).toHaveValue('36');await expect(page.getByText('موضع القراءة المحفوظ',{exact:true})).toBeVisible();
});
test('prayer timings and last third',async({page})=>{
 await page.route('https://api.aladhan.com/v1/**',route=>route.fulfill({json:{code:200,data:{timings:{Fajr:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'},meta:{timezone:'Europe/Istanbul'}}}}));
 await page.goto('/');await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();await page.getByRole('checkbox',{name:'إدخال الموقع يدوياً'}).check();await page.getByLabel('المدينة',{exact:true}).fill('Ankara');await page.getByLabel('الدولة',{exact:true}).fill('Turkey');await page.getByRole('button',{name:'عرض المواقيت'}).click();await expect(page.getByText('12:00',{exact:true})).toBeVisible();await expect(page.getByText('02:00 – 06:00',{exact:true})).toBeVisible();
});
test('dark theme persists',async({page})=>{await page.goto('/');await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();await page.getByRole('checkbox',{name:'الوضع الداكن'}).check();await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark');await page.reload();await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark')});
