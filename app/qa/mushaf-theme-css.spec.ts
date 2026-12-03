import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block',colorScheme:'light'});
test('official monochrome page follows theme without changing glyph geometry; colored page remains light',async({page})=>{
 await page.route('**/api/mushaf/*',r=>r.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:''}));
 await page.goto('/mushaf-preview.html?independent=1');
 await expect(page.getByRole('alert')).toBeVisible();
 // Isolated CSS contract: real glyphs and font integrity are covered by the live audit.
 await page.locator('.mushaf-preview-reading').evaluate(el=>{
  const sheet=document.createElement('article');sheet.className='mushaf-sheet';sheet.dataset.independent='true';sheet.dataset.tajweedMode='plain';sheet.style.setProperty('--mushaf-lines','1');
  sheet.innerHTML='<header class="mushaf-sheet-meta">Test</header><div class="mushaf-lines"><div class="mushaf-line"><span class="mushaf-glyph"><span class="mushaf-glyph-ink">Test glyph</span></span></div></div><footer class="mushaf-sheet-meta">1</footer>';el.replaceChildren(sheet);
 });
 const sheet=page.locator('.mushaf-sheet');
 const ink=sheet.locator('.mushaf-glyph-ink');
 const theme=async(value:string)=>{await page.locator('.mushaf-preview').evaluate((el,t)=>el.setAttribute('data-theme',t),value)};
 await theme('light');await expect(sheet).toHaveCSS('background-color','rgb(255, 255, 255)');await expect(ink).toHaveCSS('filter','brightness(0)');
 const bounds=await ink.boundingBox();
 await theme('paper');await expect(sheet).toHaveCSS('background-color','rgb(255, 246, 224)');await expect(ink).toHaveCSS('filter','brightness(0)');expect(await ink.boundingBox()).toEqual(bounds);
 await theme('dark');await expect(sheet).toHaveCSS('background-color','rgb(32, 35, 29)');await expect(ink).toHaveCSS('filter','brightness(0) invert(1)');expect(await ink.boundingBox()).toEqual(bounds);
 await theme('system');await page.emulateMedia({colorScheme:'dark'});await expect(sheet).toHaveCSS('background-color','rgb(32, 35, 29)');await expect(ink).toHaveCSS('filter','brightness(0) invert(1)');
 await sheet.evaluate(el=>el.setAttribute('data-tajweed-mode','color'));await expect(sheet).toHaveCSS('background-color','rgb(255, 255, 255)');await expect(ink).toHaveCSS('filter','none');
});