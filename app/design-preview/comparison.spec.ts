import { expect, test } from '@playwright/test';

for (const width of [320, 390, 1280]) {
  test('baseline and candidate visual evidence at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
    for (const design of ['baseline', 'candidate']) {
      await page.goto('/design-preview/shell.html?design=' + design);
      const root = page.locator('.rds');
      await expect(root).toHaveAttribute('dir', 'rtl');
      await expect(root).toHaveCSS('padding', '0px');
      const shell = page.locator('.rds-shell');
      const bounds = await shell.boundingBox();
      expect(bounds).not.toBeNull();
      expect(Math.abs(bounds!.x)).toBeLessThan(1);
      expect(Math.abs(bounds!.width - width)).toBeLessThan(1);
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') await page.getByRole('button', { name: 'تبديل المظهر' }).click();
        await expect(root).toHaveAttribute('data-theme', theme);
        for (const section of ['اليوم', 'الصلاة', 'البرامج', 'الملاحظات', 'الإحصاءات']) {
          await page.getByRole('navigation', { name: 'التنقل الرئيسي' }).getByRole('button', { name: section, exact: true }).click();
          await expect(page.getByRole('heading', { level: 1, name: section, exact: true })).toBeVisible();
          await page.evaluate(() => document.fonts.ready);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
          await info.attach([design, theme, width, section].join('-'), { body: await page.screenshot({ fullPage: true, animations: 'disabled' }), contentType: 'image/png' });
        }
      }
    }
  });
}
