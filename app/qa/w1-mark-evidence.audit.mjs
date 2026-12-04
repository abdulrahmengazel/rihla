import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const origin='https://abdulrahmengazel.github.io';
const {targets}=JSON.parse(readFileSync(new URL('./w1-mark-reference.json',import.meta.url),'utf8'));
const pages=[...new Set(targets.map(t=>t.page))].sort((a,b)=>a-b);
for(const n of pages)test('mark review evidence page '+n,async({page,baseURL},info)=>{
 await page.route(origin+'/rihla/**',async route=>{
  const url=new URL(route.request().url());
  await route.fulfill({response:await route.fetch({url:new URL(url.pathname.slice('/rihla'.length)+url.search,baseURL).href})});
 });
 await page.addInitScript(n=>{
  localStorage.setItem('rihla-v4-religious-consent-v1','accepted');
  localStorage.setItem('rihla-mushaf-legacy-migrated-v1','1');
  localStorage.setItem('rihla-mushaf-preview-page',String(n));
  localStorage.setItem('rihla-mushaf-tajweed-v1','on');
 },n);
 const pending=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/mushaf/'+n,{timeout:60000});
 await page.goto(origin+'/rihla/mushaf-preview.html?source=qf&integrated=1');
 const response=await pending;expect(response.ok()).toBe(true);
 const payload=await response.json();
 expect(payload).toMatchObject({source:'quran-foundation',mushaf:19,page:n});
 const sheet=page.locator('.mushaf-sheet[data-independent="true"][data-page="'+n+'"]');
 await expect(sheet).toBeVisible({timeout:60000});
 const glyphs=sheet.locator('.mushaf-glyph[data-verse]');
 await expect(glyphs).toHaveCount(payload.words.length);
 const metadata=payload.words.map(w=>({
  key:w.key,position:w.position,kind:w.kind,
  sajda:w.text.includes('\u06e9'),quarter:w.text.includes('\u06de'),
  stop:Array.from(w.text).filter(c=>/[\u06d6-\u06dc]/u.test(c)).map(c=>c.codePointAt(0).toString(16))
 }));
 const dom=await glyphs.evaluateAll(nodes=>nodes.map(el=>({key:el.getAttribute('data-verse'),label:el.getAttribute('aria-label'),char:el.querySelector('.mushaf-glyph-ink').textContent,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})));
 for(let i=0;i<metadata.length;i++){
  const w=payload.words[i],d=dom[i];
  expect(d.key).toBe(w.key);
  expect(d.char).toBe(w.kind==='end'?w.text:String.fromCodePoint(...w.codes));
  if(w.kind==='word')expect(d.label).toBe(w.text);
  expect(d.width).toBeGreaterThan(0);expect(d.height).toBeGreaterThan(0);
 }
 const rows=targets.filter(t=>t.page===n).map(t=>{
  const matching=metadata.filter(w=>w.key===t.key);
  return {...t,versePresent:matching.length>0,verseStartPresent:matching.some(w=>w.position===1),verseEndPresent:matching.some(w=>w.kind==='end'),sourceMarkedWords:matching.filter(w=>w[t.kind]).map(w=>({position:w.position,kind:w.kind}))};
 });
 expect(rows.every(row=>row.versePresent)).toBe(true);
 const stopCounts={};
 for(const w of metadata)for(const code of w.stop)stopCounts[code]=(stopCounts[code]??0)+1;
 // An absent Unicode marker is a finding, not proof of absence in a private-use glyph.
 // Presence in the source/DOM is not proof that the individual mark is visually correct.
 console.log('W1_MARK_EVIDENCE '+JSON.stringify({project:info.project.name,page:n,targets:rows,pageSajdaWords:metadata.filter(w=>w.sajda).length,pageQuarterWords:metadata.filter(w=>w.quarter).length,stopCounts}));
});
