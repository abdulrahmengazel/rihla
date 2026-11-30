const CACHE='rihla-v2-2';
const root=new URL(self.registration.scope);
const files=['index.html','manifest.json','icon192.png','icon512.svg'];
const urls=files.map(p=>new URL(p,root).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.delete('rihla-v2-1').then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==root.origin)return;
 const shell=url.pathname===root.pathname||url.pathname===new URL('index.html',root).pathname;
 if(!shell&&!urls.includes(url.href))return;
 e.respondWith(fetch(e.request).catch(async()=>{const c=await caches.open(CACHE);return await c.match(shell?urls[0]:e.request)||Response.error()}));
});
