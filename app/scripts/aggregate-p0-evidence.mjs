import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2];
assert(root,'Provide downloaded P0 artifact directory');
const source=readFileSync(new URL('../src/quran/mushaf-audio-data.ts',import.meta.url),'utf8');
const counts=JSON.parse(source.match(/SURAH_VERSE_COUNTS:readonly number\[\]=\s*(\[[\d,]+\])/)[1]);
assert.equal(counts.length,114);
const canonical=counts.flatMap((count,s)=>Array.from({length:count},(_,a)=>(s+1)+':'+(a+1)));
assert.equal(canonical.length,6236);
const projects=['chromium-mobile','webkit-mobile'];
const ranges=Array.from({length:13},(_,i)=>[i*50+1,Math.min(i*50+50,604)]);
const pages=new Map();
const found=readdirSync(root).filter(n=>n.startsWith('p0-')).sort();
assert.deepEqual(found,ranges.map(([a,b])=>'p0-'+a+'-'+b).sort(),'Artifact coverage differs from expected ranges');
function collect(suites,out=[]){
 for(const suite of suites??[]){
  for(const spec of suite.specs??[])for(const t of spec.tests??[])out.push({spec,t});
  collect(suite.suites,out);
 }
 return out;
}
for(const [a,b] of ranges){
 const name='p0-'+a+'-'+b;
 const report=JSON.parse(readFileSync(join(root,name,'p0-report.json'),'utf8'));
 assert.equal(report.errors?.length??0,0,name+' global errors');
 assert.equal(report.stats.unexpected,0,name+' unexpected results');
 assert.equal(report.stats.skipped,0,name+' skipped');
 assert.equal(report.stats.flaky,0,name+' flaky');
 const tests=collect(report.suites);
 assert.equal(tests.length,(b-a+1)*2,name+' test count');
 for(const {spec,t} of tests){
  assert.equal(t.status,'expected');
  assert.equal(t.results.length,1,'No hidden retries');
  const result=t.results[0];
  assert.equal(result.status,'passed');
  const attachments=result.attachments.filter(x=>x.name==='page-evidence');
  assert.equal(attachments.length,1);
  assert(attachments[0].body,'Missing inline page evidence');
  const ev=JSON.parse(Buffer.from(attachments[0].body,'base64').toString('utf8'));
  assert(projects.includes(ev.project));
  assert.equal(t.projectName,ev.project);
  assert(Number.isInteger(ev.page)&&ev.page>=a&&ev.page<=b);
  assert.equal(spec.title,'integrated P0 page '+ev.page);
  assert.equal(ev.lines,ev.page<=2?8:15);
  assert(Number.isInteger(ev.words)&&ev.words>0);
  assert(Array.isArray(ev.ends)&&ev.ends.length<=ev.words);
  assert.equal(ev.fontsLoaded,true);
  assert.equal(ev.tajweedGeometryStable,true);
  assert.equal(ev.legacyRequests,0);
  const k=ev.project+':'+ev.page;
  assert(!pages.has(k),'Duplicate evidence '+k);
  pages.set(k,ev);
 }
}
const summary={cases:pages.size,uniquePages:604,projects:{}};
assert.equal(pages.size,1208);
for(const project of projects){
 const list=Array.from({length:604},(_,i)=>{
  const row=pages.get(project+':'+(i+1));
  assert(row,'Missing page '+project+' '+(i+1));return row;
 });
 const ends=list.flatMap(row=>row.ends);
 assert.deepEqual(ends,canonical,project+' verse-end sequence');
 summary.projects[project]={pages:list.length,verseEnds:ends.length,lines:list.reduce((n,p)=>n+p.lines,0),wordAndEndRecords:list.reduce((n,p)=>n+p.words,0)};
}
for(let p=1;p<=604;p++){
 const a=pages.get(projects[0]+':'+p),b=pages.get(projects[1]+':'+p);
 assert.deepEqual(a.ends,b.ends,'Engine disagreement on page '+p);
 assert.equal(a.words,b.words,'Engine record count disagreement on page '+p);
}
console.log('P0_AGGREGATE '+JSON.stringify(summary));
