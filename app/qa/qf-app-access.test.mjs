import test from 'node:test';
import assert from 'node:assert/strict';
import {appAccess,APP_ORIGIN,pageParam} from '../server/qf-app-access.mjs';
const url='https://backend.example/api/mushaf/1';
const req=(origin,method='GET')=>new Request(url,{method,headers:origin?{origin}:{}});
const production={deploy:{context:'production'}};
test('public mode is off by default and private preview remains accessible',()=>{
 assert.equal(appAccess(req(APP_ORIGIN),production).response.status,403);
 assert.equal(appAccess(req(null),{user:{id:'team'}}).response,undefined);
 assert.equal(appAccess(req('https://evil.example'),{user:{id:'team'}}).response.status,403);
});
test('public candidate only admits configured origin on production deploy',()=>{
 const opts={publicEnabled:true};
 assert.equal(appAccess(req(APP_ORIGIN),production,opts).headers['Access-Control-Allow-Origin'],APP_ORIGIN);
 for(const origin of [null,'null','https://evil.example',APP_ORIGIN+'.evil.example'])assert.equal(appAccess(req(origin),production,opts).response.status,403);
 assert.equal(appAccess(req(APP_ORIGIN),{deploy:{context:'deploy-preview'}},opts).response.status,403);
 assert.equal(appAccess(req(APP_ORIGIN,'POST'),production,opts).response.status,405);
 assert.equal(appAccess(req(APP_ORIGIN),production,opts).headers['Cache-Control'],'no-store');
});
test('page range is canonical',()=>{
 for(const v of ['0','605','01','1.0','1e2','-1','',undefined])assert.equal(pageParam(v),null);
 assert.equal(pageParam('1'),1);assert.equal(pageParam('604'),604);
});
