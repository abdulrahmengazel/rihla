import {getRuntime} from '../runtime.mjs';
export const config={schedule:'* * * * *'};
export default async ()=>{
 try{
  if(process.env.RIHLA_PUSH_CRON_ENABLED!=='true')return new Response('Disabled',{status:200});
  const runtime=getRuntime();
  if(!runtime)return new Response('Disabled',{status:200});
  const result=await runtime.dispatch();
  console.log('Reminder batch',JSON.stringify(result));
  return new Response('OK',{status:200});
 }catch{console.error('Reminder batch failed');return new Response('Unavailable',{status:503})}
};
