import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFileSyncStore } from '../server/qf-sync-store.mjs';

function state(token) {
  return { schema: 1, token, snapshot: { resource_group: 'mushafs', resource_id: 19,
    records: Array.from({length:604}, (_,i) => [
      {record_type:'mushaf_page',page_number:i+1},
      {record_type:'mushaf_word',page_number:i+1,line_number:1,text:'fixture'}
    ]).flat() } };
}
test('checkpoint persists across store instances; invalid update preserves old state', async () => {
  const dir = await mkdtemp(join(tmpdir(),'rihla-sync-'));
  try {
    const path = join(dir,'state.json');
    const store = createFileSyncStore(path);
    assert.equal(await store.load(),null);
    await store.save(state('first'));
    assert.deepEqual(await createFileSyncStore(path).load(),state('first'));
    const invalid = state('second');
    invalid.snapshot.records.pop();
    assert.throws(()=>store.save(invalid),/Incomplete/);
    assert.equal((await store.load()).token,'first');
    await store.save(state('second'));
    assert.equal((await store.load()).token,'second');
  } finally { await rm(dir,{recursive:true,force:true}); }
});
