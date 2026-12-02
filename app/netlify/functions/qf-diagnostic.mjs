import {createQfClient} from '../../server/qf-content.mjs';
import {createHash} from 'node:crypto';
let client;
export default async function handler(request,context){
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 const reply=(body,status)=>Response.json(body,{status,headers});
 if(request.method!=='GET')return reply({error:'Method not allowed'},405);
 if(!context.user?.id)return reply({error:'Team login required'},403);
 const n=Number(new URL(request.url).searchParams.get('page')??'1');
 if(![1,2,302,604].includes(n))return reply({error:'Invalid diagnostic page'},400);
 try{
  client??=createQfClient({clientId:Netlify.env.get('QF_CLIENT_ID'),clientSecret:Netlify.env.get('QF_CLIENT_SECRET'),scope:'content.quran.read'});
  const [page,font]=await Promise.all([client.page(n),fetch('https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p'+n+'.woff2',{redirect:'error',signal:AbortSignal.timeout(8000)})]);
  if(!font.ok)return reply({ok:false,page:n,fontStatus:font.status},502);
  const bytes=Buffer.from(await font.arrayBuffer());
  if(bytes.length>4000000||bytes.subarray(0,4).toString()!=='wOF2')return reply({ok:false,page:n,error:'Invalid font'},502);
  const revision=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  return reply({ok:true,source:page.source,page:page.page,wordCount:page.words.length,fontBytes:bytes.length,fontRevision:revision},200);
 }catch(error){return reply({ok:false,page:n,upstreamStatus:Number.isInteger(error.status)?error.status:null},502)}
}
export const config={path:'/api/diagnostic',method:'GET',rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:5}};
