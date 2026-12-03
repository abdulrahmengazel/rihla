import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
test('Quran index search and page navigation in the official reader',async({page})=>{
 await page.route('**/api/mushaf/*',r=>r.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:''}));
 await page.goto('/?section=quran');
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByLabel('البحث في الفهرس').fill('آل عِمران');
 await page.getByRole('button',{name:/آل عمران/}).click();
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-mushaf-preview-page'))).toBe('50');
 const reading=page.locator('.mushaf-preview-reading');
 await reading.evaluate(el=>{
  for(const [type,x] of [['touchstart',80],['touchend',220]] as const){
   const event=new Event(type,{bubbles:true,cancelable:true});
   Object.defineProperty(event,'changedTouches',{value:[{clientX:x,clientY:200}]});el.dispatchEvent(event);
  }
 });
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-mushaf-preview-page'))).toBe('51');
 await page.reload();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await expect(page.getByText('51 / 604',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'إغلاق',exact:true}).click();
 await reading.focus();await reading.press('ArrowLeft');
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-mushaf-preview-page'))).toBe('50');
});
