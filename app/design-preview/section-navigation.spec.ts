import { expect, test } from '@playwright/test';

const groups = [
  { label: 'أقسام العبادات', status: 'قسم العبادة المحدد', items: [['الصلاة','prayer'],['الأذكار','adhkar'],['الأدعية','dua']] },
  { label: 'أقسام رحلتي', status: 'قسم الرحلة المحدد', items: [['البرامج','programs'],['العادات','habits'],['الخير','charity'],['الختمة','plan'],['اليوميات','journal'],['الإحصائيات','stats']] },
];

for (const width of [320, 390, 1280]) {
  test('shared section navigation at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/design-preview/catalog.html');
    for (const group of groups) {
      const nav = page.getByRole('group', { name: group.label, exact: true });
      await expect(nav.getByRole('button')).toHaveText(group.items.map(([label]) => label));
      for (const [label, id] of group.items) {
        const button = nav.getByRole('button', { name: label, exact: true });
        await button.focus();
        await page.keyboard.press('Enter');
        await expect(button).toBeFocused();
        await expect(button).toHaveAttribute('aria-pressed', 'true');
        await expect(nav.locator('button[aria-pressed="true"]')).toHaveCount(1);
        await expect(page.getByRole('status', { name: group.status })).toHaveText(id);
      }
    }
    await expect(page.getByRole('status', { name: groups[0].status })).toHaveText('dua');
    await page.getByRole('button', { name: 'داكن', exact: true }).click();
    await expect(page.locator('.rds')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('status', { name: groups[1].status })).toHaveText('stats');
    await page.getByRole('group', { name: groups[0].label }).getByRole('button', { name: 'الصلاة', exact: true }).click();
    await expect(page.getByRole('status', { name: groups[0].status })).toHaveText('prayer');
    await expect(page.getByRole('status', { name: groups[1].status })).toHaveText('stats');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
