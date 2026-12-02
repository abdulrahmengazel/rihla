import {test,expect} from '@playwright/test';
test('independent preview rejects unavailable official content without legacy fallback',async({page})=>{
 const legacy:string[]=[];
 let attempts=0;
 await page.route('**/*',async route=>{
  const url=route.request().url();
  if(/quran-qcf4|qpc-v4-mushaf-bundle/i.test(url)){legacy.push(url);await route.abort();return}
  if(/\/api\/mushaf\/\d+(?:\?|$)/.test(url)){attempts++;await route.fulfill({status:503,contentType:'application/json',body:'{}'});return}
  await route.continue();
 });
 await page.goto('/mushaf-preview.html?independent=1');
 await expect(page.getByText('تعذر التحقق من الصفحة الرسمية.')).toBeVisible();
 await expect(page.locator('.mushaf-sheet')).toHaveCount(0);
 await page.getByRole('button',{name:'إعادة المحاولة'}).click();
 await expect.poll(()=>attempts).toBeGreaterThanOrEqual(2);
 await expect(page.getByText('تعذر التحقق من الصفحة الرسمية.')).toBeVisible();
 expect(legacy).toEqual([]);
});
