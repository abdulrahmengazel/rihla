// Only Rihla-owned namespaces; never call Storage.clear().
export function isRihlaStorageKey(key:string):boolean{
 return key==='rihla-v2'||key.startsWith('rihla-v4-')||key.startsWith('rihla-mushaf-');
}
export function removeRihlaLocalData(storage:Storage):void{
 const keys=Array.from({length:storage.length},(_,i)=>storage.key(i)).filter((key):key is string=>key!==null&&isRihlaStorageKey(key));
 for(const key of keys)storage.removeItem(key);
}
export async function removeRihlaMushafCaches(cacheStorage:CacheStorage):Promise<void>{
 for(const name of await cacheStorage.keys())if(name.startsWith('rihla-mushaf-')||name==='rihla-v4-api-v1')await cacheStorage.delete(name);
}

export async function eraseRihlaBrowserData():Promise<void>{
 const {hasPushDevice,disableBackgroundPush,clearPushGate}=await import('./push-client');
 if(hasPushDevice()){try{await disableBackgroundPush()}catch{await clearPushGate();window.alert('تعذر تأكيد حذف الاشتراك من الخادم. ستُحذف البيانات المحلية، وتنتهي صلاحية الاشتراك خلال سبعة أيام كحد أقصى.')}}
 else await clearPushGate();
 if('caches' in window)await removeRihlaMushafCaches(window.caches);
 removeRihlaLocalData(window.localStorage);
 removeRihlaLocalData(window.sessionStorage);
}
