import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'allow'});
test('preview shell remains available after going fully offline without controlling main',async({page,context})=>{
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/**',r=>r.fulfill({status:503,body:''}));
 await page.goto('/mushaf-preview.html');
 await expect.poll(()=>page.evaluate(()=>navigator.serviceWorker.controller?.scriptURL??''),{timeout:25000}).toContain('mushaf-preview-sw.js');
 const registration=await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return r?.scope});
 expect(registration).toContain('/mushaf-preview.html');
 await context.setOffline(true);
 await page.reload();await expect(page.getByText('المصحف — معاينة',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByRole('button',{name:'التنزيل دون إنترنت',exact:true}).click();
 await expect(page.getByText('واجهة القارئ جاهزة للعمل دون إنترنت.',{exact:true})).toBeVisible();
 await context.setOffline(false);
});
