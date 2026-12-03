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

test('mobile reader uses available height and opens drawer without focusing an input',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.route('**/api/mushaf/*',r=>r.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:''}));
 await page.goto('/mushaf-preview.html?source=qf&integrated=1');
 await expect(page.getByRole('alert')).toBeVisible();
 const menu=page.getByRole('button',{name:'فتح التنقل'});
 await menu.click();
 await expect(page.getByRole('button',{name:'إغلاق',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.activeElement instanceof HTMLInputElement)).toBe(false);
 const input=page.getByLabel('رقم الصفحة');
 await input.click();
 await expect(input).toBeFocused();
 await page.getByRole('button',{name:'إغلاق',exact:true}).click();
 // CSS sizing contract independent of remote font availability.
 await page.locator('.mushaf-preview-reading').evaluate(el=>{
  const sheet=document.createElement('article');sheet.className='mushaf-sheet';sheet.dataset.independent='true';sheet.dataset.tajweedMode='plain';sheet.style.setProperty('--mushaf-lines','15');
  sheet.innerHTML='<header class="mushaf-sheet-meta">Test</header><div class="mushaf-lines"></div><footer class="mushaf-sheet-meta">1</footer>';
  el.replaceChildren(sheet);
 });
 const sheet=page.locator('.mushaf-sheet');
 const box=await sheet.boundingBox();
 const section=await page.locator('.mushaf-preview-reading').boundingBox();
 expect(box).not.toBeNull();expect(section).not.toBeNull();
 expect(box!.width).toBeGreaterThanOrEqual(384);
 expect(box!.height).toBeGreaterThanOrEqual(830);
 const player=page.locator('.mushaf-audio summary');
 const audioBox=await player.boundingBox();const footerBox=await sheet.locator('footer').boundingBox();
 expect(audioBox).not.toBeNull();expect(footerBox).not.toBeNull();
 expect(audioBox!.y).toBeGreaterThanOrEqual(footerBox!.y+footerBox!.height-1);
 expect(audioBox!.y+audioBox!.height).toBeLessThanOrEqual(box!.y+box!.height);
 await expect(page.locator('.mushaf-preview-toolbar,.mushaf-tajweed-status')).toHaveCount(0);
 const menuBox=await menu.boundingBox();expect(menuBox!.x).toBeGreaterThan(320);
 await player.click();const panel=await page.locator('.mushaf-audio-panel').boundingBox();expect(panel!.y+panel!.height).toBeLessThanOrEqual(audioBox!.y);
 await player.click();
 expect(Math.abs(box!.y-section!.y)).toBeLessThanOrEqual(3);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('official page data and fonts start loading in parallel',async({page})=>{
 let apiStarted=false,fontStarted=false;
 let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve});
 await page.route('**/api/mushaf/*',async r=>{apiStarted=true;await gate;await r.abort().catch(()=>{})});
 await page.route('https://verses.quran.foundation/**',async r=>{fontStarted=true;await gate;await r.abort().catch(()=>{})});
 try{
  await page.goto('/mushaf-preview.html?independent=1');
  await expect.poll(()=>apiStarted&&fontStarted).toBe(true);
 }finally{release()}
 await expect(page.getByRole('alert')).toBeVisible();
});


test('green page ornament is non-interactive and does not change the reading geometry',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.route('**/api/mushaf/*',r=>r.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:''}));
 await page.goto('/mushaf-preview.html?source=qf&integrated=1');
 await expect(page.getByRole('alert')).toBeVisible();
 await page.locator('.mushaf-preview-reading').evaluate(el=>{
  const sheet=document.createElement('article');
  sheet.className='mushaf-sheet';sheet.dataset.independent='true';sheet.dataset.tajweedMode='color';sheet.style.setProperty('--mushaf-lines','15');
  sheet.innerHTML='<header class="mushaf-sheet-meta">Test</header><div class="mushaf-lines"></div><footer class="mushaf-sheet-meta">1</footer>';
  el.replaceChildren(sheet);
 });
 const sheet=page.locator('.mushaf-sheet');
 const lines=sheet.locator('.mushaf-lines');
 const frame=await sheet.evaluate(el=>{
  const s=getComputedStyle(el,'::before');
  return {position:s.position,pointerEvents:s.pointerEvents,borderWidth:parseFloat(s.borderTopWidth),source:s.borderImageSource};
 });
 expect(frame.position).toBe('absolute');
 expect(frame.pointerEvents).toBe('none');
 expect(frame.borderWidth).toBeGreaterThanOrEqual(4);
 expect(frame.borderWidth).toBeLessThanOrEqual(6);
 expect(frame.source).not.toBe('none');
 const pageBox=await sheet.boundingBox(),lineBox=await lines.boundingBox();
 const disable=await page.addStyleTag({content:'.mushaf-sheet::before{display:none!important}'});
 expect(await sheet.boundingBox()).toEqual(pageBox);
 expect(await lines.boundingBox()).toEqual(lineBox);
 await disable.evaluate(el=>el.remove());
 await expect(page.getByRole('button',{name:'فتح التنقل'})).toBeEnabled();
});
