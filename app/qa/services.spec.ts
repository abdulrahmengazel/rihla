import {test,expect} from '@playwright/test';
// Network mocks must bypass service-worker interception. Offline behavior is tested separately.
test.use({serviceWorkers:'block'});
test('prayer timings and last third',async({page})=>{
 await page.route('https://api.aladhan.com/v1/**',route=>route.fulfill({json:{code:200,data:{timings:{Fajr:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'},meta:{timezone:'Europe/Istanbul'}}}}));
 await page.goto('/');await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();await page.getByRole('checkbox',{name:'إدخال الموقع يدوياً'}).check();await page.getByLabel('المدينة',{exact:true}).fill('Ankara');await page.getByLabel('الدولة',{exact:true}).fill('Turkey');await page.getByRole('button',{name:'عرض المواقيت'}).click();await expect(page.getByText('12:00',{exact:true})).toBeVisible();await expect(page.getByText('02:00 – 06:00',{exact:true})).toBeVisible();
});
test('dark theme persists',async({page})=>{await page.goto('/');await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();await page.getByRole('checkbox',{name:'الوضع الداكن'}).check();await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark');await page.reload();await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark')});
