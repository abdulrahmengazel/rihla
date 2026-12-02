import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createQfClient} from '../server/qf-content.mjs';
import {QCF4_REVISION} from '../src/quran/mushaf-source';
test.use({serviceWorkers:'block',screenshot:'off',trace:'off',video:'off',viewport:{width:390,height:844}});
test.skip(process.env.QF_FULL_AUDIT!=='1','Dedicated authenticated audit only');

test('all official pages render in the browser',async({page,browserName})=>{
 test.setTimeout(25*60*1000);
 const client=createQfClient({clientId:process.env.QF_CLIENT_ID,clientSecret:process.env.QF_CLIENT_SECRET,scope:process.env.QF_SCOPE});
 const root=resolve('../qcf4-audit'),report:Record<string,unknown>[]=[];
 let payload:Awaited<ReturnType<typeof client.page>>|undefined,blocked=false;
 await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/'+QCF4_REVISION+'/pages/**',r=>r.fulfill({path:resolve(root,'pages',new URL(r.request().url()).pathname.split('/').at(-1)!),contentType:'application/json',headers:{'access-control-allow-origin':'*'}}));
 await page.route('https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@'+QCF4_REVISION+'/fonts-woff2/**',r=>r.fulfill({path:resolve(root,'fonts-woff2',new URL(r.request().url()).pathname.split('/').at(-1)!),contentType:'font/woff2',headers:{'access-control-allow-origin':'*'}}));
 // Keep a single official payload in memory. Never write Quran API data or screenshots to disk.
 await page.route('**/api/mushaf/*',async r=>{
  const n=Number(new URL(r.request().url()).pathname.split('/').at(-1));
  try{if(blocked)throw Error('Simulated outage');payload=await client.page(n);await r.fulfill({json:payload})}
  catch{payload=undefined;await r.fulfill({status:502,json:{error:'Official unavailable'}})}
 });
 const sheet=page.locator('.mushaf-sheet');
 async function go(n:number){
  await page.getByRole('button',{name:'فتح التنقل'}).click();
  await page.getByLabel('رقم الصفحة').fill(String(n));
  await page.getByRole('button',{name:'انتقال',exact:true}).click();
 }
 async function inspect(n:number){
  const selected=page.locator('.mushaf-sheet[data-page="'+n+'"][data-quran-source="quran-foundation"]');
  await selected.waitFor({timeout:30000});
  if(payload?.page!==n)throw Error('Missing source payload');
  const source=payload;
  const expected=source.words.map(w=>({key:w.key,line:w.line,kind:w.kind,char:w.kind==='end'?w.text:String.fromCodePoint(...w.codes)}));
  const measured=await selected.evaluate((node,expected)=>{
   const entries=[...node.querySelectorAll<HTMLElement>('[data-verse]')];
   const actual=entries.map(g=>({key:g.dataset.verse,line:Number(g.closest<HTMLElement>('[data-line]')?.dataset.line),kind:g.dataset.tajweed==='true'?'word':'end',char:g.textContent}));
   const canvas=document.createElement('canvas');canvas.width=600;canvas.height=160;
   const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#222';
   let chromatic=false,missingFont=0,overflowLines=0;
   for(const g of entries){const style=getComputedStyle(g);if(!document.fonts.check('32px '+style.fontFamily,g.textContent??''))missingFont++;
    if(chromatic||g.dataset.tajweed!=='true')continue;
    ctx.clearRect(0,0,600,160);ctx.font='32px '+style.fontFamily;ctx.fillText(g.textContent??'',10,80);
    const data=ctx.getImageData(0,0,600,160).data;
    for(let i=0;i<data.length;i+=4){if(data[i+3]>80&&Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])>35){chromatic=true;break}}
   }
   for(const l of node.querySelectorAll('.mushaf-line')){const a=l.getBoundingClientRect(),b=l.querySelector('.mushaf-line-inner')!.getBoundingClientRect();if(b.left<a.left-2||b.right>a.right+2)overflowLines++}
   return {identityMatch:JSON.stringify(actual)===JSON.stringify(expected),chromatic,missingFont,overflowLines,lines:node.querySelectorAll('.mushaf-line').length,ends:actual.filter(g=>g.kind==='end').length,headings:node.querySelectorAll('.mushaf-glyph:not([data-verse])').length};
  },expected);
  const primary=JSON.parse(readFileSync(resolve(root,'pages',String(n).padStart(3,'0')+'.json'),'utf8'));
  const old=primary.lines.flatMap(l=>l.words);
  const markers={officialSajda:source.words.filter(w=>w.text.includes('۩')).length,officialQuarter:source.words.filter(w=>w.text.includes('۞')).length,primarySajda:old.filter(w=>w.text==='#1969'||w.text.includes('۩')).length,primaryQuarter:old.filter(w=>w.type==='quarter').length};
  return {...measured,...markers};
 }
 await page.addInitScript(()=>localStorage.setItem('rihla-mushaf-preview-page','1'));
 await page.goto('/mushaf-preview.html?source=qf');
 for(let n=1;n<=604;n++){
  let result:Record<string,unknown>={page:n,ok:false};
  try{
   if(n!==1)await go(n);
   const metrics=await inspect(n);
   result={page:n,...metrics,ok:metrics.identityMatch&&metrics.chromatic&&metrics.missingFont===0&&metrics.overflowLines===0&&metrics.lines===(n<=2?8:15)};
  }catch{
   const source=await sheet.getAttribute('data-quran-source',{timeout:1000}).catch(()=>null);
   result={page:n,ok:false,source,stage:'navigation or official render timeout'};
  }
  report.push(result);console.log('QF_RENDER '+JSON.stringify(result));
  payload=undefined;
 }
 const mobileFailures=report.filter(r=>!r.ok).map(r=>r.page);
 const desktop=[];
 await page.setViewportSize({width:1280,height:900});
 for(const n of [1,2,27,177,254,451,604]){
  // Force navigation on repeat of the current page so the payload is fresh.
  if(n===604&&await sheet.getAttribute('data-page')==='604')await go(603);
  try{await go(n);const m=await inspect(n);desktop.push({page:n,...m,ok:m.identityMatch&&m.chromatic&&m.missingFont===0&&m.overflowLines===0&&m.lines===(n<=2?8:15)})}
  catch{desktop.push({page:n,ok:false})}
 }
 blocked=true;await go(4);
 await expect(page.locator('.mushaf-sheet[data-page="4"]')).toHaveAttribute('data-quran-source','plain');
 await expect(page.getByRole('button',{name:'إعادة محاولة التلوين'})).toBeVisible();
 blocked=false;await page.getByRole('button',{name:'إعادة محاولة التلوين'}).click();
 await expect(page.locator('.mushaf-sheet[data-page="4"]')).toHaveAttribute('data-quran-source','quran-foundation',{timeout:30000});
 const summary={browser:browserName,checked:report.length,passed:report.length-mobileFailures.length,failed:mobileFailures,desktopPassed:desktop.filter(r=>r.ok).length,desktopChecked:desktop.length,ends:report.reduce((a,r)=>a+Number(r.ends??0),0),headings:report.reduce((a,r)=>a+Number(r.headings??0),0),officialSajda:report.reduce((a,r)=>a+Number(r.officialSajda??0),0),officialQuarter:report.reduce((a,r)=>a+Number(r.officialQuarter??0),0),primarySajda:report.reduce((a,r)=>a+Number(r.primarySajda??0),0),primaryQuarter:report.reduce((a,r)=>a+Number(r.primaryQuarter??0),0),fallbackRecovery:true};
 mkdirSync('audit',{recursive:true});writeFileSync('audit/qf-render-'+browserName+'.json',JSON.stringify({summary,pages:report,desktop},null,2));
 console.log('QF_RENDER_SUMMARY '+JSON.stringify(summary));
 expect(mobileFailures).toEqual([]);expect(summary.desktopPassed).toBe(7);expect(summary.ends).toBe(6236);expect(summary.headings).toBe(226);
});
