export const readingSizeKey='rihla-v4-reading-size';
export const validReadingSize=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=22&&n<=44&&n%2===0;
export function readReadingSize(storage:Storage){try{const n=Number(storage.getItem(readingSizeKey));return validReadingSize(n)?n:28}catch{return 28}}
export function saveReadingSize(storage:Storage,n:number){if(!validReadingSize(n))throw Error('Invalid reading size');storage.setItem(readingSizeKey,String(n))}
