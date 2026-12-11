import {test,expect} from '@playwright/test';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve('dist');
const oldCache='rihla-v4-shell-legacy-test';
const oldAsset='assets/legacy-AbCd1234.js';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.woff2':'font/woff2'};
test('cached legacy document upgrades without deleting data or interrupting the open page',async({browser})=>{
 let current=false,server,context;
 try{
  const legacyWorker=`const C='${oldCache}';const scope=self.registration.scope;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll([scope+'index.html',scope+'${oldAsset}'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(scope))e.respondWith(caches.open(C).then(c=>c.match(e.request.mode==='navigate'?scope+'index.html':e.request.url)).then(r=>r||fetch(e.request)))});
`;
  server=createServer(async(req,res)=>{
   try{
    const u=new URL(req.url,'http://localhost');
    if(!u.pathname.startsWith('/rihla/'))throw Error('not found');
    const rel=u.pathname.slice('/rihla/'.length)||'index.html';
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type',types[extname(rel)]||'application/octet-stream');
    if(!current){
     if(rel==='sw.js')return res.end(legacyWorker);
     if(rel==='index.html')return res.end('<html><body><h1>Legacy cached reader</h1></body></html>');
     if(rel===oldAsset)return res.end('/* legacy immutable asset */');
     throw Error('not found');
    }
    const file=resolve(root,rel);
    if(!file.startsWith(root+sep))throw Error('not found');
    res.end(await readFile(file));
   }catch{res.writeHead(404);res.end('not found')}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/rihla/';
  context=await browser.newContext();
  const page=await context.newPage();
  await page.goto(base);
  await page.evaluate(async()=>{
   localStorage.setItem('rihla-v4-religious-consent-v1','accepted');
   localStorage.setItem('rihla-mushaf-preview-bookmarks-v1','["2:73"]');
   localStorage.setItem('rihla-mushaf-preview-page','11');
   localStorage.setItem('unrelated-test-data','preserve');
   const c=await caches.open('rihla-v4-push-state-v1');
   await c.put(new URL('__rihla_push_gate__',location.href),new Response('{"entries":[]}'));
   await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
   await navigator.serviceWorker.ready;
  });
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await page.reload();
  await expect(page.getByRole('heading',{name:'Legacy cached reader'})).toBeVisible();
  await page.evaluate(()=>{window.__newController=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{window.__newController=true},{once:true})});
  current=true;
  await page.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update()});
  await expect.poll(()=>page.evaluate(()=>window.__newController),{timeout:30000}).toBe(true);
  await expect(page.getByRole('heading',{name:'Legacy cached reader'})).toBeVisible();
  expect(await page.evaluate(async asset=>await (await fetch(asset)).text(),oldAsset)).toBe('/* legacy immutable asset */');
  await page.reload();
  await expect(page.getByRole('navigation').getByRole('button',{name:'اليوم',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>[localStorage.getItem('rihla-mushaf-preview-bookmarks-v1'),localStorage.getItem('rihla-mushaf-preview-page'),localStorage.getItem('unrelated-test-data')])).toEqual(['["2:73"]','11','preserve']);
  expect(await page.evaluate(async()=>!!await (await caches.open('rihla-v4-push-state-v1')).match(new URL('__rihla_push_gate__',location.href)))).toBe(true);
  await context.setOffline(true);
  try{
   await page.reload();
   await expect(page.getByRole('navigation').getByRole('button',{name:'اليوم',exact:true})).toBeVisible();
  }finally{await context.setOffline(false)}
  await page.getByRole('navigation').getByRole('button',{name:'القرآن',exact:true}).click();
  await expect(page).toHaveURL(/mushaf-preview\.html\?source=qf&integrated=1$/);
  await expect(page.getByRole('button',{name:'فتح التنقل'})).toBeVisible();
 }finally{await context?.close();if(server)await new Promise(r=>server.close(r))}
});
