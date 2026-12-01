import {test,expect} from '@playwright/test';
import {fontUrl} from '../src/quran/mushaf-fonts';
test.use({serviceWorkers:'block'});
test('QCF4 font addresses follow source naming and reject unknown fonts',()=>{
 expect(fontUrl('QCF4_Hafs_01')).toContain('/QCF4_Hafs_01_W.woff2');
 expect(fontUrl('QCF4_QBSML')).toContain('/QCF4_QBSML.woff2');
 expect(()=>fontUrl('QCF4_Hafs_48')).toThrow();
});
test('preview bounds navigation and remembers page; failed requests never display glyphs',async({page})=>{
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/main/pages/**',r=>r.fulfill({status:503,body:''}));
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
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/main/pages/**',r=>r.fulfill({json:data,headers:{'access-control-allow-origin':'*'}}));
 let requested=false;
 await page.route('https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@main/fonts-woff2/**',r=>{requested=true;return r.abort()});
 await page.goto('/mushaf-preview.html');
 await expect(page.getByRole('alert')).toContainText('تعذر عرض الصفحة');
 expect(requested).toBe(true);
 await expect(page.locator('.mushaf-glyph')).toHaveCount(0);
});
