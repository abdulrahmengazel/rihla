import {test,expect} from '@playwright/test';
for(const width of [320,360,412])test('compact dashboard at '+width,async({page})=>{
 await page.setViewportSize({width,height:800});
 await page.goto('/');
 const list=page.locator('.v4-prayer-list');
 await expect(list.locator('.v4-prayer-row')).toHaveCount(5);
 const bounds=await list.boundingBox();
 expect(bounds).not.toBeNull();
 expect(bounds!.height).toBeLessThanOrEqual(340);
 await list.getByRole('checkbox').first().check();
 await expect(list.getByRole('checkbox').first()).toBeChecked();
 await page.reload();
 await expect(list.getByRole('checkbox').first()).toBeChecked();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:test.info().outputPath('dashboard-'+width+'.png'),fullPage:true});
 await page.getByRole('button',{name:'متابعة الختمة',exact:true}).click();
 await expect(page.getByRole('navigation').getByRole('button',{name:'رحلتي',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByRole('button',{name:'الختمة',exact:true})).toBeVisible();
});
