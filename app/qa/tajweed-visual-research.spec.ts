import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
type Glyph={ids:string[];font:string;codes:number[];kind:string};
type Fixture={page:number;lines:{line:number;mono:Glyph[];color:Glyph[]}[];exceptions:{kind:string}[]};
const root=resolve(process.env.MUSHAF_RESEARCH_ROOT??'..');
const researchEnabled=process.env.MUSHAF_VISUAL_RESEARCH==='1';
const fixtures=researchEnabled?JSON.parse(readFileSync(resolve(root,'audit/visual-fixtures.json'),'utf8')) as Fixture[]:[];
test.skip(!researchEnabled,'Research-only test requires external font and fixture assets; enable MUSHAF_VISUAL_RESEARCH=1');
const origin='http://127.0.0.1:4174';
const research=origin+'/__tajweed-research/';
test.use({serviceWorkers:'block'});
const css=`
*{box-sizing:border-box}body{margin:0;padding:8px;background:#ecebe6;color:#222;font:14px system-ui}
h1{font-size:16px;text-align:center;margin:4px}main{display:grid;gap:12px;justify-content:center;grid-template-columns:repeat(2,minmax(0,480px))}
article{background:white;color:#222;border:1px solid #ccc;padding:10px;min-width:0;container-type:inline-size}
h2{font:600 13px system-ui;text-align:center;margin:0 0 8px}.sheet{direction:rtl;display:grid;grid-template-rows:repeat(var(--lines),1fr);aspect-ratio:.69}
.line{min-width:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
.inner{display:flex;flex:none;direction:rtl;align-items:center;font-size:5.8cqw;line-height:1.3;white-space:nowrap;transform-origin:center}
.glyph{display:inline-block;white-space:pre;unicode-bidi:isolate;flex:none}
@media(max-width:750px){main{grid-template-columns:minmax(0,480px)}}
`;
for(const width of [390,1280]){
 test('research color fonts render all 25 sample pages at '+width+'px',async({page},info)=>{
  test.setTimeout(180000);
  await page.setViewportSize({width,height:900});
  await page.route(research+'**',async route=>{
   const name=decodeURIComponent(new URL(route.request().url()).pathname.split('/').at(-1)??'');
   if(name==='index.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><body></body></html>'});
   if(/^tajweed-\d{1,3}$/.test(name)){const n=Number(name.slice(8));if(n>=1&&n<=604)return route.fulfill({path:resolve(root,'tajweed-candidate/fonts/qpcv4/p'+n+'.woff2'),contentType:'font/woff2'})}
   if(/^QCF4_(?:Hafs_\d{2}|QBSML)$/.test(name))return route.fulfill({path:resolve(root,'qcf4-audit/fonts-woff2/'+name+(name==='QCF4_QBSML'?'':'_W')+'.woff2'),contentType:'font/woff2'});
   return route.fulfill({status:404});
  });
  await page.goto(research+'index.html');
  let coloredPages=0;
  for(const sample of fixtures){
   const result=await page.evaluate(async({sample,research})=>{
    const names=[...new Set(sample.lines.flatMap(l=>[...l.mono,...l.color].map(g=>g.font)))];
    for(const name of names){if([...document.fonts].some(f=>f.family===name&&f.status==='loaded'))continue;
     const response=await fetch(research+name);if(!response.ok)throw Error('Font '+name);
     const face=new FontFace(name,await response.arrayBuffer());await face.load();document.fonts.add(face);
    }
    document.body.replaceChildren();const header=document.createElement('h1');header.textContent='معاينة بحثية غير معتمدة — صفحة '+sample.page;document.body.append(header);
    const main=document.createElement('main');document.body.append(main);
    for(const mode of ['mono','color'] as const){
     const article=document.createElement('article');article.dataset.mode=mode;const h=document.createElement('h2');h.textContent=mode==='mono'?'المصدر الحالي QCF4':'مرشح التجويد — غير معتمد';article.append(h);
     const sheet=document.createElement('div');sheet.className='sheet';sheet.style.setProperty('--lines',String(sample.lines.length));article.append(sheet);main.append(article);
     for(const line of sample.lines){
      const row=document.createElement('div');row.className='line';row.dataset.line=String(line.line);const inner=document.createElement('div');inner.className='inner';row.append(inner);sheet.append(row);
      for(const glyph of line[mode]){const span=document.createElement('span');span.className='glyph';span.dataset.ids=JSON.stringify(glyph.ids);span.style.fontFamily=glyph.font;span.textContent=String.fromCodePoint(...glyph.codes);inner.append(span)}
     }
    }
    await document.fonts.ready;
    for(const row of document.querySelectorAll<HTMLElement>('.line')){const inner=row.firstElementChild as HTMLElement;inner.style.transform='scaleX('+Math.min(1,row.clientWidth/Math.max(1,inner.offsetWidth))+')'}
    const bounds=[...document.querySelectorAll('.line')].every(row=>{const a=row.getBoundingClientRect(),b=row.firstElementChild!.getBoundingClientRect();return b.left>=a.left-2&&b.right<=a.right+2});
    const identities=(mode:string)=>[...document.querySelectorAll('[data-mode='+mode+'] .line')].map(l=>[...l.querySelectorAll<HTMLElement>('.glyph')].flatMap(g=>JSON.parse(g.dataset.ids!)));
    const glyphs=sample.lines.flatMap(l=>l.color).filter(g=>g.font==='tajweed-'+sample.page);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.font='48px tajweed-'+sample.page;ctx.textBaseline='middle';ctx.fillStyle='#000';let colored=false,empty=0;
    for(const glyph of glyphs){ctx.clearRect(0,0,512,128);ctx.fillText(String.fromCodePoint(...glyph.codes),8,64);const pixels=ctx.getImageData(0,0,512,128).data;let ink=false;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]<40)continue;ink=true;if(Math.max(pixels[i],pixels[i+1],pixels[i+2])-Math.min(pixels[i],pixels[i+1],pixels[i+2])>35)colored=true}if(!ink)empty++}
    return {bounds,mono:identities('mono'),color:identities('color'),colored,empty,fontCount:names.length,loaded:names.every(name=>[...document.fonts].some(f=>f.family===name&&f.status==='loaded'))};
   },{sample,research});
   expect(result.loaded,'font load page '+sample.page).toBe(true);
   expect(result.bounds,'line overflow page '+sample.page).toBe(true);
   expect(result.color).toEqual(result.mono);
   expect(result.empty,'empty glyph groups page '+sample.page).toBe(0);
   if(result.colored)coloredPages++;
   await page.screenshot({path:info.outputPath('research-'+sample.page+'-'+width+'.png'),fullPage:true});
  }
  console.log(JSON.stringify({width,samplePages:fixtures.length,pagesWithChromaticPixels:coloredPages}));
  expect(fixtures).toHaveLength(25);
  expect(coloredPages).toBeGreaterThan(0);
 });
}
