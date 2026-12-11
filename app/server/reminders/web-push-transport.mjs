// Adapter for the server-side web-push library, injected by the eventual service.
// Neither this module nor the queue opens a public HTTP endpoint.
export function createWebPushTransport({webPush,loadSubscription,allowedOrigins,vapid}){
 if(typeof webPush?.sendNotification!=='function'||typeof loadSubscription!=='function'||
  !Array.isArray(allowedOrigins)||!allowedOrigins.length||
  typeof vapid?.subject!=='string'||!vapid.publicKey||!vapid.privateKey)throw Error('Missing push transport configuration');
 const allowed=new Set(allowedOrigins.map(value=>{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.origin!==value||url.username||url.password)throw Error('Invalid push provider origin');
  return url.origin;
 }));
 return async(device,event,{ttl})=>{
  const sub=await loadSubscription(device);
  if(!sub)throw Object.assign(Error('Subscription missing'),{statusCode:410});
  const url=new URL(sub.endpoint);
  if(url.protocol!=='https:'||url.username||url.password||url.hash||!allowed.has(url.origin)||
   typeof sub.keys?.p256dh!=='string'||typeof sub.keys?.auth!=='string')throw Error('Invalid push subscription');
  if(!Number.isInteger(ttl)||ttl<1||ttl>120)throw Error('Invalid push TTL');
  // Do not send locations, prayer history, diary entries or raw reading counts.
  const payload=JSON.stringify({version:1,id:event.id,kind:event.kind,date:event.date,categories:event.categories,expires:event.expires});
  await webPush.sendNotification({endpoint:url.href,keys:{p256dh:sub.keys.p256dh,auth:sub.keys.auth}},payload,{
   TTL:ttl,urgency:'normal',vapidDetails:vapid,timeout:10000,
  });
 };
}
