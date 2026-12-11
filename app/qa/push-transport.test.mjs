import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWebPushTransport} from '../server/reminders/web-push-transport.mjs';

const event={id:'2026-12-09:prayer3:dhikr',kind:'dhikr',date:'2026-12-09',categories:['prayer3','evening'],expires:1800000000000,location:'not transmitted',counts:{private:1}};
const subscription={endpoint:'https://push.example.invalid/device',keys:{p256dh:'public-test',auth:'test-auth'}};
const vapid={subject:'mailto:test@example.invalid',publicKey:'fake-public',privateKey:'fake-private'};
test('push adapter passes bounded payload and server credentials to injected sender',async()=>{
 const calls=[];
 const send=createWebPushTransport({webPush:{sendNotification:async(...args)=>calls.push(args)},loadSubscription:async()=>subscription,allowedOrigins:['https://push.example.invalid'],vapid});
 await send('device',event,{ttl:120});
 const [sub,payload,options]=calls[0];
 assert.deepEqual(sub,subscription);
 assert.deepEqual(JSON.parse(payload),{version:1,id:event.id,kind:event.kind,date:event.date,categories:event.categories,expires:event.expires});
 assert.equal(options.TTL,120);
 assert.equal(options.vapidDetails,vapid);
});
test('unapproved endpoint never invokes sender',async()=>{
 const send=createWebPushTransport({webPush:{sendNotification:async()=>assert.fail('must not send')},loadSubscription:async()=>({...subscription,endpoint:'https://other.example.invalid/device'}),allowedOrigins:['https://push.example.invalid'],vapid});
 await assert.rejects(send('device',event,{ttl:30}),/Invalid push subscription/);
});
