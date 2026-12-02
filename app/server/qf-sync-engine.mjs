import { validateSnapshot } from './qf-sync-store.mjs';

// A changed resource triggers a fresh authoritative snapshot rather than
// applying unverified record-level mutation semantics.
export function createSyncEngine({ client, store, maxPages = 100 }) {
  let pending;
  async function run() {
    const previous = await store.load();
    let token = previous?.token;
    let refresh = !previous;
    const seen = new Set();
    for (let page = 0; page < maxPages; page++) {
      const response = await client.sync(token ? { sync_token: token } : { bootstrap: 'true' });
      const sync = response?.sync;
      if (!Array.isArray(sync?.mutations) || typeof sync.has_more !== 'boolean' ||
          typeof sync.next_sync_token !== 'string' || !sync.next_sync_token.trim()) throw Error('Invalid sync response');
      for (const mutation of sync.mutations) {
        if (mutation.resource_group !== 'mushafs' || mutation.resource_id !== 19) throw Error('Unexpected resource');
        if (mutation.type === 'RESOURCE_DELETE') throw Error('Mushaf resource removed');
        refresh = true;
      }
      const next = sync.next_sync_token;
      if (sync.has_more && (next === token || seen.has(next))) throw Error('Repeated checkpoint');
      seen.add(next);
      token = next;
      if (!sync.has_more) {
        const snapshot = refresh ? await client.snapshot() : previous.snapshot;
        validateSnapshot(snapshot);
        await store.save({ schema: 1, token, snapshot });
        return { refreshed: refresh, pages: page + 1 };
      }
    }
    throw Error('Sync pagination limit');
  }
  return {
    sync() {
      if (!pending) pending = run().finally(() => { pending = undefined; });
      return pending;
    }
  };
}
