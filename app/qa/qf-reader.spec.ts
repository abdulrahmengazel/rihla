import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';
import {createQfClient} from '../server/qf-content.mjs';
import {QCF4_REVISION} from '../src/quran/mushaf-source';
test.use({serviceWorkers:'block',screenshot:'off',trace:'off',video:'off',viewport:{width:390,height:844}});
test('official source renders previously mismatched pages with live credentials and fonts',async({page})=>{
 test.setTimeout(240000);
 const c=createQfClient({clientId:process.env.QF_CLIENT_ID,clientSecret:process.env.QF_CLIENT_SECRET,scope:process.env.QF_SCOPE});
 const root=resolve('../qcf4-audit');
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/'+QCF4_REVISION+'/pages/**',r=>r.fulfill({path:resolve(root,'pages',new URL(r.request().url()).pathname.split('/').at(-1)!),contentType:'application/json',headers:{'access-control-allow-origin':'*'}}));
 await page.route('https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@'+QCF4_REVISION+'/fonts-woff2/**',r=>r.fulfill({path:resolve(root,'fonts-woff2',new URL(r.request().url()).pathname.split('/').at(-1)!),contentType:'font/woff2',headers:{'access-control-allow-origin':'*'}}));
 // Test harness is server side. Do not expose credentials or persist live response artifacts.
 await page.route('**/api/mushaf/*',async r=>{const n=Number(new URL(r.request().url()).pathname.split('/').at(-1));try{await r.fulfill({json:await c.page(n)})}catch{await r.fulfill({status:502,json:{error:'Official unavailable'}})}});
 // Force a stale CDN response on page 11 and exercise the same-origin fallback.
 let fallbackUsed=false;
 await page.route('https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p11.woff2?*',r=>r.fulfill({body:'stale-font',contentType:'font/woff2',headers:{'access-control-allow-origin':'*'}}));
 await page.route('**/api/mushaf-font/11?*',async r=>{
  fallbackUsed=true;
  const revision=new URL(r.request().url()).searchParams.get('rev');
  const response=await page.request.get('https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p11.woff2?rihla_rev='+revision);
  await r.fulfill({status:response.status(),body:await response.body(),contentType:'font/woff2'});
 });
 for(const n of [1,2,4,7,11,27,42,177,254,451,604]){
  await page.addInitScript(n=>localStorage.setItem('rihla-mushaf-preview-page',String(n)),n);
  await page.goto('/mushaf-preview.html?source=qf');
  // page navigation via drawer is deterministic even if an earlier init script set another value.
  await page.getByRole('button',{name:'فتح التنقل'}).click();
  await page.getByLabel('رقم الصفحة').fill(String(n));await page.getByRole('button',{name:'انتقال',exact:true}).click();
  const sheet=page.locator('.mushaf-sheet');
  await expect(sheet).toHaveAttribute('data-page',String(n));
  await expect(sheet).toHaveAttribute('data-quran-source','quran-foundation',{timeout:45000});
  await expect(sheet.locator('.mushaf-line')).toHaveCount(n<=2?8:15);
  const stats=await sheet.evaluate(node=>{
   const glyphs=[...node.querySelectorAll<HTMLElement>('[data-tajweed=true]')];const canvas=document.createElement('canvas');canvas.width=600;canvas.height=120;const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#222';let chromatic=false;
   for(const g of glyphs){ctx.clearRect(0,0,600,120);ctx.font='32px '+getComputedStyle(g).fontFamily;ctx.fillText(g.textContent??'',10,60);const data=ctx.getImageData(0,0,600,120).data;for(let i=0;i<data.length;i+=4){if(data[i+3]>80&&Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])>35){chromatic=true;break}}if(chromatic)break}
   return {count:glyphs.length,chromatic};
  });
  expect(stats.count).toBeGreaterThan(0);expect(stats.chromatic).toBeTruthy();if(n===11)expect(fallbackUsed).toBeTruthy();console.log('OFFICIAL_RENDER '+n+' OK');
 }
});
