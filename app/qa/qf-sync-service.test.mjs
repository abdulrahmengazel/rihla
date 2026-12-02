import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createQfSyncService } from '../server/qf-sync-service.mjs';

test('authenticated bootstrap persists snapshot and subsequent delta reuses it', async()=>{
 const dir=await mkdtemp(join(tmpdir(),'rihla-service-'));
 const snapshot={resource_group:'mushafs',resource_id:19,records:Array.from({length:604},(_,i)=>[
 {record_type:'mushaf_page',page_number:i+1},
 {record_type:'mushaf_word',page_number:i+1,line_number:1,text:'fixture'}
 ]).flat()};
 let auth=0, snapshots=0;
 const fetcher=async(url,options)=>{
  const u=new URL(url);
  const json=data=>({ok:true,json:async()=>data});
  if(u.hostname==='oauth2.quran.foundation'){
   auth++;
   assert.equal(options.body.get('scope'),'content.sync.read');
   assert.match(options.headers['User-Agent'],/Rihla/);
   return json({access_token:'fixture-token',expires_in:3600});
  }
  assert.equal(options.headers['x-auth-token'],'fixture-token');
  if(u.pathname.endsWith('/resources/snapshots/mushafs/19')){snapshots++;return json(snapshot)}
  assert.ok(u.pathname.endsWith('/resources/sync'));
  assert.equal(u.searchParams.get('resources'),'mushafs:19');
  const bootstrap=u.searchParams.get('bootstrap')==='true';
  if(!bootstrap)assert.equal(u.searchParams.get('sync_token'),'first');
  return json({sync:{mutations:[],has_more:false,next_sync_token:bootstrap?'first':'second'}});
 };
 try{
  const service=createQfSyncService({clientId:'fixture',clientSecret:'fixture',storagePath:join(dir,'state.json'),fetcher});
  assert.equal((await service.sync()).refreshed,true);
  assert.equal((await service.sync()).refreshed,false);
  assert.equal((await service.load()).token,'second');
  assert.equal(auth,1);
  assert.equal(snapshots,1);
 }finally{await rm(dir,{recursive:true,force:true})}
});
