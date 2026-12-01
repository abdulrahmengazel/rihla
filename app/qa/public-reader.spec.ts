import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
test.skip(process.env.QF_PUBLIC_CANDIDATE!=='1','Requires explicitly configured candidate build');
test('public release candidate opens reader and returns to Quran without changing the legacy reader',async({page})=>{
 await page.route('https://api.alquran.cloud/v1/**',r=>r.fulfill({json:{code:200,data:[]}}));
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/**',r=>r.fulfill({status:503,body:''}));
 await page.goto('/?section=quran');
 await page.getByRole('button',{name:'فتح المصحف',exact:true}).click();
 await expect(page).toHaveURL(/mushaf-preview\.html\?source=qf&integrated=1$/);
 await expect(page.getByRole('button',{name:'عودة إلى رحلة'})).toBeVisible();
 await page.getByRole('button',{name:'عودة إلى رحلة'}).click();
 await expect(page).toHaveURL(/\?section=quran$/);
 await expect(page.getByRole('button',{name:'فتح المصحف',exact:true})).toBeVisible();
});
