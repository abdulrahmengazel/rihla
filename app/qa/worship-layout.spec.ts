import {test,expect} from '@playwright/test';

for(const width of [320,390,1280])test('worship layout and navigation at '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();
 const nav=page.getByRole('group',{name:'أقسام العبادات',exact:true});
 const checkLayout=async(name:string)=>{
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await expect(nav.locator('button[aria-pressed="true"]')).toHaveCount(1);
  await page.screenshot({path:test.info().outputPath('worship-'+name+'-'+width+'.png'),fullPage:true});
 };
 await expect(nav.getByRole('button',{name:'الصلاة',exact:true})).toHaveAttribute('aria-pressed','true');
 const prayer=page.getByRole('checkbox',{name:'تسجيل صلاة الفجر',exact:true});
 await prayer.check();
 await expect(prayer).toBeChecked();
 await checkLayout('prayer');
 await nav.getByRole('button',{name:'الأذكار',exact:true}).click();
 await expect(page.getByText('مكتبة الأذكار',{exact:true})).toBeVisible();
 await checkLayout('adhkar');
 await page.getByRole('button',{name:'فتح الأذكار',exact:true}).first().click();
 const counter=page.getByRole('button',{name:'زيادة العداد',exact:true});
 await expect(counter).toBeVisible();
 await counter.click();
 await expect(counter).toBeVisible();
 await checkLayout('counter');
 await nav.getByRole('button',{name:'الأدعية',exact:true}).click();
 await expect(page.getByRole('heading',{name:'مكتبة الأدعية',exact:true})).toBeVisible();
 const search=page.getByRole('textbox',{name:'البحث في الأدعية',exact:true});
 await search.fill('xyz-no-match-2026');
 await expect(page.getByText('لا توجد نتائج مطابقة',{exact:true})).toBeVisible();
 await search.clear();
 await expect(page.locator('.rihla-dua-results > *').first()).toBeVisible();
 await checkLayout('dua');
 await nav.getByRole('button',{name:'الصلاة',exact:true}).click();
 await expect(prayer).toBeChecked();
});
