import {test,expect} from '@playwright/test';
for(const width of [320,360,412])test('compact dashboard at '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto('/');
 await expect(page.locator('.v4-prayer-list')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'مواقيت الصلاة والأذكار'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:test.info().outputPath('dashboard-'+width+'.png'),fullPage:true});
 await page.getByRole('button',{name:'متابعة الختمة',exact:true}).click();
 await expect(page.getByRole('navigation').getByRole('button',{name:'رحلتي',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByRole('button',{name:'الختمة',exact:true})).toBeVisible();
});
