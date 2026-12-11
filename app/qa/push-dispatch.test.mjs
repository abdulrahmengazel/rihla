import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openReminderQueue,dispatchDue,validEvent,MAX_HORIZON} from '../server/reminders/dispatch.mjs';

const now=Date.parse('2026-12-09T12:00:00Z');
const device='example-test-device-123456';
const event={id:'2026-12-09:prayer2:dhikr',date:'2026-12-09',kind:'dhikr',at:now+60000,expires:now+3600000,categories:['prayer2']};

test('push queue persists scheduled events and never dispatches a claimed event twice',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'rihla-push-'));
 let q;
 try{
  const file=join(dir,'queue.sqlite');
  q=openReminderQueue(file);
  q.replace(device,[event],now);
  assert.deepEqual(q.claim(now),[]);
  q.close();q=openReminderQueue(file);
  const sent=[];
  const send=async(d,e,opts)=>sent.push({d,e,opts});
  await dispatchDue(q,send,()=>event.at);
  assert.equal(sent.length,1);
  assert.equal(sent[0].d,device);
  assert.equal(sent[0].opts.ttl,120);
  q.replace(device,[event],now);
  await dispatchDue(q,send,()=>event.at);
  assert.equal(sent.length,1);
 }finally{q?.close();rmSync(dir,{recursive:true,force:true})}
});

test('invalid, expired, late and revoked schedules cannot dispatch',async()=>{
 const q=openReminderQueue(':memory:');
 try{
  assert.equal(validEvent({...event,at:now+MAX_HORIZON+1},now),false);
  assert.throws(()=>q.replace(device,[event,event],now));
  q.replace(device,[event],now);
  q.revoke(device);
  assert.deepEqual(q.claim(event.at),[]);
  q.replace(device,[event],now);
  const send=async()=>assert.fail('must not send late reminder');
  await dispatchDue(q,send,()=>event.at+120001);
  assert.deepEqual(q.claim(event.at+120001),[]);
 }finally{q.close()}
});

test('expired subscription revokes all remaining reminders',async()=>{
 const q=openReminderQueue(':memory:');
 try{
  const later={...event,id:'2026-12-09:prayer3:dhikr',categories:['prayer3','evening'],at:now+600000,expires:now+3600000};
  q.replace(device,[event,later],now);
  const result=await dispatchDue(q,async()=>{throw Object.assign(Error('Gone'),{statusCode:410})},()=>event.at);
  assert.equal(result[0].status,'failed');
  assert.deepEqual(q.claim(later.at),[]);
 }finally{q.close()}
});

test('replacing a schedule cancels old pending events',()=>{
 const q=openReminderQueue(':memory:');
 try{
  q.replace(device,[event],now);
  q.replace(device,[],now);
  assert.deepEqual(q.claim(event.at),[]);
 }finally{q.close()}
});
