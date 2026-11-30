import {storageKeys,readStored,writeStored} from './storage';
export const readingSizeKey=storageKeys.readingSize;
export const validReadingSize=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=22&&n<=44&&n%2===0;
export function readReadingSize(storage:Storage){return readStored(storage,readingSizeKey,Number,validReadingSize,28)}
export function saveReadingSize(storage:Storage,n:number){writeStored(storage,readingSizeKey,n,validReadingSize,String)}
