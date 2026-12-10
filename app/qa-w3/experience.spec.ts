import {test,expect} from '@playwright/test';

for(const width of [320,390,1280])for(const theme of ['light','dark'] as const){
 test('experience '+width+' '+theme,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.goto('/');
  const root=page.locator('.rds');
  const navigation=page.getByRole('navigation',{name:'التنقل الرئيسي'});
  const open=async(name:string)=>{
   const target=navigation.getByRole('button',{name,exact:true});
   await target.click();
   await expect(target).toHaveAttribute('aria-current','page');
  };
  await open('المزيد');
  await page.getByRole('checkbox',{name:'الوضع الداكن',exact:true}).setChecked(theme==='dark');
  await expect(root).toHaveAttribute('data-theme',theme);
  await expect(root).toHaveAttribute('dir','rtl');
  const capture=async(name:string)=>{
   await page.evaluate(()=>document.fonts.ready);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:test.info().outputPath('w3-'+name+'-'+width+'-'+theme+'.png'),fullPage:true});
  };
  const erase=page.getByRole('button',{name:'حذف بيانات رحلة المحلية',exact:true});
  await erase.scrollIntoViewIfNeeded();
  await erase.click({trial:true});
  await capture('settings');
  await open('اليوم');
  await expect(page.getByRole('button',{name:'فتح المصحف',exact:true})).toBeVisible();
  await capture('today');
  await open('العبادات');
  const worship=page.getByRole('group',{name:'أقسام العبادات'});
  await worship.getByRole('button',{name:'الأذكار',exact:true}).click();
  await expect(page.getByText('مكتبة الأذكار',{exact:true})).toBeVisible();
  await capture('adhkar');
  await worship.getByRole('button',{name:'الأدعية',exact:true}).click();
  await page.getByRole('textbox',{name:'البحث في الأدعية',exact:true}).fill('xyz-w3-no-match');
  await expect(page.getByText('لا توجد نتائج مطابقة',{exact:true})).toBeVisible();
  await capture('dua-empty');
  await open('رحلتي');
  const journey=page.getByRole('group',{name:'أقسام رحلتي'});
  await journey.getByRole('button',{name:'اليوميات',exact:true}).click();
  const note=page.getByRole('textbox',{name:'المحاسبة المسائية',exact:true});
  await note.scrollIntoViewIfNeeded();
  await note.click({trial:true});
  await note.fill('اختبار الوصول');
  await expect(note).toHaveValue('اختبار الوصول');
  await capture('journal');
  await journey.getByRole('button',{name:'الإحصائيات',exact:true}).click();
  await expect(page.getByText('إنجاز اليوم',{exact:true})).toBeVisible();
  await capture('stats');
 });
}
