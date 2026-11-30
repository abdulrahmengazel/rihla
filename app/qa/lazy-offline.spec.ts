import {test,expect} from '@playwright/test';
test('installed shell opens unvisited lazy sections offline',async({page,context})=>{
 await page.goto('/');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await context.setOffline(true);
 try{
  await page.reload();
  const nav=page.getByRole('navigation');
  await nav.getByRole('button',{name:'المزيد',exact:true}).click();
  await expect(page.getByLabel('الوضع الداكن')).toBeVisible();
  await nav.getByRole('button',{name:'رحلتي',exact:true}).click();
  await expect(page.getByRole('group',{name:'أقسام رحلتي'})).toBeVisible();
  await nav.getByRole('button',{name:'العبادات',exact:true}).click();
  await expect(page.getByRole('button',{name:'استخدام موقعي الحالي'})).toBeVisible();
 }finally{await context.setOffline(false)}
});
