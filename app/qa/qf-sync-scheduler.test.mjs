import test from 'node:test';
import assert from 'node:assert/strict';
import { startSyncScheduler } from '../server/qf-sync-scheduler.mjs';

test('scheduler backs off, resets after success and stops',async()=>{
 let attempts=0, next, delay, cancelled=false;
 const errors=[];
 const scheduler=startSyncScheduler({
  sync:async()=>{if(++attempts<=3)throw Error('fixture failure');return {}},
  intervalMs:1000,retryMs:10,maxRetryMs:20,
  onError:e=>errors.push(e.retryInMs),
  schedule:(fn,ms)=>{next=fn;delay=ms;return 1},
  cancel:()=>{cancelled=true}
 });
 assert.equal(delay,0);
 await next();assert.equal(delay,10);
 await next();assert.equal(delay,20);
 await next();assert.equal(delay,20);
 await next();assert.equal(delay,1000);
 assert.deepEqual(errors,[10,20,20]);
 await scheduler.stop();
 assert.equal(cancelled,true);
 await next();assert.equal(attempts,4);
});
