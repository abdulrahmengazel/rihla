import {test,expect} from '@playwright/test';
import {mushafIndex,searchIndex,isIndexEntryOnPage} from '../src/quran/mushaf-index';
import {fontUrl} from '../src/quran/mushaf-fonts';
test.use({serviceWorkers:'block'});
test('QCF4 font addresses follow source naming and reject unknown fonts',()=>{
 expect(fontUrl('QCF4_Hafs_01')).toContain('/QCF4_Hafs_01_W.woff2');
 expect(fontUrl('QCF4_QBSML')).toContain('/QCF4_QBSML.woff2');
 expect(()=>fontUrl('QCF4_Hafs_48')).toThrow();
});
test('preview bounds navigation and remembers page; failed requests never display glyphs',async({page})=>{
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/**',r=>r.fulfill({status:503,body:''}));
 await page.goto('/mushaf-preview.html');
 await expect(page.getByRole('alert')).toContainText('تعذر عرض الصفحة');
 await expect(page.locator('.mushaf-glyph')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'السابق',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByLabel('رقم الصفحة').fill('٦٠٥');
 await page.getByRole('button',{name:'انتقال',exact:true}).click();
 await expect(page.getByText('أدخل رقماً من 1 إلى 604')).toBeVisible();
 await page.getByLabel('رقم الصفحة').fill('٦٠٤');
 await page.getByRole('button',{name:'انتقال',exact:true}).click();
 await expect(page.getByRole('button',{name:'التالي',exact:true})).toBeDisabled();
 await page.reload();
 await expect(page.getByRole('button',{name:'التالي',exact:true})).toBeDisabled();
});
test('glyphs remain hidden when the font cannot load',async({page})=>{
 const data={page:3,font:'QCF4_Hafs_01',surahs:[{id:2,name:'fixture',name_arabic:'fixture',verse_start:6,verse_end:6}],lines:Array.from({length:15},(_,i)=>({line:i+1,words:[{code:0xf100+i,char:String.fromCodePoint(0xf100+i),font:'QCF4_Hafs_01',text:'fixture',type:i===14?'end':'word',verse_key:'2:6',position:i+1}]}))};
 await page.addInitScript(()=>localStorage.setItem('rihla-mushaf-preview-page','3'));
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/**',r=>r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}}));
 let requested=false;
 await page.route('https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@5130511027e769f0a8f4eeb7f00f46bde3788d60/fonts-woff2/**',r=>{requested=true;return r.abort()});
 await page.goto('/mushaf-preview.html');
 await expect(page.getByRole('alert')).toContainText('تعذر عرض الصفحة');
 expect(requested).toBe(true);
 await expect(page.locator('.mushaf-glyph')).toHaveCount(0);
});

test('index contains all divisions, searchable Arabic names and QCF4 page ranges',()=>{
 expect([mushafIndex.surah.length,mushafIndex.juz.length,mushafIndex.hizb.length]).toEqual([114,30,60]);
 expect(searchIndex('surah','آل عِمران')[0]).toMatchObject({id:3,page:50});
 expect(searchIndex('juz','٣٠')[0]).toMatchObject({id:30,page:582});
 expect(searchIndex('hizb','٦٠')[0]).toMatchObject({id:60,key:'87:1'});
 expect(mushafIndex.surah[79]).toMatchObject({id:80,page:585,lastPage:586});
 expect(isIndexEntryOnPage(mushafIndex.surah[79],586)).toBe(true);
 expect(isIndexEntryOnPage(mushafIndex.surah[80],586)).toBe(true);
 expect(searchIndex('surah','not-found')).toEqual([]);
 for(const kind of Object.keys(mushafIndex) as (keyof typeof mushafIndex)[])for(const entry of mushafIndex[kind]){expect(entry.page).toBeGreaterThanOrEqual(1);expect(entry.lastPage).toBeGreaterThanOrEqual(entry.page);expect(entry.lastPage).toBeLessThanOrEqual(604)}
});
test('index navigation works while page service is unavailable',async({page})=>{
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/**',r=>r.fulfill({status:503,body:''}));
 await page.goto('/mushaf-preview.html');
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByLabel('البحث في الفهرس').fill('آل عِمران');
 await page.getByRole('button',{name:/آل عمران/}).click();
 await expect(page.getByText('50 / 604',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await expect(page.getByRole('button',{name:/آل عمران/})).toHaveAttribute('aria-current','location');
 await page.getByRole('button',{name:'الأجزاء',exact:true}).click();
 await page.getByLabel('البحث في الفهرس').fill('٣٠');
 await page.getByRole('button',{name:/الجزء 30/}).click();
 await expect(page.getByText('582 / 604',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByRole('button',{name:'الأحزاب',exact:true}).click();
 await page.getByLabel('البحث في الفهرس').fill('٦٠');
 await page.getByRole('button',{name:/الحزب 60/}).click();
 await expect(page.getByText('591 / 604',{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByText('591 / 604',{exact:true})).toBeVisible();
});
