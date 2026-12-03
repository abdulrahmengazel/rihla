export type MushafTheme='system'|'light'|'dark'|'paper';
export const TAJWEED_KEY='rihla-mushaf-tajweed-v1';
export const THEME_KEY='rihla-mushaf-preview-theme-v1';
export const themeOptions:readonly {id:MushafTheme;label:string}[]=[{id:'system',label:'حسب النظام'},{id:'light',label:'فاتح'},{id:'dark',label:'داكن'},{id:'paper',label:'ورقي'}];
export function isMushafTheme(value:unknown):value is MushafTheme{return themeOptions.some(t=>t.id===value)}
export function readMushafTheme(storage:Pick<Storage,'getItem'>):MushafTheme{try{const value=storage.getItem(THEME_KEY);return isMushafTheme(value)?value:'system'}catch{return 'system'}}
export function writeMushafTheme(storage:Pick<Storage,'setItem'>,theme:MushafTheme){if(!isMushafTheme(theme))throw new RangeError('Invalid Mushaf theme');storage.setItem(THEME_KEY,theme)}
