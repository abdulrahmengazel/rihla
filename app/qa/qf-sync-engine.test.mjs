import test from 'node:test';
import assert from 'node:assert/strict';
import { createSyncEngine } from '../server/qf-sync-engine.mjs';

const snapshot = {resource_group:'mushafs',resource_id:19,records:Array.from({length:604},(_,i)=>[
  {record_type:'mushaf_page',page_number:i+1},
  {record_type:'mushaf_word',page_number:i+1,line_number:1,text:'fixture'}
]).flat()};
const response=(token,more=false,mutations=[])=>({sync:{next_sync_token:token,has_more:more,mutations}});
test('bootstrap and paginated delta commit only final checkpoint',async()=>{
  let state=null, snapshots=0;
  const calls=[];
  const replies=[response('a'),response('b',true),response('c')];
  const engine=createSyncEngine({store:{load:async()=>state,save:async s=>{state=s}},client:{
    sync:async p=>{calls.push(p);return replies.shift()},
    snapshot:async()=>{snapshots++;return snapshot}
  }});
  const first=engine.sync();
  assert.equal(engine.sync(),first);
  assert.deepEqual(await first,{refreshed:true,pages:1});
  assert.deepEqual(await engine.sync(),{refreshed:false,pages:2});
  assert.equal(state.token,'c');
  assert.equal(snapshots,1);
  assert.deepEqual(calls,[{bootstrap:'true'},{sync_token:'a'},{sync_token:'b'}]);
});
test('failed refresh preserves checkpoint',async()=>{
  const state={schema:1,token:'old',snapshot};
  let saves=0;
  const engine=createSyncEngine({store:{load:async()=>state,save:async()=>{saves++}},client:{
    sync:async()=>response('new',false,[{resource_group:'mushafs',resource_id:19,type:'RESOURCE_UPDATE'}]),
    snapshot:async()=>({...snapshot,records:[]})
  }});
  await assert.rejects(engine.sync(),/Incomplete/);
  assert.equal(saves,0);
  assert.equal(state.token,'old');
});
test('repeated pagination checkpoint fails without saving',async()=>{
  let saves=0;
  const engine=createSyncEngine({store:{load:async()=>({schema:1,token:'old',snapshot}),save:async()=>{saves++}},client:{
    sync:async()=>response('old',true)
  }});
  await assert.rejects(engine.sync(),/Repeated/);
  assert.equal(saves,0);
});
