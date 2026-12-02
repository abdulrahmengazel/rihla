import {test,expect} from '@playwright/test';
import {createQfClient} from '../server/qf-content.mjs';
test.skip(process.env.RIHLA_LIVE_BROWSER!=='true','Requires explicitly enabled authenticated live audit');
test('official content and fonts render without legacy requests',async({page})=>{
 test.setTimeout(180000);
 const client=createQfClient({clientId:process.env.QF_CLIENT_ID,clientSecret:process.env.QF_CLIENT_SECRET});
 const legacy=[];const received=new Map();
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(/quran-qcf4|qpc-v4-mushaf-bundle/i.test(url.href)){legacy.push(url.hostname);await route.abort();return}
  const match=url.pathname.match(/^\/api\/mushaf\/(\d+)$/);
  if(match){
   const n=Number(match[1]);
   try{const data=await client.page(n);received.set(n,data.words.length);await route.fulfill({status:200,contentType:'application/json',headers:{'cache-control':'no-store'},body:JSON.stringify(data)})}
   catch{await route.fulfill({status:502,contentType:'application/json',body:'{}'})}
   return;
  }
  const font=url.pathname.match(/^\/api\/mushaf-font\/(\d+)$/);
  if(font){
   const rev=url.searchParams.get('rev');
   if(!/^[a-f0-9]{40}$/.test(rev??'')){await route.abort();return}
   const response=await route.fetch({url:'https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p'+font[1]+'.woff2?rihla_rev='+rev});
   await route.fulfill({response,headers:{'content-type':'font/woff2','cache-control':'no-store'}});return;
  }
  await route.continue();
 });
 await page.goto('/mushaf-preview.html?independent=1');
 for(const n of [1,2,604]){
  if(n!==1){
   await page.getByRole('button',{name:'فتح التنقل'}).click();
   await page.getByLabel('رقم الصفحة').fill(String(n));
   await page.getByRole('button',{name:'انتقال',exact:true}).click();
  }
  const sheet=page.locator('.mushaf-sheet[data-independent="true"][data-quran-source="quran-foundation"][data-page="'+n+'"]');
  await expect(sheet).toBeVisible({timeout:60000});
  await expect(sheet.locator('.mushaf-line')).toHaveCount(n<=2?8:15);
  expect(received.get(n)).toBeGreaterThan(0);
  await expect(sheet.locator('.mushaf-glyph[data-verse]')).toHaveCount(received.get(n));
  await expect(sheet.locator('[data-tajweed="true"]').first()).toBeVisible();
  const ink=sheet.locator('.mushaf-glyph-ink').first();
  const geometry=()=>sheet.locator('.mushaf-line .mushaf-glyph').evaluateAll(nodes=>nodes.map(el=>({text:el.textContent,verse:el.getAttribute('data-verse'),line:el.closest('.mushaf-line')?.getAttribute('data-line'),width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})));
  const before=await geometry();
  await page.getByRole('button',{name:'فتح التنقل'}).click();
  await page.getByRole('button',{name:'إيقاف التجويد الملون',exact:true}).click();
  await expect(sheet).toHaveAttribute('data-tajweed-mode','plain');
  await expect(sheet.locator('[data-tajweed="true"]')).toHaveCount(0);
  await expect(ink).toHaveCSS('filter','brightness(0)');
  const after=await geometry();
  expect(after).toEqual(before);
  await page.getByRole('button',{name:'فتح التنقل'}).click();
  await page.getByRole('button',{name:'تفعيل التجويد الملون',exact:true}).click();
  await expect(sheet).toHaveAttribute('data-tajweed-mode','color');
  await expect(ink).toHaveCSS('filter','none');
  expect(await geometry()).toEqual(before);
  expect(await page.evaluate(n=>['rihla-qf-color-'+n,'rihla-qf-uthmanic','rihla-qf-surah-names'].every(name=>Array.from(document.fonts).some(f=>f.family===name&&f.status==='loaded')),n)).toBe(true);
 }
 expect(legacy).toEqual([]);
});
