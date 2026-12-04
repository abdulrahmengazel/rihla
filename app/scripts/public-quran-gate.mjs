import {appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const origin='https://abdulrahmengazel.github.io';

function validPage(value,page){
 return value?.source==='quran-foundation'&&value.mushaf===19&&value.page===page&&Array.isArray(value.words)&&value.words.length>0&&value.words.every(w=>
  typeof w?.key==='string'&&/^\d{1,3}:\d{1,3}$/.test(w.key)&&Number.isInteger(w.position)&&w.position>=1&&w.position<=300&&Number.isInteger(w.line)&&w.line>=1&&w.line<=(page<=2?8:15)&&typeof w.text==='string'&&w.text.trim()&&Array.isArray(w.codes)&&
  (w.kind==='word'?w.codes.length>0&&w.codes.every(Number.isInteger):w.kind==='end'&&w.codes.length===0));
}

export async function checkPublicQuranBackend(base,{fetcher=fetch,attempts=2}={}){
 let url;
 try{url=new URL(base||'')}catch{throw Error('Public Quran backend configuration missing or invalid')}
 if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Invalid public Quran backend origin');
 for(const page of [1,604]){
  let ready=false;
  for(let attempt=0;attempt<attempts;attempt++){
   try{
    const response=await fetcher(url.origin+'/api/mushaf/'+page,{headers:{Origin:origin},redirect:'error',signal:AbortSignal.timeout(20000)});
    if(!response.ok||response.headers.get('access-control-allow-origin')!==origin||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')??''))throw Error('Invalid response');
    if(!validPage(await response.json(),page))throw Error('Invalid page');
    ready=true;break;
   }catch{/* Never log arbitrary provider responses or configuration. */}
  }
  if(!ready)throw Error('Public Quran backend check failed for page '+page);
 }
 return url.origin;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const base=await checkPublicQuranBackend(process.env.REQUESTED_QF_BASE);
  if(!process.env.GITHUB_OUTPUT)throw Error('Missing workflow output path');
  appendFileSync(process.env.GITHUB_OUTPUT,'base='+base+'\n');
 }catch(error){
  console.error('::error::'+error.message+'; production release blocked.');
  process.exitCode=1;
 }
}
