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
