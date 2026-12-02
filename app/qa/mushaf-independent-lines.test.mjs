import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'vite';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'rihla-lines-'));
let render;
try{
 const result=await build({configFile:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:fileURLToPath(new URL('../src/quran/mushaf-qf.ts',import.meta.url)),formats:['es'],fileName:'audit'}}});
 const output=Array.isArray(result)?result[0].output:result.output;
 const file=join(dir,'audit.mjs');await writeFile(file,output.find(x=>x.type==='chunk').code);
 render=(await import(pathToFileURL(file).href)).independentOfficialLines;
}finally{await rm(dir,{recursive:true,force:true})}
const word=(key,position,line,kind='word')=>({key,position,line,kind,text:'fixture',codes:kind==='end'?[]:[0xe001]});
const payload=(page,words)=>({source:'quran-foundation',mushaf:19,page,words});
test('first page heading and end marker',()=>{
 const words=Array.from({length:7},(_,i)=>[word('1:'+(i+1),1,i+2),word('1:'+(i+1),2,i+2,'end')]).flat();
 const lines=render(1,payload(1,words));
 assert.equal(lines.length,8);assert.equal(lines[0].words[0].type,'surah_header');assert.equal(lines[7].words[1].type,'end');
});
test('second page heading and bismillah',()=>{
 const words=Array.from({length:6},(_,i)=>word('2:1',i+1,i+3));
 const lines=render(2,payload(2,words));
 assert.equal(lines[0].words[0].type,'surah_header');assert.equal(lines[1].words[0].type,'bismillah');
});
test('rejects unexpected internal gap',()=>assert.throws(()=>render(3,payload(3,[word('2:6',1,1),word('2:6',2,3)]))));
test('rejects malformed glyph',()=>assert.throws(()=>render(1,payload(1,[{...word('1:1',1,2),codes:[65]}]))));
test('rejects wrong page',()=>assert.throws(()=>render(2,payload(1,[word('1:1',1,2)]))));
