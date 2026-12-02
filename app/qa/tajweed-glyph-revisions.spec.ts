import {test,expect} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {parseTajweedCatalog,reconcileColoredPage,TAJWEED_CDN,gitBlobHash} from '../src/quran/mushaf-tajweed';
import {TAJWEED_FONT_HASHES} from '../src/quran/mushaf-tajweed-source';
const root=resolve(process.env.MUSHAF_RESEARCH_ROOT??'..');
const read=(p:string)=>readFileSync(resolve(root,p));
const observed=JSON.parse(read('app/qa/tajweed-observed-hashes.json').toString()) as {page:number;hash:string}[];
test.use({serviceWorkers:'block'});
test('compare every used glyph of changed fonts against reference at two sizes (research only)',async({page},info)=>{
 test.setTimeout(600000);
 const catalog=parseTajweedCatalog(read('tajweed-candidate/data/words.csv').toString(),read('tajweed-candidate/data/qpc_mapping.csv').toString());
 const origin='http://127.0.0.1:4174';
 await page.route(origin+'/__reference-font/**',r=>r.fulfill({path:resolve(root,'tajweed-candidate/fonts/qpcv4/'+new URL(r.request().url()).pathname.split('/').at(-1)),contentType:'font/woff2'}));
 await page.goto('/mushaf-preview.html');
 const results=[];
 for(const item of observed){
  const n=item.page;const p=JSON.parse(read('qcf4-audit/pages/'+String(n).padStart(3,'0')+'.json').toString());
  const glyphs=[...new Set(reconcileColoredPage(p,catalog.get(n)!).flatMap(l=>l.words).filter(g=>g.colored).map(g=>g.char))];
  const result=await page.evaluate(async({item,glyphs,origin,base,referenceHash})=>{
   const faces:FontFace[]=[];
   try{
    const hash=async(b:ArrayBuffer)=>{const h=new TextEncoder().encode('blob '+b.byteLength+'\0');const a=new Uint8Array(h.length+b.byteLength);a.set(h);a.set(new Uint8Array(b),h.length);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',a)),v=>v.toString(16).padStart(2,'0')).join('')};
    const load=async(url:string,name:string,expected:string)=>{const response=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!response.ok)throw Error('HTTP '+response.status);const b=await response.arrayBuffer();if(await hash(b)!==expected)throw Error('Unexpected revision '+name);const f=new FontFace(name,b);await f.load();document.fonts.add(f);faces.push(f)};
    await Promise.all([load(origin+'/__reference-font/p'+item.page+'.woff2','reference',referenceHash),load(base+'p'+item.page+'.woff2','live',item.hash)]);
    const changed=[];let compared=0;
    for(const size of [32,80]){
     const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.textBaseline='alphabetic';ctx.direction='ltr';ctx.fillStyle='#222';
     const render=(g:string,font:string)=>{ctx.clearRect(0,0,1024,256);ctx.font=size+'px '+font;const m=ctx.measureText(g);const metrics=[m.width,m.actualBoundingBoxLeft,m.actualBoundingBoxRight,m.actualBoundingBoxAscent,m.actualBoundingBoxDescent];if(metrics.some(v=>!Number.isFinite(v))||m.actualBoundingBoxLeft>64||m.actualBoundingBoxRight>960||m.actualBoundingBoxAscent>160||m.actualBoundingBoxDescent>96)throw Error('Glyph may clip');ctx.fillText(g,64,160);return {metrics,pixels:ctx.getImageData(0,0,1024,256).data}};
     for(const g of glyphs){const a=render(g,'reference'),b=render(g,'live');compared++;if(a.metrics.some((v,i)=>v!==b.metrics[i])||a.pixels.some((v,i)=>v!==b.pixels[i])){if(changed.length<12)changed.push({size,codes:Array.from(g,ch=>ch.codePointAt(0))});}}
    }
    return {page:item.page,hash:item.hash,compared,equal:changed.length===0,examples:changed};
   }catch(error){return {page:item.page,hash:item.hash,compared:0,equal:false,error:String(error)}}finally{for(const f of faces)document.fonts.delete(f)}
  },{item,glyphs,origin,base:TAJWEED_CDN,referenceHash:TAJWEED_FONT_HASHES[n-1]});
  results.push(result);
 }
 writeFileSync(info.outputPath('glyph-revision-report.json'),JSON.stringify(results,null,2));
 console.log('GLYPH_COMPARISON '+JSON.stringify({checked:results.length,equal:results.filter(x=>x.equal).map(x=>({page:x.page,hash:x.hash})),different:results.filter(x=>!x.equal).map(x=>({page:x.page,...('error' in x?{error:x.error}:{examples:x.examples})}))}));
 expect(results).toHaveLength(91);
});
