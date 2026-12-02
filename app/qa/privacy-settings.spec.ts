import {test,expect} from '@playwright/test';
test('privacy deletion requires confirmation and preserves unrelated storage',async({page})=>{
 await page.goto('/');
 await page.evaluate(async()=>{
  localStorage.setItem('rihla-v4-personal-duas','[]');
  localStorage.setItem('rihla-mushaf-preview-bookmarks-v1','["1:1"]');
  localStorage.setItem('other-app-test','keep');
  sessionStorage.setItem('rihla-v4-test','remove');
  sessionStorage.setItem('other-app-test','keep');
  await caches.open('rihla-mushaf-test');
  await caches.open('other-app-test');
 });
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 const erase=page.getByRole('button',{name:'حذف بيانات رحلة المحلية'});
 page.once('dialog',dialog=>dialog.dismiss());
 await erase.click();
 expect(await page.evaluate(()=>localStorage.getItem('rihla-mushaf-preview-bookmarks-v1'))).toBe('["1:1"]');
 page.once('dialog',dialog=>dialog.accept());
 await Promise.all([page.waitForEvent('load'),erase.click()]);
 const result=await page.evaluate(async()=>({
  bookmarks:localStorage.getItem('rihla-mushaf-preview-bookmarks-v1'),
  duas:localStorage.getItem('rihla-v4-personal-duas'),
  other:localStorage.getItem('other-app-test'),
  session:sessionStorage.getItem('rihla-v4-test'),
  otherSession:sessionStorage.getItem('other-app-test'),
  caches:await caches.keys()
 }));
 expect(result.bookmarks).toBeNull();
 expect(result.duas).toBeNull();
 expect(result.session).toBeNull();
 expect(result.other).toBe('keep');
 expect(result.otherSession).toBe('keep');
 expect(result.caches).not.toContain('rihla-mushaf-test');
 expect(result.caches).toContain('other-app-test');
});
