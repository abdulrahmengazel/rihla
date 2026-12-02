import {createHash} from 'node:crypto';
import type {Plugin} from 'vite';
// A narrower service-worker scope than the main PWA; only the preview document is controlled.
export function mushafOfflineShell():Plugin{return {name:'mushaf-preview-offline-shell',apply:'build',enforce:'post',generateBundle(_,bundle){
 const entry=Object.values(bundle).find(item=>item.type==='chunk'&&item.isEntry&&item.facadeModuleId?.endsWith('/mushaf-preview.html'));
 if(!entry||entry.type!=='chunk')this.error('Missing Mushaf preview entry');
 const assets=new Set<string>(['mushaf-preview.html']);
 function visit(file:string){if(assets.has(file))return;assets.add(file);const chunk=bundle[file];if(chunk?.type!=='chunk')return;for(const dep of [...chunk.imports,...chunk.dynamicImports,...(chunk.viteMetadata?.importedCss??[]),...(chunk.viteMetadata?.importedAssets??[])])visit(dep)}
 visit(entry.fileName);
 const revision=createHash('sha256').update([...assets].sort().join('|')).digest('hex').slice(0,16);
 this.emitFile({type:'asset',fileName:'mushaf-preview-sw.js',source:
 `const CACHE='rihla-mushaf-preview-shell-${revision}';
const ASSETS=${JSON.stringify([...assets])};
const absolute=p=>new URL(p,self.location.href).href;
const known=new Set(ASSETS.map(absolute));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...known])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rihla-mushaf-preview-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);u.search='';u.hash='';const url=u.href;if(!known.has(url))return;e.respondWith(caches.open(CACHE).then(async c=>await c.match(url)||fetch(e.request)))});
`});
}}}
