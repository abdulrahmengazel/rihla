import {test,expect} from '@playwright/test';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {validatePage,requiredFonts,pageUrl,PAGE_COUNT,type MushafPage} from '../src/quran/mushaf-repository';
import {QCF4_REVISION} from '../src/quran/mushaf-source';
import {fontUrl} from '../src/quran/mushaf-fonts';
import {tracks,pageTracks} from '../src/quran/mushaf-audio-data';
const directory=resolve(process.env.MUSHAF_SOURCE_DIR??'../qcf4-audit');
const file=(path:string)=>resolve(directory,path);
const pageFile=(n:number)=>'pages/'+String(n).padStart(3,'0')+'.json';
const read=(path:string)=>JSON.parse(readFileSync(file(path),'utf8'));
test.use({serviceWorkers:'block'});
test('audit all 604 pinned source pages against runtime validation, index and verse ordering',()=>{
 const failures:string[]=[];const ended:string[]=[];const fonts=new Set<string>();
 const index=read('verses.json') as Record<string,{page:number}>;
 const map=read('font-map.json') as Record<string,string>;
 for(let n=1;n<=PAGE_COUNT;n++){
  const p=read(pageFile(n)) as MushafPage;
  if(!validatePage(p,n))failures.push('Page '+n+': rejected by runtime validator');
  if(map[String(n)]!==p.font)failures.push('Page '+n+': font map mismatch');
  for(const f of requiredFonts(p))fonts.add(f);
  const ends=p.lines.flatMap(l=>l.words.filter(w=>w.type==='end').map(w=>w.verse_key!));
  ended.push(...ends);
  const expected=pageTracks(n).map(t=>t.key);
  if(JSON.stringify(ends)!==JSON.stringify(expected))failures.push('Page '+n+': end-marker sequence differs from audio index');
  for(const key of ends)if(index[key]?.page!==n)failures.push('Page '+n+': verse index differs for '+key);
 }
 for(const f of fonts){const filename=new URL(fontUrl(f)).pathname.split('/').at(-1)!;if(!existsSync(file('fonts-woff2/'+filename)))failures.push('Missing font: '+f)}
 if(JSON.stringify(ended)!==JSON.stringify(tracks.map(t=>t.key)))failures.push('Global canonical verse sequence differs');
 if(Object.keys(index).length!==6236)failures.push('Unexpected verse index size');
 console.log(JSON.stringify({source:QCF4_REVISION,pages:PAGE_COUNT,endMarkers:ended.length,fonts:fonts.size,failures},null,2));
 expect(failures).toEqual([]);
});
for(const viewport of [{width:390,height:844},{width:1280,height:900}]){
 test('real source pages render with real fonts at '+viewport.width+'px',async({page},info)=>{
  await page.setViewportSize(viewport);
  await page.route('https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/'+QCF4_REVISION+'/pages/**',r=>r.fulfill({path:file('pages/'+new URL(r.request().url()).pathname.split('/').at(-1)),contentType:'application/json',headers:{'access-control-allow-origin':'*'}}));
  await page.route('https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@'+QCF4_REVISION+'/fonts-woff2/**',r=>r.fulfill({path:file('fonts-woff2/'+new URL(r.request().url()).pathname.split('/').at(-1)),contentType:'font/woff2',headers:{'access-control-allow-origin':'*'}}));
  await page.goto('/mushaf-preview.html');
  for(const n of [1,2,42,187,282,586,604]){
   if(n!==1){await page.getByRole('button',{name:'فتح التنقل'}).click();await page.getByLabel('رقم الصفحة').fill(String(n));await page.getByRole('button',{name:'انتقال',exact:true}).click()}
   const sheet=page.locator('.mushaf-sheet[data-page="'+n+'"]');
   await expect(sheet).toBeVisible();const source=read(pageFile(n)) as MushafPage;
   await expect(sheet.locator('.mushaf-line')).toHaveCount(source.lines.length);
   await expect(sheet.locator('.mushaf-glyph')).toHaveCount(source.lines.flatMap(l=>l.words).length);
   const rendered=await sheet.locator('.mushaf-glyph').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent,font:(n as HTMLElement).style.fontFamily.replace(/["']/g,'')})));
   expect(rendered).toEqual(source.lines.flatMap(l=>l.words.map(w=>({text:w.char,font:w.font}))));
   const dimensions=await sheet.evaluate(el=>{const r=el.getBoundingClientRect();const loaded=[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replace(/["']/g,''));const overflows=[...el.querySelectorAll('.mushaf-line')].filter(l=>{const a=l.getBoundingClientRect(),b=l.firstElementChild!.getBoundingClientRect();return b.left<a.left-2||b.right>a.right+2}).length;return {left:r.left,right:r.right,width:innerWidth,loaded,overflows}});
   expect(dimensions.left).toBeGreaterThanOrEqual(-1);expect(dimensions.right).toBeLessThanOrEqual(dimensions.width+1);
   expect(dimensions.overflows).toBe(0);for(const font of requiredFonts(source))expect(dimensions.loaded).toContain(font);
   await sheet.screenshot({path:info.outputPath('page-'+n+'-'+viewport.width+'.png')});
  }
 });
}
