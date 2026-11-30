import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
test('prayer settings support manual location and additional calculation methods',async({page})=>{
 await page.route('https://api.aladhan.com/v1/**',route=>route.fulfill({json:{code:200,data:{timings:{Fajr:'06:00',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'},meta:{timezone:'Europe/Istanbul'}}}}));
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.getByRole('checkbox',{name:'إدخال الموقع يدوياً'}).check();
 await page.getByLabel('المدينة',{exact:true}).fill('Ankara');
 await page.getByLabel('الدولة',{exact:true}).fill('Turkey');
 await page.getByLabel('طريقة الحساب',{exact:true}).selectOption('5');
 await page.getByRole('button',{name:'عرض المواقيت'}).click();
 await expect(page.getByText('12:00',{exact:true})).toBeVisible();
 await page.reload();
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 await page.getByText('إعدادات الموقع والمواقيت',{exact:true}).click();
 await expect(page.getByLabel('طريقة الحساب',{exact:true})).toHaveValue('5');
});
