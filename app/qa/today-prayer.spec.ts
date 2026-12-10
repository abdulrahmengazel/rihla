import {test,expect} from '@playwright/test';

for(const width of [320,390,1280])test('today keeps prayer recording in worship at '+width,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.clock.setFixedTime(new Date('2026-12-09T10:00:00Z'));
 await page.goto('/');
 const navigation=page.getByRole('navigation',{name:'التنقل الرئيسي'});
 const prayer=page.getByRole('checkbox',{name:'تسجيل صلاة الفجر',exact:true});
 await expect(prayer).toHaveCount(0);
 await page.getByRole('button',{name:'مواقيت الصلاة والأذكار',exact:true}).click();
 await expect(prayer).not.toBeChecked();
 await prayer.check();
 await navigation.getByRole('button',{name:'اليوم',exact:true}).click();
 await expect(prayer).toHaveCount(0);
 await expect(page.getByRole('progressbar',{name:'الصلوات المسجلة'})).toHaveAttribute('value','1');
 await page.reload();
 await page.getByRole('button',{name:'مواقيت الصلاة والأذكار',exact:true}).click();
 await expect(prayer).toBeChecked();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
