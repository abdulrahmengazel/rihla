import {test,expect} from '@playwright/test';
import {migrateLegacyReaderData,PAGE_KEY} from '../src/quran/mushaf-legacy-migration';
import {BOOKMARK_KEY} from '../src/quran/mushaf-bookmarks';
import {storageKeys} from '../src/storage';
test.use({serviceWorkers:'block'});
test('legacy saved position and verse bookmarks survive the reader replacement',async({page})=>{
 await page.route('**/api/mushaf/*',r=>r.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:''}));
 await page.goto('/');
 await page.evaluate(({keys})=>{
  localStorage.setItem(keys.bookmarks,'["1","8","6236"]');
  localStorage.setItem(keys.readingPosition,'{"surah":3,"ayah":1}');
 },{keys:{bookmarks:storageKeys.bookmarks,readingPosition:storageKeys.readingPosition}});
 await page.getByRole('navigation').getByRole('button',{name:'القرآن',exact:true}).click();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await expect(page.getByText('50 / 604',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'إغلاق',exact:true}).click();
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'[]'),BOOKMARK_KEY)).toEqual(['1:1','2:1','114:6']);
 expect(await page.evaluate(key=>localStorage.getItem(key),storageKeys.bookmarks)).toBe('["1","8","6236"]');
 await page.locator('.mushaf-preview-reading').focus();
 await page.locator('.mushaf-preview-reading').press('ArrowRight');
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('rihla-mushaf-preview-page'))).toBe('51');
 await page.reload();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await expect(page.getByText('51 / 604',{exact:true})).toBeVisible();
});
test('migration preserves an existing new page and does not reimport removed bookmarks',()=>{
 const map=new Map<string,string>([[PAGE_KEY,'99'],[BOOKMARK_KEY,'["1:2"]'],[storageKeys.bookmarks,'["1"]']]);
 const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)}} as Storage;
 migrateLegacyReaderData(storage);
 expect(map.get(PAGE_KEY)).toBe('99');
 expect(JSON.parse(map.get(BOOKMARK_KEY)!)).toEqual(['1:2','1:1']);
 map.set(BOOKMARK_KEY,'["1:2"]');
 migrateLegacyReaderData(storage);
 expect(map.get(BOOKMARK_KEY)).toBe('["1:2"]');
});
