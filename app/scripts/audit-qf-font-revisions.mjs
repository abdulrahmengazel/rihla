import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const source=await readFile(new URL('../src/quran/mushaf-qf-font-hashes.ts',import.meta.url),'utf8');
const expected=JSON.parse(source.match(/=\s*(\[[\s\S]*?\]);?\s*$/)?.[1]??'null');
if(!Array.isArray(expected)||expected.length!==604||expected.some(h=>typeof h!=='string'||! /^[a-f0-9]{40}$/.test(h)))throw Error('Invalid font manifest');
let next=1,passed=0;
const failures=[];
async function worker(){
 while(next<=604){
  const page=next++;
  try{
   const response=await fetch('https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p'+page+'.woff2?rihla_rev='+expected[page-1],{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.length>4000000||bytes.subarray(0,4).toString()!=='wOF2')throw Error('Invalid WOFF2');
   const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
   if(hash!==expected[page-1])throw Error('Revision mismatch: '+hash);
   passed++;
  }catch(error){failures.push({page,error:error.message})}
 }
}
await Promise.all(Array.from({length:3},worker));
console.log(JSON.stringify({total:604,passed,failures},null,2));
if(failures.length)process.exitCode=1;
