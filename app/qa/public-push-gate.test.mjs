import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createECDH} from 'node:crypto';
import {checkPublicPush,apiOrigin} from '../scripts/public-push-gate.mjs';
const appOrigin='https://abdulrahmengazel.github.io';
const key=createECDH('prime256v1');key.generateKeys();
const headers={'Access-Control-Allow-Origin':appOrigin,'Access-Control-Allow-Methods':'GET, POST, PUT, DELETE, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization'};
test('public push gate is disabled by default and verifies explicit CORS when enabled',async()=>{
 assert.equal(await checkPublicPush(undefined,{fetcher:()=>assert.fail('must not access server')}),'');
 let calls=0;
 const fetcher=async(url,options)=>{
  calls++;assert.ok(url.startsWith(apiOrigin+'/v1/reminders/'));assert.equal(options.headers.Origin,appOrigin);assert.equal(options.redirect,'error');
  return options.method==='OPTIONS'?new Response(null,{status:204,headers}):Response.json({publicKey:key.getPublicKey().toString('base64url')},{headers});
 };
 assert.equal(await checkPublicPush('true',{fetcher}),apiOrigin);assert.equal(calls,2);
 await assert.rejects(checkPublicPush('true',{fetcher:async()=>new Response(null,{status:401})}),/unavailable/);
 await assert.rejects(checkPublicPush('true',{fetcher:async()=>Response.json({publicKey:'invalid'},{headers})}),/Invalid/);
 await assert.rejects(checkPublicPush('true',{fetcher:async(url,o)=>o.method==='OPTIONS'?new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Headers':'Content-Type'}}):Response.json({publicKey:key.getPublicKey().toString('base64url')},{headers})}),/preflight/);
});
