import { expect, test } from '@playwright/test';

const pairs = [
  ['on-primary', 'primary', 4.5],
  ['on-container', 'container', 4.5],
  ['ink', 'surface', 4.5],
  ['ink', 'panel', 4.5],
  ['on-secondary', 'secondary', 4.5],
  ['error', 'surface', 4.5],
  ['primary', 'surface', 4.5],
  ['primary', 'panel', 4.5],
  ['on-accent', 'accent', 4.5],
  ['on-gold', 'gold', 4.5],
  ['outline', 'surface', 3],
  ['outline', 'panel', 3],
] as const;

function luminance(hex: string) {
  const rgb = hex.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!rgb) throw Error('Expected six-digit semantic color: ' + hex);
  const [r, g, b] = rgb.slice(1).map(x => {
    const value = parseInt(x, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const width of [320, 390, 1280]) {
  test('light/dark contrast, RTL, targets and layout at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/design-preview/');
    const root = page.locator('.rds');
    await expect(root).toHaveAttribute('dir', 'rtl');
    for (const [theme, label] of [['light', 'فاتح'], ['dark', 'داكن']]) {
      const themeButton = page.getByRole('button', { name: label, exact: true });
      await themeButton.click();
      // Measure settled targets, not the transient :active scale animation.
      await expect(themeButton).toHaveCSS('transform', 'none');
      await expect(root).toHaveAttribute('data-theme', theme);
      await page.evaluate(() => document.fonts.ready);
      const colors = await root.evaluate((node, roles) => Object.fromEntries(roles.map(role => [role, getComputedStyle(node).getPropertyValue('--' + role).trim()])), [...new Set(pairs.flatMap(([a, b]) => [a, b]))]);
      const ratios = pairs.map(([a, b, minimum]) => {
        const l1 = luminance(colors[a]), l2 = luminance(colors[b]);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        expect(ratio, a + '/' + b).toBeGreaterThanOrEqual(minimum);
        return { foreground: a, background: b, ratio, minimum };
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      for (const button of await page.getByRole('button').all()) {
        await expect(button).toHaveCSS('transform', 'none');
        const size = await button.evaluate(node => ({ width: node.offsetWidth, height: node.offsetHeight }));
        expect(size.height).toBeGreaterThanOrEqual(48);
        expect(size.width).toBeGreaterThanOrEqual(48);
        const box = await button.boundingBox();
        expect(box).not.toBeNull();
        // WebKit may quantize the visual rectangle by a fraction of a CSS pixel.
        expect(box!.height).toBeGreaterThanOrEqual(48 - 0.01);
        expect(box!.width).toBeGreaterThanOrEqual(48 - 0.01);
      }
      await expect(page.locator('.d1-number').first()).toHaveCSS('direction', 'ltr');
      await info.attach(theme + '-' + width + '-contrast', { body: JSON.stringify(ratios, null, 2), contentType: 'application/json' });
      await info.attach(theme + '-' + width, { body: await page.screenshot({ fullPage: true, animations: 'disabled' }), contentType: 'image/png' });
    }
  });
}

test('system appearance, focus, disabled, interactions and reduced motion', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/design-preview/');
  await page.getByRole('button', { name: 'النظام', exact: true }).click();
  await expect(page.locator('.rds')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await expect(page.locator('.rds')).toHaveAttribute('data-theme', 'light');
  const increase = page.getByRole('button', { name: 'زيادة', exact: true });
  // Pointer interaction followed by programmatic focus does not guarantee :focus-visible.
  // Navigate with the keyboard from the last appearance control instead.
  await page.getByRole('button', { name: 'النظام', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(increase).toBeFocused();
  expect(await increase.evaluate(node => node.matches(':focus-visible'))).toBe(true);
  await expect(increase).toHaveCSS('outline-style', 'solid');
  await expect(increase).toHaveCSS('transition-duration', '0s');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '13');
  await expect(page.getByRole('button', { name: 'معطل' })).toBeDisabled();
  await expect(page.getByRole('textbox', { name: 'حقل مطلوب' })).toHaveAttribute('aria-invalid', 'true');
});
