import { expect, test } from '@playwright/test';

for (const width of [320, 390, 1280]) {
  test('catalog layout and interaction at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/design-preview/catalog.html');
    await expect(page.locator('.rds')).toHaveAttribute('dir', 'rtl');
    await page.getByRole('button', { name: 'داكن', exact: true }).click();
    await expect(page.locator('.rds')).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByRole('button', { name: 'معطل' })).toBeDisabled();
    const field = page.getByRole('textbox', { name: 'عنوان', exact: true });
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription('العنوان مطلوب');
    await field.fill('اختبار');
    await expect(field).toHaveAttribute('aria-invalid', 'false');
    await expect(field).toHaveAccessibleName('عنوان');
    await expect(field).toHaveAccessibleDescription('');
    await page.getByRole('button', { name: 'خطأ', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('تعذر تحميل المحتوى');
    await page.getByRole('button', { name: 'إعادة المحاولة' }).click();
    await expect(page.getByText('المحتوى جاهز')).toBeVisible();
    await page.getByRole('checkbox', { name: 'تسجيل صلاة الفجر' }).check();
    await expect(page.getByRole('checkbox', { name: 'تسجيل صلاة الفجر' })).toBeChecked();
    await page.getByRole('button', { name: '+1', exact: true }).click();
    await expect(page.getByRole('progressbar', { name: 'التقدم', exact: true })).toHaveAttribute('value', '1');
    await page.getByRole('button', { name: 'عرض رسالة' }).click();
    await expect(page.getByText('تم الإجراء')).toBeVisible();
    await page.getByRole('button', { name: 'إغلاق الرسالة' }).click();
    await expect(page.getByText('تم الإجراء')).toHaveCount(0);
    for (const [trigger, title] of [['فتح الحوار', 'حوار تجريبي'], ['فتح اللوحة', 'لوحة تجريبية']]) {
      const button = page.getByRole('button', { name: trigger });
      await button.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: title });
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();
      await expect(button).toBeFocused();
    }
  });
}

test('domain and analytics catalog interactions', async ({ page }) => {
  await page.goto('/design-preview/catalog.html');
  await page.getByRole('button', { name: 'زيادة العداد' }).click();
  await expect(page.getByRole('progressbar', { name: 'تقدم الذكر' })).toHaveAttribute('value', '1');
  await page.getByRole('button', { name: 'حفظ الدعاء' }).click();
  await expect(page.getByRole('button', { name: 'إزالة الدعاء من المفضلة' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('checkbox', { name: 'الخطوة الأولى' }).check();
  await expect(page.getByRole('progressbar', { name: 'أيام البرنامج' })).toHaveAttribute('value', '1');
  await page.getByRole('button', { name: 'حذف عمل الخير' }).click();
  await expect(page.getByText('عمل خير تجريبي')).toHaveCount(0);
  const day = page.getByRole('button', { name: /^2026-12-10:/ });
  await day.click();
  await expect(day).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('لا تتوفر بيانات كافية للمقارنة')).toBeVisible();
});

for (const width of [390, 1280]) {
  test('navigation and templates at ' + width, async ({ page }) => {
    await page.setViewportSize({width,height:800});
    await page.goto('/design-preview/catalog.html');
    const nav = page.getByRole('navigation',{name:'تنقل تجريبي'});
    await nav.getByRole('button',{name:'المزيد التجريبي'}).click();
    await expect(nav.getByRole('button',{name:'المزيد التجريبي'})).toHaveAttribute('aria-current','page');
    await expect(nav.getByRole('button',{name:'الرئيسية التجريبية'})).not.toHaveAttribute('aria-current','page');
    await page.getByRole('button',{name:'فتح التفاصيل التجريبية'}).click();
    await expect(page.getByText('تفاصيل تجريبية',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'رجوع إلى القائمة'}).click();
    await expect(page.getByRole('button',{name:'فتح التفاصيل التجريبية'})).toBeVisible();
    await page.getByRole('checkbox',{name:'تفعيل خيار العرض'}).check();
    await expect(page.getByRole('checkbox',{name:'تفعيل خيار العرض'})).toBeChecked();
    await page.getByRole('button',{name:'تبديل عناصر القائمة'}).click();
    await expect(page.getByText('القائمة التجريبية فارغة')).toBeVisible();
    await page.getByRole('button',{name:'تبديل عناصر القائمة'}).click();
    await expect(page.getByText('عنصر تجريبي',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'فتح الأذكار',exact:true}).last().click();
    await expect(page.getByText('تفاصيل فئة الأذكار')).toBeVisible();
    await page.getByRole('button',{name:'العودة إلى الأذكار'}).click();
    await expect(page.getByText('فئة أذكار تجريبية')).toBeVisible();
    await expect(page.getByRole('button',{name:'إعدادات تجريبية'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
