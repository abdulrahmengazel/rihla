import {test,expect} from '@playwright/test';
const origin='https://abdulrahmengazel.github.io';
const consent='rihla-v4-religious-consent-v1';
const pageKey='rihla-mushaf-preview-page';
const migrationKey='rihla-mushaf-legacy-migrated-v1';
const range=process.env.RIHLA_P0_RANGE;
let pages=[1,2,11,604];
if(range){
 const m=/^(\d+)-(\d+)$/.exec(range);
 if(!m||Number(m[1])<1||Number(m[2])>604||Number(m[1])>Number(m[2])||Number(m[2])-Number(m[1])+1>50)throw Error('Use a bounded page range (1–604, at most 50 pages per run)');
 pages=Array.from({length:Number(m[2])-Number(m[1])+1},(_,i)=>Number(m[1])+i);
}
for(const n of pages)test('integrated P0 page '+n,async({page,baseURL},info)=>{
 // Serve the candidate's local built assets at the app's own production origin
 // in the isolated browser only. Actual QF API and fonts remain live and unmocked.
 await page.route(origin+'/rihla/**',async route=>{
  const url=new URL(route.request().url());
  const local=new URL(url.pathname.slice('/rihla'.length)+url.search,baseURL);
  const response=await route.fetch({url:local.href});
  await route.fulfill({response});
 });
 const legacy=[];
 page.on('request',r=>{if(/quran-qcf4|qpc-v4-mushaf-bundle/i.test(r.url()))legacy.push(r.url())});
 await page.addInitScript(({consent,pageKey,migrationKey,n})=>{
  localStorage.setItem(consent,'accepted');
  localStorage.setItem(pageKey,String(n));
  localStorage.setItem(migrationKey,'1');
  localStorage.setItem('rihla-mushaf-tajweed-v1','on');
  localStorage.setItem('rihla-mushaf-preview-theme-v1','light');
 },{consent,pageKey,migrationKey,n});
 const responsePromise=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/mushaf/'+n,{timeout:60000});
 await page.goto(origin+'/rihla/mushaf-preview.html?source=qf&integrated=1');
 const response=await responsePromise;
 expect(response.ok()).toBe(true);
 const payload=await response.json();
 expect(payload).toMatchObject({source:'quran-foundation',mushaf:19,page:n});
 const sheet=page.locator('.mushaf-sheet[data-independent="true"][data-quran-source="quran-foundation"][data-page="'+n+'"]');
 await expect(sheet).toBeVisible({timeout:60000});
 await expect(sheet.locator('.mushaf-line')).toHaveCount(n<=2?8:15);
 const glyphs=sheet.locator('.mushaf-glyph[data-verse]');
 await expect(glyphs).toHaveCount(payload.words.length);
 const actual=await glyphs.evaluateAll(nodes=>nodes.map(el=>({key:el.getAttribute('data-verse'),line:Number(el.closest('.mushaf-line').getAttribute('data-line')),char:el.querySelector('.mushaf-glyph-ink').textContent})));
 expect(actual).toEqual(payload.words.map(w=>({key:w.key,line:w.line,char:w.kind==='end'?w.text:String.fromCodePoint(...w.codes)})));
 const ends=await sheet.locator('.mushaf-glyph[role=button]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-verse')));
 expect(ends).toEqual(payload.words.filter(w=>w.kind==='end').map(w=>w.key));
 expect(await page.evaluate(n=>['rihla-qf-color-'+n,'rihla-qf-uthmanic','rihla-qf-surah-names'].every(name=>Array.from(document.fonts).some(f=>f.family===name&&f.status==='loaded')),n)).toBe(true);
 const geometry=()=>sheet.locator('.mushaf-glyph').evaluateAll(nodes=>nodes.map(el=>{const a=el.getBoundingClientRect();const b=el.closest('.mushaf-line').getBoundingClientRect();return {x:Math.round(a.x*10)/10,y:Math.round(a.y*10)/10,w:Math.round(a.width*10)/10,h:Math.round(a.height*10)/10,contained:a.width>0&&a.height>0&&a.left>=b.left-2&&a.right<=b.right+2}}));
 const outside=()=>sheet.locator('.mushaf-glyph').evaluateAll(nodes=>nodes.flatMap((el,index)=>{
  const a=el.getBoundingClientRect(),row=el.closest('.mushaf-line'),b=row.getBoundingClientRect(),inner=el.parentElement,ink=el.firstElementChild;
  if(a.width>0&&a.height>0&&a.left>=b.left-2&&a.right<=b.right+2)return [];
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),style=getComputedStyle(ink);
  ctx.font=style.fontSize+' '+style.fontFamily;
  const metrics=ctx.measureText(ink.textContent);
  return [{codes:Array.from(ink.textContent,c=>c.codePointAt(0).toString(16)),font:style.fontFamily,advance:metrics.width,inkLeft:metrics.actualBoundingBoxLeft,inkRight:metrics.actualBoundingBoxRight,inkAscent:metrics.actualBoundingBoxAscent,inkDescent:metrics.actualBoundingBoxDescent,index,verse:el.getAttribute('data-verse'),line:row.getAttribute('data-line'),width:a.width,height:a.height,leftOverflow:b.left-a.left,rightOverflow:a.right-b.right,rowWidth:b.width,innerWidth:inner.offsetWidth,transform:getComputedStyle(inner).transform,inkWidth:ink.getBoundingClientRect().width}];
 }));
 if(n===11){
  const target=sheet.locator('.mushaf-glyph[data-verse="2:73"]').filter({hasText:String.fromCodePoint(0xfc84)});
  await expect(target).toHaveCount(1);
  await expect(target).toHaveCSS('font-family','rihla-qf-color-11-verified-woff');
  expect(await page.evaluate(()=>Array.from(document.fonts).some(f=>f.family==='rihla-qf-color-11-verified-woff'&&f.status==='loaded'))).toBe(true);
  // Require positive ink metrics AND actual nontransparent rasterized pixels.
  const ink=await target.locator('.mushaf-glyph-ink').evaluate(el=>{
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
   const ctx=canvas.getContext('2d');ctx.font='32px rihla-qf-color-11-verified-woff';ctx.textAlign='left';ctx.direction='rtl';
   const metrics=ctx.measureText(el.textContent);ctx.fillText(el.textContent,8,80);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>0)visible++;
   return {advance:metrics.width,ascent:metrics.actualBoundingBoxAscent,descent:metrics.actualBoundingBoxDescent,visible};
  });
  expect(ink.advance).toBeGreaterThan(0);expect(ink.ascent+ink.descent).toBeGreaterThan(0);expect(ink.visible).toBeGreaterThan(0);
  await info.attach('verified-fc84-ink',{body:JSON.stringify(ink),contentType:'application/json'});
  // Every other page-11 word retains the original WOFF2 family.
  const otherFonts=await glyphs.evaluateAll(nodes=>nodes.filter(el=>el.getAttribute('role')!=='button'&&el.textContent!==String.fromCodePoint(0xfc84)).map(el=>getComputedStyle(el).fontFamily));
  expect(otherFonts.every(f=>f==='rihla-qf-color-11')).toBe(true);
 }
 await expect.poll(outside,{message:'Every glyph must have a positive box contained within its line'}).toEqual([]);
 const before=await geometry();
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByRole('button',{name:'إيقاف التجويد الملون',exact:true}).click();
 await expect(sheet).toHaveAttribute('data-tajweed-mode','plain');
 await expect(sheet.locator('[data-tajweed=true]')).toHaveCount(0);
 await expect.poll(geometry).toEqual(before);
 await page.getByRole('button',{name:'فتح التنقل'}).click();
 await page.getByRole('button',{name:'تفعيل التجويد الملون',exact:true}).click();
 await expect(sheet).toHaveAttribute('data-tajweed-mode','color');
 await expect.poll(geometry).toEqual(before);
 expect(legacy).toEqual([]);
 await info.attach('page-evidence',{body:JSON.stringify({page:n,project:info.project.name,words:actual.length,ends,lines:n<=2?8:15,fontsLoaded:true,tajweedGeometryStable:true,legacyRequests:legacy.length}),contentType:'application/json'});
 if(!range&&process.env.RIHLA_P0_METADATA_ONLY!=='1')await info.attach('candidate-page',{body:await sheet.screenshot(),contentType:'image/png'});
});
