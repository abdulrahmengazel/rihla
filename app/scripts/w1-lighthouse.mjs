import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import lighthouse from 'lighthouse';
const root=resolve(process.env.RIHLA_DIST),out=resolve(process.env.RIHLA_LH_OUT);
const origin='https://abdulrahmengazel.github.io',prefix='/rihla/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.png':'image/png'};
await mkdir(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,path,selector] of [
  ['dashboard',prefix,'.today-summary'],
  ['reader-11',prefix+'mushaf-preview.html?source=qf&integrated=1','.mushaf-sheet[data-independent="true"][data-page="11"]']
 ]){
  const context=await browser.createBrowserContext(),page=await context.newPage();
  try{
   await page.setBypassServiceWorker(true);
   await page.setRequestInterception(true);
   page.on('request',async req=>{
    try{
     const u=new URL(req.url());
     if(u.origin!==origin||!u.pathname.startsWith(prefix)){await req.continue();return}
     const p=resolve(root,decodeURIComponent(u.pathname.slice(prefix.length))||'index.html');
     if(!p.startsWith(root+sep)){await req.respond({status:403});return}
     await req.respond({status:200,contentType:types[extname(p)]||'application/octet-stream',headers:{'Cache-Control':'no-store'},body:await readFile(p)});
    }catch{if(!req.isInterceptResolutionHandled())await req.respond({status:404})}
   });
   await page.evaluateOnNewDocument(()=>{
    if(location.origin!=='https://abdulrahmengazel.github.io')return;
    localStorage.setItem('rihla-v4-religious-consent-v1','accepted');
    localStorage.setItem('rihla-mushaf-preview-page','11');
    localStorage.setItem('rihla-mushaf-legacy-migrated-v1','1');
    localStorage.setItem('rihla-mushaf-tajweed-v1','on');
    localStorage.setItem('rihla-mushaf-preview-theme-v1','light');
   });
   const result=await lighthouse(origin+path,{disableStorageReset:true,onlyCategories:['performance','accessibility'],logLevel:'error',output:['json','html'],maxWaitForLoad:60000},undefined,page);
   assert(result?.lhr&&!result.lhr.runtimeError,'Lighthouse runtime error: '+JSON.stringify(result?.lhr?.runtimeError));
   await page.waitForSelector(selector,{timeout:60000,visible:true});
   const lhr=result.lhr;
   const audit=id=>lhr.audits[id]?.numericValue??null;
   const observed=await page.evaluate(sel=>({ready:!!document.querySelector(sel),nowMs:performance.now(),resourceCount:performance.getEntriesByType('resource').length}),selector);
   const summary={name,lighthouse:lhr.lighthouseVersion,performance:lhr.categories.performance.score,accessibility:lhr.categories.accessibility.score,fcpMs:audit('first-contentful-paint'),lcpMs:audit('largest-contentful-paint'),tbtMs:audit('total-blocking-time'),cls:audit('cumulative-layout-shift'),transferBytes:audit('total-byte-weight'),observed,runWarnings:lhr.runWarnings};
   assert(summary.performance!==null&&summary.accessibility!==null);
   console.log('W1_LIGHTHOUSE '+JSON.stringify(summary));
   await writeFile(resolve(out,name+'.json'),JSON.stringify(lhr,null,2));
   await writeFile(resolve(out,name+'.html'),result.report[1]);
   await writeFile(resolve(out,name+'-summary.json'),JSON.stringify(summary,null,2));
  }finally{await context.close()}
 }
}finally{await browser.close()}
