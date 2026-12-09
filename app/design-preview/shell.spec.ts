import { expect, test } from '@playwright/test';

for (const width of [320, 1280]) {
  test('adaptive shell and templates at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:800});
    await page.goto('/design-preview/shell.html');
    const nav = page.getByRole('navigation',{name:'التنقل الرئيسي'});
    await expect(nav.getByRole('button',{name:'اليوم',exact:true})).toHaveAttribute('aria-current','page');
    await expect(nav).toHaveCSS('flex-direction',width<600?'row':'column');
    await page.getByRole('button',{name:'تبديل المظهر'}).click();
    await expect(page.locator('.rds')).toHaveAttribute('data-theme','dark');
    await nav.getByRole('button',{name:'الصلاة',exact:true}).click();
    await page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'}).check();
    await nav.getByRole('button',{name:'البرامج',exact:true}).click();
    await page.getByRole('checkbox',{name:'مهمة تجريبية'}).check();
    await expect(page.getByRole('progressbar',{name:'أيام البرنامج'})).toHaveAttribute('value','1');
    await nav.getByRole('button',{name:'الملاحظات',exact:true}).click();
    await page.getByRole('textbox',{name:'ماذا تعلمت اليوم؟'}).fill('ملاحظة اختبار');
    await page.getByRole('button',{name:'حفظ الملاحظة'}).click();
    await expect(page.getByRole('region',{name:'الملاحظات السابقة'}).getByText('ملاحظة اختبار',{exact:true})).toBeVisible();
    await nav.getByRole('button',{name:'الإحصاءات',exact:true}).click();
    await expect(page.getByRole('heading',{name:'نشاط تجريبي'})).toBeVisible();
    await nav.getByRole('button',{name:'الصلاة',exact:true}).click();
    await expect(page.getByRole('checkbox',{name:'تسجيل صلاة الفجر'})).toBeChecked();
    await nav.getByRole('button',{name:'الملاحظات',exact:true}).click();
    await expect(page.getByRole('region',{name:'الملاحظات السابقة'}).getByText('ملاحظة اختبار',{exact:true})).toBeVisible();
    await expect(page.getByRole('textbox',{name:'ماذا تعلمت اليوم؟'})).toHaveValue('ملاحظة اختبار');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
