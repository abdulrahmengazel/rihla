import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const origin='https://abdulrahmengazel.github.io';
const index=readFileSync(new URL('../src/quran/mushaf-index.ts',import.meta.url),'utf8');
const surahs=[...index.matchAll(/\{"id":(\d+),"name":"[^"]+","key":"(\d+):1","page":(\d+),"lastPage":\d+\}/g)].slice(0,114).map(m=>({id:Number(m[1]),page:Number(m[3])}));
if(surahs.length!==114||surahs.some((s,i)=>s.id!==i+1))throw Error('Invalid chapter index');
const groups=new Map();
for(const s of surahs){const list=groups.get(s.page)??[];list.push(s.id);groups.set(s.page,list)}
test('chapter opening headings and basmala on actual integrated renderer',async({page,baseURL},info)=>{
 test.setTimeout(20*60*1000);
 await page.route(origin+'/rihla/**',async route=>{
  const url=new URL(route.request().url());
  await route.fulfill({response:await route.fetch({url:new URL(url.pathname.slice('/rihla'.length)+url.search,baseURL).href})});
 });
 await page.addInitScript(()=>{
  localStorage.setItem('rihla-v4-religious-consent-v1','accepted');
  localStorage.setItem('rihla-mushaf-legacy-migrated-v1','1');
  localStorage.setItem('rihla-mushaf-tajweed-v1','on');
 });
 await page.goto(origin+'/rihla/mushaf-preview.html?source=qf&integrated=1');
 let heads=0,basmalas=0;
 for(const [n,ids] of groups){
  await page.getByRole('button',{name:'فتح التنقل'}).click();
  await page.getByLabel('رقم الصفحة').fill(String(n));
  await page.getByRole('button',{name:'انتقال',exact:true}).click();
  const sheet=page.locator('.mushaf-sheet[data-independent="true"][data-page="'+n+'"]');
  await expect(sheet).toBeVisible({timeout:60000});
  const decorations=await sheet.locator('.mushaf-glyph:not([data-verse])').evaluateAll(nodes=>nodes.map(el=>{
   const style=getComputedStyle(el),a=el.getBoundingClientRect(),b=el.closest('.mushaf-line').getBoundingClientRect();
   const canvas=document.createElement('canvas');canvas.width=600;canvas.height=120;
   const ctx=canvas.getContext('2d');ctx.font='24px '+style.fontFamily;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(el.textContent,20,60);
   const pixels=ctx.getImageData(0,0,600,120).data;
   let ink=false;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>0){ink=true;break}
   return {kind:style.fontFamily==='rihla-qf-surah-names'?'heading':'basmala',id:style.fontFamily==='rihla-qf-surah-names'?Number(el.textContent):null,line:Number(el.closest('.mushaf-line').getAttribute('data-line')),contained:a.width>0&&a.height>0&&a.left>=b.left-2&&a.right<=b.right+2,ink};
  }));
  expect(decorations.filter(d=>d.kind==='heading').map(d=>d.id),'page '+n+' headings').toEqual(ids);
  expect(decorations.filter(d=>d.kind==='basmala').length,'page '+n+' basmala').toBe(ids.filter(id=>id!==1&&id!==9).length);
  expect(decorations.every(d=>d.contained&&d.ink),'page '+n+' drawing').toBe(true);
  heads+=ids.length;basmalas+=decorations.filter(d=>d.kind==='basmala').length;
  console.log('W1_OPENINGS '+JSON.stringify({project:info.project.name,page:n,headings:ids.length,basmalas:decorations.filter(d=>d.kind==='basmala').length}));
 }
 expect(heads).toBe(114);expect(basmalas).toBe(112);
 console.log('W1_OPENINGS_SUMMARY '+JSON.stringify({project:info.project.name,pages:groups.size,headings:heads,basmalas,total:heads+basmalas}));
});
