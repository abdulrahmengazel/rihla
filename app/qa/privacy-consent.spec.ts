import {test,expect} from '@playwright/test';
test.use({storageState:{cookies:[],origins:[]},serviceWorkers:'block'});
test('explicit consent gates state and can be withdrawn without deleting data',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'رحلة — خصوصيتك'})).toBeVisible();
 await expect(page.getByRole('navigation')).toHaveCount(0);
 const next=page.getByRole('button',{name:'متابعة إلى رحلة'});
 await expect(next).toBeDisabled();
 await expect(page.getByRole('checkbox')).not.toBeChecked();
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-religious-consent-v1'))).toBeNull();
 await page.getByRole('checkbox').check();
 await next.click();
 await expect(page.getByRole('navigation')).toBeVisible();
 await page.evaluate(()=>localStorage.setItem('rihla-v4-consent-test','keep'));
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 await expect(page.getByRole('link',{name:'سياسة الخصوصية (مسودة)'})).toHaveAttribute('href','./privacy.html');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'سحب الموافقة'}).click();
 await expect(page.getByRole('heading',{name:'رحلة — خصوصيتك'})).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-consent-test'))).toBe('keep');
 await page.goto('/mushaf-preview.html?source=qf&integrated=1');
 await expect(page.getByRole('heading',{name:'رحلة — خصوصيتك'})).toBeVisible();
 await expect(page.locator('.mushaf-sheet')).toHaveCount(0);
 await page.evaluate(async()=>{await caches.open('rihla-v4-api-v1');await caches.open('unrelated-consent-test')});
 page.once('dialog',d=>d.accept());
 await Promise.all([
  page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame()}),
  page.getByRole('button',{name:'حذف بيانات رحلة المحلية دون موافقة جديدة'}).click()
 ]);
 await expect(page.getByRole('heading',{name:'رحلة — خصوصيتك'})).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-consent-test'))).toBeNull();
 expect(await page.evaluate(()=>caches.keys())).not.toContain('rihla-v4-api-v1');
 expect(await page.evaluate(()=>caches.keys())).toContain('unrelated-consent-test');
});
