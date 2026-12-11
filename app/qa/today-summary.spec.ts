import {test,expect} from '@playwright/test';
import {fresh,suggestedRizqProgram} from '../src/core/model';

test('fresh home offers no imposed program and opens adhkar',async({page})=>{
 await page.goto('/');
 await expect(page.getByText('برامجي النشطة',{exact:true})).toHaveCount(0);
 await expect(page.getByText('أسباب الرزق',{exact:true})).toHaveCount(0);
 await expect(page.getByText('حدد موقعك لعرض المواقيت',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'فتح الأذكار',exact:true}).click();
 await expect(page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true})).toHaveAttribute('aria-current','page');
});

test('suggested program activates only after explicit save',async({page})=>{
 await page.goto('/');
 await page.getByRole('navigation').getByRole('button',{name:'رحلتي',exact:true}).click();
 await page.getByRole('button',{name:'اختيار البرنامج المقترح',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'اسم البرنامج',exact:true})).toHaveValue('أسباب الرزق');
 await page.getByRole('button',{name:'إلغاء',exact:true}).click();
 await page.getByRole('navigation').getByRole('button',{name:'اليوم',exact:true}).click();
 await expect(page.getByText('برامجي النشطة',{exact:true})).toHaveCount(0);
 await page.getByRole('navigation').getByRole('button',{name:'رحلتي',exact:true}).click();
 await page.getByRole('button',{name:'اختيار البرنامج المقترح',exact:true}).click();
 await page.getByRole('button',{name:'حفظ البرنامج',exact:true}).click();
 await page.getByRole('navigation').getByRole('button',{name:'اليوم',exact:true}).click();
 await expect(page.getByText('أسباب الرزق',{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByText('أسباب الرزق',{exact:true})).toBeVisible();
});

test('existing saved program is preserved',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-09T10:00:00Z'));
 const state=fresh();
 state.start='2026-12-09';
 state.programs=[suggestedRizqProgram(state.start)];
 state.days[state.start]={values:{w0:1},notes:{note:'سجل سابق'},charity:[],read:20};
 await page.addInitScript(state=>{if(!localStorage.getItem('rihla-v4-preview'))localStorage.setItem('rihla-v4-preview',JSON.stringify(state))},state);
 await page.goto('/');
 await expect(page.getByText('أسباب الرزق',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('rihla-v4-preview')??'{}').days['2026-12-09'].notes.note)).toBe('سجل سابق');
});
