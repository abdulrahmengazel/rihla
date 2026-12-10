import {getRuntime} from '../runtime.mjs';
export const config={path:['/v1/reminders/config','/v1/reminders/devices','/v1/reminders/devices/:device'],rateLimit:{action:'rate_limit',aggregateBy:['ip','domain'],windowSize:60,windowLimit:60}};
export default async request=>{
 try{const runtime=getRuntime();if(runtime)return await runtime.api(request)}catch{/* No credentials or request content in logs. */}
 return new Response(JSON.stringify({error:'Reminder service unavailable'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
};
