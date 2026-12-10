import {test,expect} from '@playwright/test';

for(const width of [320,390,1280])test('settings layout and safety at '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto('/');
 const open=()=>page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 await open();
 const theme=page.getByRole('checkbox',{name:'الوضع الداكن',exact:true});
 const capture=async(mode:string)=>{
  await expect(page.locator('.rds')).toHaveAttribute('data-theme',mode);
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  const panels=page.locator('.rihla-settings-panels > .rds-card');
  await expect(panels).toHaveCount(3);
  await expect(panels.nth(0).getByRole('heading',{name:'الإشعارات والتذكيرات'})).toBeVisible();
  for(const control of await panels.nth(0).locator('.rihla-reminder-toggle,.rihla-reminder-delay select').all())expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  const a=await panels.nth(0).boundingBox(),b=await panels.nth(1).boundingBox();
  expect(a).not.toBeNull();expect(b).not.toBeNull();
  if(width>=1024)expect(Math.abs(a!.y-b!.y)).toBeLessThan(2);
  else expect(b!.y).toBeGreaterThan(a!.y);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:test.info().outputPath('settings-'+mode+'-'+width+'.png'),fullPage:true});
 };
 await theme.uncheck();
 await capture('light');
 await theme.check();
 await capture('dark');
 await page.reload();
 await open();
 await expect(theme).toBeChecked();
 await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark');
 const before=await page.evaluate(()=>({
  state:localStorage.getItem('rihla-v4-preview'),
  consent:localStorage.getItem('rihla-v4-religious-consent-v1')
 }));
 for(const label of ['سحب الموافقة','حذف بيانات رحلة المحلية']){
  const dialog=page.waitForEvent('dialog');
  const click=page.getByRole('button',{name:label,exact:true}).click();
  const confirmation=await dialog;
  expect(confirmation.type()).toBe('confirm');
  await confirmation.dismiss();
  await click;
 }
 expect(await page.evaluate(()=>({
  state:localStorage.getItem('rihla-v4-preview'),
  consent:localStorage.getItem('rihla-v4-religious-consent-v1')
 }))).toEqual(before);
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'تصدير البيانات',exact:true}).click()]);
 expect(download.suggestedFilename()).toBe('rihla-v4-backup.json');
 await expect(page.getByRole('status').filter({hasText:'تم إعداد النسخة الاحتياطية'})).toBeVisible();
});
