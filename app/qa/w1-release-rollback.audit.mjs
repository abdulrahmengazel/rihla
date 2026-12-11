import {test,expect} from '@playwright/test';
const app='/rihla/';
const dataKeys=['rihla-v4-preview','rihla-v4-religious-consent-v1','rihla-mushaf-preview-bookmarks-v1','rihla-mushaf-preview-page','rihla-mushaf-legacy-migrated-v1','rihla-mushaf-preview-theme-v1','rihla-mushaf-tajweed-v1','w1-unrelated-storage'];
const snapshot=page=>page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),dataKeys);
const shellCaches=page=>page.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('rihla-v4-shell-')).sort());
const nav=(page,name)=>page.getByRole('navigation').getByRole('button',{name,exact:true});
async function switchRelease(page,request,version){
 const old=await shellCaches(page);
 expect(old).toHaveLength(1);
 expect((await request.post('/__release?version='+version)).ok()).toBe(true);
 await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});
 const offer=page.locator('#v4-update');
 await expect(offer).toBeVisible({timeout:30000});
 expect(await page.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting)).toBe(true);
 await expect.poll(()=>shellCaches(page)).toHaveLength(2);
 await Promise.all([page.waitForEvent('load'),offer.click()]);
 await expect(nav(page,'اليوم')).toBeVisible();
 await expect.poll(()=>shellCaches(page)).toHaveLength(1);
 const current=await shellCaches(page);
 expect(current).not.toEqual(old);
 return current[0];
}
test('real previous release to W1 to previous release: service workers, offline shell and persisted data',async({page,request,context},info)=>{
 expect((await request.post('/__release?version=previous')).ok()).toBe(true);
 await page.addInitScript(()=>{if(!localStorage.getItem('w1-unrelated-storage')){
  localStorage.setItem('rihla-v4-religious-consent-v1','accepted');
  localStorage.setItem('rihla-mushaf-preview-bookmarks-v1','["2:73"]');
  localStorage.setItem('rihla-mushaf-preview-page','11');
  localStorage.setItem('rihla-mushaf-legacy-migrated-v1','1');
  localStorage.setItem('rihla-mushaf-preview-theme-v1','paper');
  localStorage.setItem('rihla-mushaf-tajweed-v1','off');
  localStorage.setItem('w1-unrelated-storage','preserve');
 }});
 await page.goto(app);
 await expect(nav(page,'اليوم')).toBeVisible();
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await nav(page,'العبادات').click();
 await page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'}).check();
 const before=await snapshot(page);
 expect(before['rihla-v4-preview']).not.toBeNull();
 const previous=(await shellCaches(page))[0];
 await nav(page,'اليوم').click();
 const candidate=await switchRelease(page,request,'candidate');
 expect(await snapshot(page)).toEqual(before);
 await nav(page,'المزيد').click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'تصدير البيانات'}).click()]);
 const backup=JSON.parse(await (await download.createReadStream()).toArray().then(parts=>Buffer.concat(parts).toString('utf8')));
 expect(backup.extras['rihla-mushaf-preview-bookmarks-v1']).toBe('["2:73"]');
 expect(backup.extras['rihla-mushaf-preview-page']).toBe('11');
 await nav(page,'العبادات').click();
 await expect(page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'})).toBeChecked();
 await page.getByRole('checkbox',{name:'تسجيل صلاة الظهر'}).check();
 const changed=await snapshot(page);
 expect(changed['rihla-v4-preview']).not.toEqual(before['rihla-v4-preview']);
 await nav(page,'اليوم').click();
 await context.setOffline(true);
 try{
  await page.reload();
  await expect(nav(page,'اليوم')).toBeVisible();
  await nav(page,'رحلتي').click();
  await expect(page.getByRole('group',{name:'أقسام رحلتي'})).toBeVisible();
  expect(await snapshot(page)).toEqual(changed);
 }finally{await context.setOffline(false)}
 await nav(page,'اليوم').click();
 const restored=await switchRelease(page,request,'previous');
 expect(restored).toBe(previous);
 expect(await snapshot(page)).toEqual(changed);
 await nav(page,'العبادات').click();
 await expect(page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'})).toBeChecked();
 await expect(page.getByRole('checkbox',{name:'تسجيل صلاة الظهر'})).toBeChecked();
 await context.setOffline(true);
 try{
  await page.reload();
  await expect(nav(page,'اليوم')).toBeVisible();
  await nav(page,'المزيد').click();
  await expect(page.getByLabel('الوضع الداكن')).toBeVisible();
  expect(await snapshot(page)).toEqual(changed);
 }finally{await context.setOffline(false)}
 // The old build's strict backup decoder may reject new reader extras. Test
 // that this does not destroy records; rollback is in-place, not an old import.
 page.once('dialog',d=>d.dismiss());
 await page.locator('input[type=file]').setInputFiles({name:'w1-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await expect(page.getByRole('status')).toHaveText('ملف غير صالح');
 expect(await snapshot(page)).toEqual(changed);
 const evidence={previous,candidate,restored,localRecordsPreserved:true,offlineBothVersions:true,oldImportRejectsNewExtras:true};
 console.log('W1_ROLLBACK '+JSON.stringify(evidence));
 await info.attach('rollback-evidence',{body:JSON.stringify(evidence),contentType:'application/json'});
});
