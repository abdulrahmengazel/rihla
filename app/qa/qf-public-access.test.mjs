import test from 'node:test';
import assert from 'node:assert/strict';
import {publicHeaders,publicPage} from '../server/qf-public-access.mjs';
import pageHandler from '../netlify/functions/qf-mushaf.mjs';
import fontHandler from '../netlify/functions/qf-mushaf-font.mjs';
const origin='https://abdulrahmengazel.github.io';
const req=(o)=>new Request('https://example.test/api/mushaf/1',{headers:o?{Origin:o}:{}});
test('exact origin only',()=>{
 assert.equal(publicHeaders(req(origin))['Access-Control-Allow-Origin'],origin);
 for(const o of [undefined,'null','https://evil.test',origin+'.evil.test'])assert.equal(publicHeaders(req(o)),null);
});
test('strict page bounds',()=>{
 for(const p of ['1','604'])assert.equal(publicPage(p),Number(p));
 for(const p of ['0','605','01','1.5','1e2',undefined])assert.equal(publicPage(p),null);
});
test('both handlers reject foreign origin and invalid pages before upstream access',async()=>{
 for(const handler of [pageHandler,fontHandler]){
  assert.equal((await handler(req('https://evil.test'),{params:{page:'1'}})).status,403);
  const response=await handler(req(origin),{params:{page:'605'}});
  assert.equal(response.status,400);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin);
 }
});

test('reject unsupported methods before upstream access',async()=>{
 for(const handler of [pageHandler,fontHandler]){
  const request=new Request('https://example.test/api/mushaf/1',{method:'POST',headers:{Origin:origin}});
  assert.equal((await handler(request,{params:{page:'1'}})).status,405);
 }
});
test('font endpoint rejects malformed revision before upstream access',async()=>{
 const request=new Request('https://example.test/api/mushaf-font/1?rev=invalid',{headers:{Origin:origin}});
 assert.equal((await fontHandler(request,{params:{page:'1'}})).status,400);
});
test('CORS exposes only required metadata and never credentials',()=>{
 const headers=publicHeaders(req(origin));
 assert.equal(headers['Access-Control-Allow-Credentials'],undefined);
 assert.equal(headers['Cache-Control'],'no-store');
 assert.equal(headers['Vary'],'Origin');
});
