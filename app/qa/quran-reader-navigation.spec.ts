import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
test('normalized search and adjacent surah navigation',async({page})=>{
 await page.route('https://api.alquran.cloud/v1/**',route=>route.fulfill({json:{code:200,data:route.request().url().includes('/editions/')?[{ayahs:[{number:1,text:'نص تجريبي'}]},{ayahs:[{number:1,text:'تفسير تجريبي'}]},{ayahs:[{number:1,text:''}]}]:[{number:1,name:'سُورَةُ الْفَاتِحَةِ',numberOfAyahs:7},{number:2,name:'سُورَةُ الْبَقَرَةِ',numberOfAyahs:286}]}}));
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'القرآن',exact:true}).click();
 const textMode=page.getByRole('button',{name:'القراءة النصية والسور المحملة (اختياري)',exact:true});
 await expect(page.getByLabel('البحث عن سورة').or(textMode)).toBeVisible();
 if(await textMode.isVisible())await textMode.click();
 await page.getByLabel('البحث عن سورة').fill('الفاتحة');
 await expect(page.getByRole('button',{name:/الْفَاتِحَةِ/})).toBeVisible();
 await page.getByLabel('البحث عن سورة').fill('١');
 await page.getByRole('button',{name:/الْفَاتِحَةِ/}).click();
 await expect(page.getByRole('button',{name:'السورة السابقة',exact:true}).first()).toBeDisabled();
 await page.getByRole('button',{name:'السورة التالية',exact:true}).first().click();
 await expect(page.getByRole('heading',{name:'سُورَةُ الْبَقَرَةِ',exact:true})).toBeVisible();
 await page.getByText('خيارات القراءة',{exact:true}).click();
 await expect(page.getByRole('button',{name:'الانتقال إلى الآية',exact:true})).toBeVisible();
});
