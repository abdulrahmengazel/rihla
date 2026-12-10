import {test,expect} from '@playwright/test';

for(const width of [320,360,390,412,1280])test('focused dashboard at '+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.goto('/');
 await expect(page.locator('.rds-appbar')).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'اليوم',exact:true})).toHaveCount(1);
 await expect(page.locator('input[type=date]')).toHaveCount(0);
 await expect(page.getByRole('checkbox',{name:'تسجيل صلاة الفجر',exact:true})).toHaveCount(0);
 const strip=page.getByRole('list',{name:'مواقيت الصلوات الخمس'});
 await expect(strip).toHaveCount(0);
 await expect(page.getByText('حدد موقعك لعرض المواقيت',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'فتح المصحف',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'متابعة الختمة',exact:true})).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:test.info().outputPath('dashboard-focused-'+width+'.png'),fullPage:true});
 await page.getByText('أنشطتي وسجلاتي',{exact:true}).click();
 await page.getByRole('button',{name:'متابعة الختمة',exact:true}).click();
 await expect(page.getByRole('navigation').getByRole('button',{name:'رحلتي',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByRole('button',{name:'الختمة',exact:true})).toHaveAttribute('aria-pressed','true');
});
