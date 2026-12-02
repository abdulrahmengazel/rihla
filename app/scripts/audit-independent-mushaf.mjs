import {build} from 'vite';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {validateOfficialVerseSequence} from '../src/quran/mushaf-official-validation.ts';
import {SURAH_VERSE_COUNTS} from '../src/quran/mushaf-audio-data.ts';
import {createQfClient} from '../server/qf-content.mjs';
const client=createQfClient({clientId:process.env.QF_CLIENT_ID,clientSecret:process.env.QF_CLIENT_SECRET});
const dir=await mkdtemp(join(tmpdir(),'rihla-live-'));
try{
 const result=await build({configFile:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:fileURLToPath(new URL('../src/quran/mushaf-qf.ts',import.meta.url)),formats:['es'],fileName:'audit'}}});
 const output=Array.isArray(result)?result[0].output:result.output;
 const file=join(dir,'audit.mjs');await writeFile(file,output.find(x=>x.type==='chunk').code);
 const {independentOfficialLines:render}=await import(pathToFileURL(file).href);
 const pages=process.env.AUDIT_ALL==='true'?Array.from({length:604},(_,i)=>i+1):[1,2,3,49,50,106,187,302,604];
 const failures=[];let passed=0,previous=null,previousPage=0,endCount=0;
 const full=pages.length===604;
 for(const page of pages){
  try{
   const payload=await client.page(page);
   const lines=render(page,payload);
   const actual=lines.flatMap(l=>l.words).filter(w=>w.type==='word'||w.type==='end');
   if(actual.length!==payload.words.length||actual.some((w,i)=>w.verse_key!==payload.words[i].key||w.position!==payload.words[i].position||w.type!==payload.words[i].kind))throw Error('Rendered identity mismatch');
   if(lines.length!==(page<=2?8:15))throw Error('Line count mismatch');
   const first=payload.words[0],last=payload.words.at(-1);
   if(page===1&&(first.key!=='1:1'||first.position!==1))throw Error('Invalid beginning of Mushaf');
   if(previous&&previousPage===page-1)validateOfficialVerseSequence([previous,first],SURAH_VERSE_COUNTS);
   if(page===604&&(last.key!=='114:6'||last.kind!=='end'))throw Error('Invalid end of Mushaf');
   endCount+=payload.words.filter(w=>w.kind==='end').length;
   previous=last;previousPage=page;
   passed++;
  }catch(error){failures.push({page,error:error.message})}
 }
 if(full&&endCount!==6236)failures.push({error:'Expected 6236 canonical verse endings; received '+endCount});
 console.log(JSON.stringify({total:pages.length,passed,endCount,full,failures},null,2));
 if(failures.length)process.exitCode=1;
}finally{await rm(dir,{recursive:true,force:true})}
