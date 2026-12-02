import {publicHeaders,publicPage} from '../../server/qf-public-access.mjs';
import {createHash} from 'node:crypto';
const CDN='https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/';
const maxBytes=4_000_000;
export default async function handler(request,context){
 const headers=publicHeaders(request);
 if(!headers)return Response.json({error:'Origin not allowed'},{status:403,headers:{'Cache-Control':'no-store','Vary':'Origin'}});
 const failure=(status,error)=>Response.json({error},{status,headers});
 if(request.method!=='GET')return failure(405,'Method not allowed');
 const n=publicPage(context.params.page),revision=new URL(request.url).searchParams.get('rev');
 if(n===null||!revision||!/^[a-f0-9]{40}$/.test(revision))return failure(400,'Invalid page or revision');
 try{
  const response=await fetch(CDN+'p'+n+'.woff2?rihla_rev='+revision,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(18000)});
  if(!response.ok)return failure(502,'Official font unavailable');
  const bytes=Buffer.from(await response.arrayBuffer());
  if(bytes.length>maxBytes||bytes.subarray(0,4).toString()!=='wOF2')return failure(502,'Invalid font');
  const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(actual!==revision)return failure(409,'Official font revision changed');
  return new Response(bytes,{headers:{...headers,'Content-Type':'font/woff2','X-Rihla-Font-Revision':actual}});
 }catch{return failure(502,'Official font request failed')}
}
export const config={path:'/api/mushaf-font/:page',method:'GET',rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:120}};
