import {duas} from './dua';
import {storageKeys,readStored,writeStored} from './storage';
export const duaFavoritesKey=storageKeys.duaFavorites;
export function validDuaFavorites(value:unknown):value is string[]{return Array.isArray(value)&&value.every(x=>typeof x==='string'&&duas.some(d=>d.id===x))&&new Set(value).size===value.length}
export function readDuaFavorites(storage:Storage):string[]{return readStored(storage,duaFavoritesKey,JSON.parse,validDuaFavorites,[])}
export function saveDuaFavorites(storage:Storage,value:string[]){writeStored(storage,duaFavoritesKey,value,validDuaFavorites,JSON.stringify)}
