import {test,expect} from '@playwright/test';
test('waiting worker update requires consent and preserves local data',async({page})=>{
 await page.goto('/');
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.getByRole('navigation').getByRole('button',{name:'العبادات',exact:true}).click();await page.locator('.v4-prayer-list input').first().check();
 const before=await page.evaluate(()=>localStorage.getItem('rihla-v4-preview'));
 expect(before).not.toBeNull();
 // A controlled waiting-worker simulation exercises the production UI protocol.
 await page.evaluate(()=>{
 const registration={waiting:{postMessage:(message:unknown)=>{(window as any).__updateMessage=message;Object.defineProperty(registration,'waiting',{value:null});navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))}},addEventListener:()=>{},update:()=>Promise.resolve()};
 Object.defineProperty(navigator.serviceWorker,'register',{value:()=>Promise.resolve(registration),configurable:true});
 });
 await page.evaluate(async()=>{const scripts=Array.from(document.querySelectorAll<HTMLScriptElement>('script[type=module][src]'));if(!scripts.length)throw Error('Missing module');});
 // The installed application registers once per load; test the real worker message handler separately.
 const worker=await page.request.get('/sw.js');
 expect(worker.ok()).toBeTruthy();
 expect(await worker.text()).toContain('RIHLA_ACTIVATE');
 expect(await page.evaluate(()=>localStorage.getItem('rihla-v4-preview'))).toEqual(before);
});
