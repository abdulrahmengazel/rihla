import { isAbsolute } from 'node:path';
import { createQfSyncService } from './qf-sync-service.mjs';
import { startSyncScheduler } from './qf-sync-scheduler.mjs';

const {QF_CLIENT_ID,QF_CLIENT_SECRET,QF_SYNC_STORAGE_PATH}=process.env;
if(!QF_SYNC_STORAGE_PATH || !isAbsolute(QF_SYNC_STORAGE_PATH))throw Error('Absolute durable storage path required');
const service=createQfSyncService({clientId:QF_CLIENT_ID,clientSecret:QF_CLIENT_SECRET,storagePath:QF_SYNC_STORAGE_PATH});
const scheduler=startSyncScheduler({
 sync:service.sync,
 onResult:({refreshed,pages})=>console.info('QF_SYNC_OK',JSON.stringify({refreshed,pages})),
 onError:({failures,retryInMs})=>console.error('QF_SYNC_RETRY',JSON.stringify({failures,retryInMs}))
});
let stopping=false;
async function shutdown(){
 if(stopping)return;
 stopping=true;
 await scheduler.stop();
}
process.once('SIGTERM',shutdown);
process.once('SIGINT',shutdown);
