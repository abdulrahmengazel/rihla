import {test,expect} from '@playwright/test';

test('reading goal is optional, persists and can stop without losing readings',async({page})=>{
 await page.goto('/');
 const nav=page.getByRole('navigation',{name:'التنقل الرئيسي'});
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 await expect(page.getByRole('progressbar',{name:'تقدم ورد اليوم'})).toHaveCount(0);
 await nav.getByRole('button',{name:'رحلتي',exact:true}).click();
 await button('الختمة').click();
 await page.getByRole('spinbutton',{name:'المقدار اليومي'}).fill('10');
 await page.getByRole('combobox',{name:'الوحدة'}).selectOption('pages');
 await page.getByRole('spinbutton',{name:'المدة (0 مستمر)'}).fill('14');
 await button('تفعيل الورد').click();
 await page.getByRole('spinbutton',{name:'المقدار المقروء'}).fill('4');
 await nav.getByRole('button',{name:'اليوم',exact:true}).click();
 await expect(page.getByRole('progressbar',{name:'تقدم ورد اليوم'})).toHaveAttribute('value','4');
 await page.reload();
 await expect(page.getByRole('progressbar',{name:'تقدم ورد اليوم'})).toHaveAttribute('value','4');
 await button('تسجيل القراءة').click();
 page.once('dialog',d=>d.accept());
 await button('إيقاف الورد').click();
 await page.getByText('سجل الأوراد',{exact:true}).click();
 await expect(page.getByText(/4 صفحة · الهدف 10/)).toBeVisible();
 await nav.getByRole('button',{name:'اليوم',exact:true}).click();
 await expect(page.getByRole('progressbar',{name:'تقدم ورد اليوم'})).toHaveCount(0);
});

test('pausing and resuming a program preserves the saved program',async({page})=>{
 await page.goto('/');
 const nav=page.getByRole('navigation',{name:'التنقل الرئيسي'});
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 await nav.getByRole('button',{name:'رحلتي',exact:true}).click();
 await button('اختيار البرنامج المقترح').click();
 await button('حفظ البرنامج').click();
 await button('إيقاف البرنامج').click();
 await expect(page.getByText('متوقف',{exact:true})).toBeVisible();
 await nav.getByRole('button',{name:'اليوم',exact:true}).click();
 await expect(page.getByText('برامجي النشطة',{exact:true})).toHaveCount(0);
 await page.reload();
 await nav.getByRole('button',{name:'رحلتي',exact:true}).click();
 await button('استئناف البرنامج').click();
 await nav.getByRole('button',{name:'اليوم',exact:true}).click();
 await expect(page.getByText('أسباب الرزق',{exact:true})).toBeVisible();
});
