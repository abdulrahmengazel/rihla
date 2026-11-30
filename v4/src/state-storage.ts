import {parse,key,type State} from '../../v3/src/model';
import {storageKeys} from './storage';
const previewKey=storageKeys.appState;
export function loadPreview(storage:Storage):State{return parse(storage.getItem(previewKey)??storage.getItem(key))}
export function migrateLegacy(storage:Storage):State{const current=storage.getItem(previewKey);if(current!==null)return parse(current);const legacy=storage.getItem(key);const state=parse(legacy);if(legacy!==null){try{storage.setItem(previewKey,legacy)}catch{/* Preserve legacy if storage is full. */}}return state}
export function hasDivergentLegacy(storage:Storage):boolean{const current=storage.getItem(previewKey),legacy=storage.getItem(key);if(current===null||legacy===null)return false;try{return JSON.stringify(parse(current))!==JSON.stringify(parse(legacy))}catch{return true}}
export function saveAppState(storage:Storage,state:State){storage.setItem(previewKey,JSON.stringify(state))}
