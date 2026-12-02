import {build} from 'vite';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createQfClient} from '../server/qf-content.mjs';
const client=createQfClient({clientId:process.env.QF_CLIENT_ID,clientSecret:process.env.QF_CLIENT_SECRET});
const dir=await mkdtemp(join(tmpdir(),'rihla-live-'));
try{
 const result=await build({configFile:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:fileURLToPath(new URL('../src/quran/mushaf-qf.ts',import.meta.url)),formats:['es'],fileName:'audit'}}});
 const output=Array.isArray(result)?result[0].output:result.output;
 const file=join(dir,'audit.mjs');await writeFile(file,output.find(x=>x.type==='chunk').code);
 const {independentOfficialLines:render}=await import(pathToFileURL(file).href);
 const pages=process.env.AUDIT_ALL==='true'?Array.from({length:604},(_,i)=>i+1):[1,2,3,49,50,106,187,302,604];
 const failures=[];let passed=0;
 for(const page of pages){
  try{
   const payload=await client.page(page);
   const lines=render(page,payload);
   const actual=lines.flatMap(l=>l.words).filter(w=>w.type==='word'||w.type==='end');
   if(actual.length!==payload.words.length||actual.some((w,i)=>w.verse_key!==payload.words[i].key||w.position!==payload.words[i].position||w.type!==payload.words[i].kind))throw Error('Rendered identity mismatch');
   if(lines.length!==(page<=2?8:15))throw Error('Line count mismatch');
   passed++;
  }catch(error){failures.push({page,error:error.message})}
 }
 console.log(JSON.stringify({total:pages.length,passed,failures},null,2));
 if(failures.length)process.exitCode=1;
}finally{await rm(dir,{recursive:true,force:true})}
