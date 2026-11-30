import {test,expect} from '@playwright/test';
test('today shows real daily summaries and links to adhkar',async({page})=>{
 await page.goto('/');
 await expect(page.getByText('ورد القرآن',{exact:true})).toBeVisible();
 await expect(page.getByText('أذكار اليوم',{exact:true})).toBeVisible();
 await expect(page.getByText('برامجي النشطة',{exact:true})).toBeVisible();
 await expect(page.getByText('أسباب الرزق',{exact:true})).toBeVisible();
 await expect(page.getByText('حدد موقعك لعرض المواقيت',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'فتح الأذكار',exact:true}).click();
 await expect(page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true})).toHaveAttribute('aria-current','page');
});
