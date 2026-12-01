import {FONT_CACHE,cached,saveResource,dropResource,fetchResource} from './mushaf-cache';
import {isFont,requiredFonts,type MushafPage} from './mushaf-repository';
import {QCF4_REVISION,QCF4_REPOSITORY} from './mushaf-source';
const base='https://cdn.jsdelivr.net/gh/'+QCF4_REPOSITORY+'@'+QCF4_REVISION+'/fonts-woff2/';
const loaded=new Map<string,Promise<void>>();
export function fontUrl(name:string){if(!isFont(name))throw new Error('Unknown Mushaf font');return base+name+(name==='QCF4_QBSML'?'':'_W')+'.woff2'}
async function fontFace(name:string,response:Response){const face=new FontFace(name,await response.arrayBuffer());await face.load();if(face.status!=='loaded')throw Error('Font load failed: '+name);return face}
async function obtainFont(name:string,persist:boolean,signal?:AbortSignal){const url=fontUrl(name);signal?.throwIfAborted();const hit=await cached(FONT_CACHE,url);if(hit){try{return await fontFace(name,hit)}catch{await dropResource(FONT_CACHE,url)}}const response=await fetchResource(url,signal);const face=await fontFace(name,response.clone());signal?.throwIfAborted();if(persist)await saveResource(FONT_CACHE,url,response);return face}
export async function downloadMushafFont(name:string,signal?:AbortSignal){await obtainFont(name,true,signal)}
export function loadMushafFont(name:string):Promise<void>{
 fontUrl(name);
 const existing=loaded.get(name);if(existing)return existing;
 const task=(async()=>{
  const face=await obtainFont(name,false);
  document.fonts.add(face);
 })();
 loaded.set(name,task);void task.catch(()=>{if(loaded.get(name)===task)loaded.delete(name)});
 return task;
}
export async function loadPageFonts(page:MushafPage){await Promise.all(requiredFonts(page).map(loadMushafFont))}
