import {test,expect} from '@playwright/test';
const state={version:2,theme:'dark',start:'2026-11-30',habits:[{id:'w0',name:'الفجر',type:'check',target:1,group:'prayer'}],programs:[],days:{}};
const extras={'rihla-v4-reading-position':'{"surah":2,"ayah":15}','rihla-v4-prayer-location':'{"latitude":39.9,"longitude":32.8,"method":"13"}','rihla-v4-city':'Ankara','rihla-v4-country':'Turkey','rihla-v4-method':'13','rihla-v4-bookmarks':'["1"]','rihla-v4-dhikr-2026-11-30':'{"0":15}'};
const backup={format:'rihla-v4-backup',version:1,state,extras};
test('restore complete V4 backup without changing legacy storage',async({page})=>{await page.goto('/');await page.evaluate(()=>localStorage.setItem('rihla-v2',JSON.stringify({version:2,theme:'light',start:'2026-11-30',habits:[],programs:[],days:{}})));const legacy=await page.evaluate(()=>localStorage.getItem('rihla-v2'));await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();page.once('dialog',d=>d.accept());await page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark');expect(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(extras))).toEqual(extras);expect(await page.evaluate(()=>localStorage.getItem('rihla-v2'))).toBe(legacy)});
test('reject backup attempting legacy overwrite',async({page})=>{await page.goto('/');await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();await page.locator('input[type=file]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...backup,extras:{'rihla-v2':'invalid'}}))});await expect(page.getByRole('status')).toHaveText('ملف غير صالح');expect(await page.evaluate(()=>localStorage.getItem('rihla-v2'))).toBeNull()});

test('reject invalid prayer location in backup',async({page})=>{
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 await page.locator('input[type=file]').setInputFiles({name:'invalid-location.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...backup,extras:{...extras,'rihla-v4-prayer-location':JSON.stringify({latitude:91,longitude:32,method:'13'})}}))});
 await expect(page.getByRole('status')).toHaveText('ملف غير صالح');
});

test('migrate legacy state once and preserve both copies',async({page})=>{
 await page.goto('/');
 const legacy=JSON.stringify({...state,theme:'light'});
 await page.evaluate(raw=>{localStorage.removeItem('rihla-v4-preview');localStorage.setItem('rihla-v2',raw)},legacy);
 await page.reload();
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-v4-preview'))).toBe(legacy);
 await page.evaluate(raw=>localStorage.setItem('rihla-v4-preview',raw),JSON.stringify(state));
 await page.reload();
 await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark');
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v2'))).toBe(legacy);
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 await expect(page.getByRole('button',{name:'تصدير البيانات القديمة',exact:true})).toBeVisible();
});
test('reject invalid reading position without replacing stored state',async({page})=>{
 await page.goto('/');
 const raw=JSON.stringify(state);
 await page.evaluate(raw=>localStorage.setItem('rihla-v4-preview',raw),raw);
 await page.reload();
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 await page.locator('input[type=file]').setInputFiles({name:'invalid-reading.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...backup,extras:{...extras,'rihla-v4-reading-position':JSON.stringify({surah:115,ayah:1})}}))});
 await expect(page.getByRole('status')).toHaveText('ملف غير صالح');
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-preview'))).toBe(raw);
});

test('failed state write preserves previously saved data',async({page})=>{
 await page.goto('/');
 const raw=JSON.stringify({...state,theme:'light'});
 await page.evaluate(raw=>localStorage.setItem('rihla-v4-preview',raw),raw);
 await page.reload();
 await page.evaluate(()=>{
  const original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k==='rihla-v4-preview')throw new DOMException('Test quota','QuotaExceededError');return original.call(this,k,v)};
 });
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 await page.getByRole('checkbox',{name:'الوضع الداكن'}).click();
 await expect(page.getByRole('alert')).toHaveText('تعذر حفظ بيانات رحلة');
 await expect(page.getByRole('checkbox',{name:'الوضع الداكن'})).not.toBeChecked();
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-preview'))).toBe(raw);
});
test('restore rolls back when a storage write fails once',async({page})=>{
 await page.goto('/');
 const raw=JSON.stringify({...state,theme:'light'});
 await page.evaluate(raw=>{localStorage.setItem('rihla-v4-preview',raw);localStorage.setItem('rihla-v4-method','3')},raw);
 await page.reload();
 await page.evaluate(()=>{
  const original=Storage.prototype.setItem;let failed=false;
  Storage.prototype.setItem=function(k,v){if(k==='rihla-v4-preview'&&!failed){failed=true;throw new DOMException('Test quota','QuotaExceededError')}return original.call(this,k,v)};
 });
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 page.once('dialog',d=>d.accept());
 await page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await expect(page.getByRole('status')).toHaveText('تعذر حفظ النسخة المستوردة');
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-preview'))).toBe(raw);
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-method'))).toBe('3');
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-reading-position'))).toBeNull();
});

const readerExtras={
 'rihla-mushaf-preview-bookmarks-v1':'["2:255"]',
 'rihla-mushaf-preview-page':'42',
 'rihla-mushaf-legacy-migrated-v1':'1',
 'rihla-mushaf-preview-theme-v1':'paper',
 'rihla-mushaf-tajweed-v1':'off'
};
test('export and restore independent reader on a clean device without resurrecting deleted legacy bookmarks',async({page,browser,baseURL})=>{
 await page.goto('/');
 await page.evaluate(values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,v)},{...extras,...readerExtras});
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'تصدير البيانات',exact:true}).click()]);
 const stream=await download.createReadStream();
 const chunks:Buffer[]=[];for await(const chunk of stream)chunks.push(Buffer.from(chunk));
 const bytes=Buffer.concat(chunks),exported=JSON.parse(bytes.toString('utf8'));
 expect(exported.extras).toMatchObject({...extras,...readerExtras});
 expect(exported.extras).not.toHaveProperty('rihla-v4-religious-consent-v1');
 const fresh=await browser.newContext({baseURL,serviceWorkers:'block'});
 try{
  const restored=await fresh.newPage();
  await restored.goto('/');
  await restored.evaluate(()=>localStorage.setItem('rihla-v4-religious-consent-v1','accepted'));
  await restored.reload();
  await restored.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
  restored.once('dialog',d=>d.accept());
  await Promise.all([restored.waitForEvent('framenavigated',{predicate:frame=>frame===restored.mainFrame()}),restored.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:bytes})]);
  await expect(restored.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true})).toBeVisible();
  await expect.poll(()=>restored.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(readerExtras))).toEqual(readerExtras);
  await restored.route('**/api/mushaf/*',r=>r.fulfill({status:503,body:'{}'}));
  await restored.goto('/?section=quran');
  await expect(restored.getByRole('button',{name:'فتح التنقل'})).toBeVisible();
  await expect.poll(()=>restored.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(readerExtras))).toEqual(readerExtras);
 }finally{await fresh.close()}
});
test('reject invalid independent reader extras and consent injection',async({page})=>{
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 for(const [k,v] of [['rihla-mushaf-preview-bookmarks-v1','["114:7"]'],['rihla-mushaf-preview-page','605'],['rihla-mushaf-preview-page','01'],['rihla-mushaf-legacy-migrated-v1','0'],['rihla-mushaf-tajweed-v1','maybe'],['rihla-mushaf-preview-theme-v1','invalid'],['rihla-v4-religious-consent-v1','accepted']]){
  await page.locator('input[type=file]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...backup,extras:{[k]:v}}))});
  await expect(page.locator('input[type=file]')).toHaveValue('');
  await expect(page.getByRole('status')).toHaveText('ملف غير صالح');
 }
});
test('rollback restores previous independent reader data after partial write failure',async({page})=>{
 await page.goto('/');
 await page.evaluate(values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,v);localStorage.setItem('unrelated-key','keep');const original=Storage.prototype.setItem;let failed=false;Storage.prototype.setItem=function(k,v){if(k==='rihla-mushaf-preview-page'&&!failed){failed=true;throw new DOMException('Test quota','QuotaExceededError')}return original.call(this,k,v)}},readerExtras);
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 page.once('dialog',d=>d.accept());
 await page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...backup,extras:{...readerExtras,'rihla-mushaf-preview-bookmarks-v1':'["1:1"]','rihla-mushaf-preview-page':'99'}}))});
 await expect(page.getByRole('status')).toHaveText('تعذر حفظ النسخة المستوردة');
 expect(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(readerExtras))).toEqual(readerExtras);
 expect(await page.evaluate(()=>localStorage.getItem('unrelated-key'))).toBe('keep');
});

test('legacy V1 backup restores and migrates reader data once without duplicate bookmarks',async({page})=>{
 await page.goto('/');
 await page.evaluate(values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,v)},readerExtras);
 await page.getByRole('navigation').getByRole('button',{name:'المزيد',exact:true}).click();
 page.once('dialog',d=>d.accept());
 await Promise.all([page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame()}),page.locator('input[type=file]').setInputFiles({name:'legacy-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))})]);
 await expect(page.getByRole('navigation').getByRole('button',{name:'اليوم',exact:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-mushaf-legacy-migrated-v1'))).toBeNull();
 await page.route('**/api/mushaf/*',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto('/?section=quran');
 await expect(page.getByRole('button',{name:'فتح التنقل'})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-mushaf-preview-bookmarks-v1'))).toBe('["1:1"]');
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-mushaf-legacy-migrated-v1'))).toBe('1');
 await page.reload();
 await expect(page.getByRole('button',{name:'فتح التنقل'})).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('rihla-mushaf-preview-bookmarks-v1'))).toBe('["1:1"]');
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-religious-consent-v1'))).toBe('accepted');
});
