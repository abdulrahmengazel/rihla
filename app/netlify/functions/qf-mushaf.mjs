import {publicHeaders,publicPage} from '../../server/qf-public-access.mjs';
import {createQfClient} from '../../server/qf-content.mjs';
let client;
export default async function handler(request,context){
 const headers=publicHeaders(request);
 if(!headers)return Response.json({error:'Origin not allowed'},{status:403,headers:{'Cache-Control':'no-store','Vary':'Origin'}});
 const respond=(body,status)=>Response.json(body,{status,headers:status===200?{...headers,'X-Rihla-Source':'quran-foundation'}:headers});
 if(request.method!=='GET')return respond({error:'Method not allowed'},405);

 const n=publicPage(context.params.page);
 if(n===null)return respond({error:'Invalid page'},400);
 try{
  client??=createQfClient({clientId:Netlify.env.get('QF_CLIENT_ID'),clientSecret:Netlify.env.get('QF_CLIENT_SECRET'),scope:'content.quran.read'});
  return respond(await client.page(n),200);
 }catch(error){console.warn('Official Mushaf request failed',error.status??'validation/configuration');return respond({error:'Official page unavailable'},502)}
}
export const config={path:'/api/mushaf/:page',method:'GET',rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:120}};
