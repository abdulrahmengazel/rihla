import { createQfClient } from './qf-content.mjs';
import { createFileSyncStore } from './qf-sync-store.mjs';
import { createSyncEngine } from './qf-sync-engine.mjs';

export function createQfSyncService({clientId,clientSecret,storagePath,fetcher=fetch}) {
  const client=createQfClient({clientId,clientSecret,scope:'content.sync.read',fetcher});
  const store=createFileSyncStore(storagePath);
  const engine=createSyncEngine({client,store});
  return {sync:engine.sync,load:store.load};
}
