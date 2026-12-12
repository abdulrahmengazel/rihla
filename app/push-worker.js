// App-shell Service Worker extension; no remote script imports.
(()=>{
 const cacheName='rihla-v4-push-state-v1';
 const gateUrl=new URL('__rihla_push_gate__',self.registration.scope).href;
 const inFlight=new Set();
 const enrollmentPattern=/^[A-Za-z0-9_-]{43}$/;
 async function verifyEnrollment(payload){
  if(typeof payload.id!=='string'||typeof payload.proof!=='string'||!enrollmentPattern.test(payload.id)||!enrollmentPattern.test(payload.proof)||inFlight.has(payload.id))return;
  inFlight.add(payload.id);
  try{
   const marker=new URL('__rihla_push_enrollment__/'+payload.id,self.registration.scope).href;
   const cache=await caches.open(cacheName),pending=await cache.match(marker);
   if(!pending)return;
   const state=await pending.json();
   if(!Number.isFinite(state.expires)||state.expires<=Date.now()||state.proof)return;
   // Push subscriptions are user-visible only. Do not accept arbitrary remote text.
   await self.registration.showNotification('رحلة — التحقق من الإشعارات',{body:'تم التحقق من وصول الإشعارات إلى هذا الجهاز.',tag:'rihla:enrollment',icon:new URL('icon.svg',self.registration.scope).href,lang:'ar',dir:'rtl'});
   const latest=await caches.match(marker,{cacheName});
   if(!latest||state.expires<=Date.now())return;
   const current=await latest.json();
   if(current.expires!==state.expires||current.proof)return;
   await cache.put(marker,new Response(JSON.stringify({expires:state.expires,proof:payload.proof})));
  }finally{inFlight.delete(payload.id)}
 }
 self.addEventListener('push',event=>{
  event.waitUntil((async()=>{
   let id;
   try{
    const payload=event.data?.json();
    if(payload?.version===1&&payload.kind==='enrollment'){await verifyEnrollment(payload);return}
    if(!payload||payload.version!==1||typeof payload.id!=='string'||!/^\d{4}-\d{2}-\d{2}:(prayer[0-4]|morning):(prayer|dhikr)$/.test(payload.id)||inFlight.has(payload.id))return;
    id=payload.id;inFlight.add(id);
    const cache=await caches.open(cacheName);
    const gate=await cache.match(gateUrl);
    if(!gate)return;
    const {entries}=await gate.json();
    const entry=Array.isArray(entries)&&entries.find(x=>x?.event?.id===id);
    if(!entry)return;
    const expected=entry.event,now=Date.now();
    if(payload.kind!==expected.kind||payload.date!==expected.date||payload.expires!==expected.expires||JSON.stringify(payload.categories)!==JSON.stringify(expected.categories)||!Number.isFinite(expected.at)||!Number.isFinite(expected.expires)||now<expected.at||now>=expected.expires||now-expected.at>120000)return;
    const marker=new URL('__rihla_push_sent__/'+encodeURIComponent(id),self.registration.scope).href;
    if(await cache.match(marker))return;
    // Re-check the live gate before display; revocation clears it.
    const latest=await caches.match(gateUrl,{cacheName});
    if(!latest||!(await latest.json()).entries?.some(x=>x?.event?.id===id&&x.event.at===expected.at&&JSON.stringify(x.message)===JSON.stringify(entry.message)))return;
    const {title,body,query}=entry.message??{};
    if(typeof title!=='string'||typeof body!=='string'||typeof query!=='string'||!query.startsWith('?section='))return;
    await cache.put(marker,new Response('1'));
    await self.registration.showNotification(title,{body,tag:'rihla:'+id,icon:new URL('icon.svg',self.registration.scope).href,lang:'ar',dir:'rtl',data:{query}});
   }catch{/* Never display unverified or malformed payloads. */}
   finally{if(id)inFlight.delete(id)}
  })());
 });
})();
