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
 if(n===11&&info.project.name.startsWith('webkit')){
  // Diagnostic only: keep all source codepoints, verify the actual renderer after reverting styles.
  const variants=await sheet.locator('.mushaf-glyph[data-verse="2:73"]').evaluateAll(nodes=>{
   const glyph=nodes.find(el=>el.textContent===String.fromCodePoint(0xfc84));
   if(!glyph)return [{error:'Source identity missing'}];
   const ink=glyph.firstElementChild;
   const results=[];
   const cases=[
    ['baseline',{}],
    ['no-kerning',{'font-kerning':'none'}],
    ['no-ligatures',{'font-variant-ligatures':'none'}],
    ['no-positioning',{'font-feature-settings':'"kern" 0, "mark" 0, "mkmk" 0, "curs" 0, "dist" 0'}],
    ['no-substitution',{'font-feature-settings':'"ccmp" 0, "liga" 0, "clig" 0, "rlig" 0, "calt" 0'}],
    ['ltr',{'direction':'ltr','unicode-bidi':'isolate'}],
    ['bidi-override',{'direction':'ltr','unicode-bidi':'bidi-override'}],
    ['geometric-precision',{'text-rendering':'geometricPrecision'}],
    ['optimize-speed',{'text-rendering':'optimizeSpeed'}],
    ['horizontal-writing',{'writing-mode':'horizontal-tb','text-orientation':'mixed'}],
    ['font-language-default',{'font-language-override':'normal'}],
    ['inline',{'display':'inline'}],
    ['no-font-synthesis',{'font-synthesis':'none'}]
   ];
   const oldGlyph=glyph.getAttribute('style'),oldInk=ink.getAttribute('style');
   for(const [name,styles] of cases){
    for(const [key,value] of Object.entries(styles)){glyph.style.setProperty(key,value);ink.style.setProperty(key,value)}
    const rect=ink.getBoundingClientRect();
    results.push({name,width:rect.width,height:rect.height});
    if(oldGlyph===null)glyph.removeAttribute('style');else glyph.setAttribute('style',oldGlyph);
    if(oldInk===null)ink.removeAttribute('style');else ink.setAttribute('style',oldInk);
   }
   return results;
  });
  console.log('W1_GLYPH_VARIANTS '+JSON.stringify(variants));
  // Official alternative encodings, not production fallbacks. Never substitute source codes.
  const formats=await page.evaluate(async()=>{
   const root='https://verses.quran.foundation/fonts/quran/hafs/v4/';
   const glyph=Array.from(document.querySelectorAll('.mushaf-glyph[data-verse="2:73"]')).find(el=>el.textContent===String.fromCodePoint(0xfc84));
   if(!glyph)return [{error:'Source identity missing'}];
   const ink=glyph.firstElementChild;
   const old=ink.getAttribute('style');
   const result=[];
   for(const [name,path] of [['colr-woff','colrv1/woff/p11.woff'],['colr-ttf','colrv1/ttf/p11.ttf'],['otsvg-light','ot-svg/light/woff2/p11.woff2']]){
    let face;
    try{
     const response=await fetch(root+path,{cache:'no-store',signal:AbortSignal.timeout(10000)});
     if(!response.ok)throw Error('HTTP '+response.status);
     const bytes=await response.arrayBuffer();
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
     face=new FontFace('w1-probe-'+name,bytes);
     await face.load();document.fonts.add(face);
     ink.style.fontFamily=face.family;
     const box=ink.getBoundingClientRect();
     const ctx=document.createElement('canvas').getContext('2d');
     ctx.font=getComputedStyle(ink).fontSize+' '+face.family;
     const metrics=ctx.measureText(ink.textContent);
     result.push({name,hash,width:box.width,advance:metrics.width,inkLeft:metrics.actualBoundingBoxLeft,inkRight:metrics.actualBoundingBoxRight,inkAscent:metrics.actualBoundingBoxAscent,inkDescent:metrics.actualBoundingBoxDescent});
    }catch(error){result.push({name,error:String(error)})}
    finally{if(old===null)ink.removeAttribute('style');else ink.setAttribute('style',old);if(face)document.fonts.delete(face)}
   }
   return result;
  });
  console.log('W1_OFFICIAL_FORMATS '+JSON.stringify(formats));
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
 if(!range)await info.attach('candidate-page',{body:await sheet.screenshot(),contentType:'image/png'});
});
