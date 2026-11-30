import {duas} from './dua';
export const duaFavoritesKey='rihla-v4-dua-favorites';
export function validDuaFavorites(value:unknown):value is string[]{return Array.isArray(value)&&value.every(x=>typeof x==='string'&&duas.some(d=>d.id===x))&&new Set(value).size===value.length}
export function readDuaFavorites(storage:Storage):string[]{try{const value=JSON.parse(storage.getItem(duaFavoritesKey)??'[]');return validDuaFavorites(value)?value:[]}catch{return []}}
export function saveDuaFavorites(storage:Storage,value:string[]){if(!validDuaFavorites(value))throw Error('Invalid favorites');storage.setItem(duaFavoritesKey,JSON.stringify(value))}
