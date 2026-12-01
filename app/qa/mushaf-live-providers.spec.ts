import {test,expect} from '@playwright/test';
import {tafsirUrl,validateTafsir} from '../src/quran/mushaf-tafsir';
import {recitationUrl} from '../src/quran/mushaf-audio-data';
import {pageUrl,validatePage} from '../src/quran/mushaf-repository';
import {fontUrl} from '../src/quran/mushaf-fonts';
test.use({serviceWorkers:'block'});
test('live QCF4 page and font endpoints are accessible from browser origin',async({page})=>{
 await page.goto('/mushaf-preview.html');
 const result=await page.evaluate(async urls=>{const p=await fetch(urls.page,{signal:AbortSignal.timeout(20000)});if(!p.ok)throw Error('Page HTTP '+p.status);const f=await fetch(urls.font,{signal:AbortSignal.timeout(20000)});if(!f.ok)throw Error('Font HTTP '+f.status);const face=new FontFace('audit-font',await f.arrayBuffer());await face.load();return {page:await p.json(),font:face.status}},{page:pageUrl(1),font:fontUrl('QCF4_Hafs_01')});
 expect(validatePage(result.page,1)).toBe(true);expect(result.font).toBe('loaded');
});
test('live tafsir endpoint returns the requested edition and verse',async({page})=>{
 await page.goto('/mushaf-preview.html');
 for(const key of ['1:1','2:255','114:6']){
  const payload=await page.evaluate(async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Tafsir HTTP '+r.status);return r.json()},tafsirUrl(key));
  expect(validateTafsir(payload,key).length).toBeGreaterThan(0);
 }
});
test('live recitation endpoint supports browser download and audio decoding',async({page})=>{
 await page.goto('/mushaf-preview.html');
 const result=await page.evaluate(async url=>{
  const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('Audio HTTP '+r.status);
  const bytes=await r.arrayBuffer();const ctx=new AudioContext();
  try{const decoded=await ctx.decodeAudioData(bytes);return {duration:decoded.duration,channels:decoded.numberOfChannels}}finally{await ctx.close()}
 },recitationUrl('1:1'));
 expect(result.duration).toBeGreaterThan(0);expect(result.channels).toBeGreaterThan(0);
});
