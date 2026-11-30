export const storageKeys={appState:'rihla-v4-preview',duaFavorites:'rihla-v4-dua-favorites',personalDuas:'rihla-v4-personal-duas',bookmarks:'rihla-v4-bookmarks',readingPosition:'rihla-v4-reading-position',prayerLocation:'rihla-v4-prayer-location',city:'rihla-v4-city',country:'rihla-v4-country',method:'rihla-v4-method',readingSize:'rihla-v4-reading-size',dhikr:(date:string)=>'rihla-v4-dhikr-'+date} as const;
export function readStored<T>(storage:Storage,key:string,decode:(raw:string)=>unknown,valid:(value:unknown)=>value is T,fallback:T):T{
 try{const raw=storage.getItem(key);if(raw===null)return fallback;const value=decode(raw);return valid(value)?value:fallback}catch{return fallback}
}
export function writeStored<T>(storage:Storage,key:string,value:T,valid:(value:unknown)=>value is T,encode:(value:T)=>string){
 if(!valid(value))throw Error('Invalid stored value: '+key);
 storage.setItem(key,encode(value));
}
