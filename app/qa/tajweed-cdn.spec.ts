import {test,expect} from '@playwright/test';
import {acceptedTajweedHashes} from '../src/quran/mushaf-tajweed-source';
import {TAJWEED_CDN} from '../src/quran/mushaf-tajweed';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {parseTajweedCatalog,reconcileColoredPage} from '../src/quran/mushaf-tajweed';
const root=resolve(process.env.MUSHAF_RESEARCH_ROOT??'..');
test.use({serviceWorkers:'block'});
test('all 604 real CDN fonts pass browser CORS, integrity, decode and chromatic ink checks',async({page},info)=>{
 test.setTimeout(600000);
 const c=parseTajweedCatalog(readFileSync(resolve(root,'tajweed-candidate/data/words.csv'),'utf8'),readFileSync(resolve(root,'tajweed-candidate/data/qpc_mapping.csv'),'utf8'));
 await page.goto('/mushaf-preview.html');
 const outcomes=[];
 for(let start=1;start<=604;start+=8){
  const inputs=Array.from({length:Math.min(8,605-start)},(_,i)=>{
   const n=start+i,p=JSON.parse(readFileSync(resolve(root,'qcf4-audit/pages/'+String(n).padStart(3,'0')+'.json'),'utf8'));
   return {n,hashes:acceptedTajweedHashes(n),glyphs:reconcileColoredPage(p,c.get(n)!).flatMap(l=>l.words).filter(g=>g.colored).map(g=>g.char)};
  });
  const batch=await page.evaluate(async({inputs,base})=>Promise.all(inputs.map(async item=>{
   let face:FontFace|undefined;let status=0;let stage='fetch';
   try{
    const response=await fetch(base+'p'+item.n+'.woff2',{signal:AbortSignal.timeout(25000)});
    status=response.status;if(!response.ok)throw Error('HTTP '+status);
    stage='hash';const bytes=await response.arrayBuffer(),prefix=new TextEncoder().encode('blob '+bytes.byteLength+'\0'),all=new Uint8Array(prefix.length+bytes.byteLength);all.set(prefix);all.set(new Uint8Array(bytes),prefix.length);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',all)),x=>x.toString(16).padStart(2,'0')).join('');
    if(!item.hashes.includes(hash))throw Error('Hash mismatch '+hash);
    stage='decode';face=new FontFace('audit-color-'+item.n,bytes);await face.load();document.fonts.add(face);
    stage='pixels';const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.font='40px audit-color-'+item.n;ctx.textBaseline='middle';ctx.direction='ltr';ctx.textAlign='left';ctx.fillStyle='#000';let color=false;
    for(const glyph of item.glyphs){ctx.clearRect(0,0,512,96);ctx.fillText(glyph,8,48);const pixels=ctx.getImageData(0,0,512,96).data;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]>80&&Math.max(pixels[i],pixels[i+1],pixels[i+2])-Math.min(pixels[i],pixels[i+1],pixels[i+2])>35){color=true;break}}if(color)break}
    if(!color)throw Error('No chromatic pixels');
    return {page:item.n,status,ok:true,stage:'ok'};
   }catch(error){return {page:item.n,status,ok:false,stage,error:String(error)}}finally{if(face)document.fonts.delete(face)}
  })),{inputs,base:TAJWEED_CDN});
  outcomes.push(...batch);
 }
 const failures=outcomes.filter(x=>!x.ok);writeFileSync(info.outputPath('cdn-all-pages.json'),JSON.stringify(outcomes,null,2));
 console.log(JSON.stringify({checked:outcomes.length,passed:outcomes.length-failures.length,failures}));
 expect(outcomes).toHaveLength(604);expect(failures).toEqual([]);
});
