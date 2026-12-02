import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
test('Quran index search and page navigation in the official reader',async({page})=>{
 await page.route('**/api/mushaf/*',r=>r.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:''}));
 await page.goto('/?section=quran');
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByLabel('البحث في الفهرس').fill('آل عِمران');
 await page.getByRole('button',{name:/آل عمران/}).click();
 await expect(page.getByText('50 / 604',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'التالي',exact:true}).click();
 await expect(page.getByText('51 / 604',{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByText('51 / 604',{exact:true})).toBeVisible();
});
