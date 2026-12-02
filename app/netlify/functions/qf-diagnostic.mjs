import {createQfClient} from '../../server/qf-content.mjs';
export default async function handler(request,context){
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 const reply=(body,status)=>Response.json(body,{status,headers});
 if(request.method!=='GET')return reply({error:'Method not allowed'},405);
 if(!context.user?.id)return reply({error:'Team login required'},403);
 try{
  const client=createQfClient({clientId:Netlify.env.get('QF_CLIENT_ID'),clientSecret:Netlify.env.get('QF_CLIENT_SECRET'),scope:'content.quran.read'});
  const page=await client.page(1);
  return reply({ok:true,source:page.source,page:page.page,wordCount:page.words.length},200);
 }catch(error){return reply({ok:false,upstreamStatus:Number.isInteger(error.status)?error.status:null},502)}
}
export const config={path:'/api/diagnostic',method:'GET',rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:5}};
