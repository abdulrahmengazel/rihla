import {isFont,requiredFonts,type MushafPage} from './mushaf-repository';
import {QCF4_REVISION,QCF4_REPOSITORY} from './mushaf-source';
const base='https://cdn.jsdelivr.net/gh/'+QCF4_REPOSITORY+'@'+QCF4_REVISION+'/fonts-woff2/';
const loaded=new Map<string,Promise<void>>();
export function fontUrl(name:string){if(!isFont(name))throw new Error('Unknown Mushaf font');return base+name+(name==='QCF4_QBSML'?'':'_W')+'.woff2'}
export function loadMushafFont(name:string):Promise<void>{
 const url=fontUrl(name);
 const existing=loaded.get(name);if(existing)return existing;
 const task=(async()=>{
  const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error('Font request failed: '+name);
  const bytes=await response.arrayBuffer();
  const face=new FontFace(name,bytes);
  await face.load();
  if(face.status!=='loaded')throw new Error('Font load failed: '+name);
  document.fonts.add(face);
 })();
 loaded.set(name,task);void task.catch(()=>{if(loaded.get(name)===task)loaded.delete(name)});
 return task;
}
export async function loadPageFonts(page:MushafPage){await Promise.all(requiredFonts(page).map(loadMushafFont))}
