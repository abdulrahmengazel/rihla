import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
const {targets}=JSON.parse(readFileSync(new URL('../qa/w1-quarter-boundaries.json',import.meta.url),'utf8'));
const origin='https://abdulrahmengazel.github.io';
const base=new URL(process.env.VITE_QF_API_BASE);
assert(base.protocol==='https:'&&!base.username&&!base.password&&base.pathname==='/'&&!base.search&&!base.hash);
const pages=new Map();
async function load(n){
 if(pages.has(n))return pages.get(n);
 await delay(1000);
 const response=await fetch(base.origin+'/api/mushaf/'+n,{headers:{Origin:origin},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
 assert(response.ok,'page '+n+' HTTP '+response.status);
 assert.equal(response.headers.get('access-control-allow-origin'),origin);
 assert.match(response.headers.get('content-type')||'',/^application\/json\b/i);
 const p=await response.json();
 assert(p.source==='quran-foundation'&&p.mushaf===19&&p.page===n&&Array.isArray(p.words)&&p.words.length,'Invalid source page '+n);
 // Retain only marker identity and position, never raw content or glyph bytes.
 const metadata=p.words.map(w=>({key:w.key,position:w.position,line:w.line,kind:w.kind,quarter:w.text.includes('\u06de')}));
 pages.set(n,metadata);
 return metadata;
}
const results=[];
for(const target of targets){
 const words=await load(target.page);
 const i=words.findIndex(w=>w.key===target.key&&w.position===1);
 assert(i>=0,'Chapter start not found: '+target.key);
 const same=words.filter(w=>w.key===target.key&&w.quarter);
 const before=i>0?words.slice(Math.max(0,i-3),i):target.page>1?(await load(target.page-1)).slice(-3):[];
 const after=words.slice(i,i+4).filter(w=>w.key!==target.key&&w.quarter);
 const result={...target,targetMarkers:same.map(({key,position,line,kind})=>({key,position,line,kind})),nearbyPreviousMarkers:before.filter(w=>w.quarter),nearbyNextMarkers:after,pageQuarterWords:words.filter(w=>w.quarter).length};
 results.push(result);console.log('W1_QUARTER_BOUNDARY '+JSON.stringify(result));
}
console.log('W1_QUARTER_SUMMARY '+JSON.stringify({targets:results.length,sourceMarkerPresent:results.filter(x=>x.targetMarkers.length).length,sourceMarkerAbsent:results.filter(x=>!x.targetMarkers.length).length,absentWithNearbyMarker:results.filter(x=>!x.targetMarkers.length&&(x.nearbyPreviousMarkers.length||x.nearbyNextMarkers.length)).length,pagesRequested:pages.size}));
