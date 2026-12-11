const json=(status,body,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
const MAX_BODY=65536;
async function readBody(request){
 if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')throw Object.assign(Error('Expected JSON'),{status:415});
 if(Number(request.headers.get('content-length'))>MAX_BODY)throw Object.assign(Error('Body too large'),{status:413});
 const reader=request.body?.getReader();
 if(!reader)throw Object.assign(Error('Missing body'),{status:400});
 const chunks=[];let size=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY){await reader.cancel();throw Object.assign(Error('Body too large'),{status:413})}chunks.push(Buffer.from(value))}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
 }catch(error){if(error.status)throw error;throw Object.assign(Error('Invalid JSON'),{status:400})}
 finally{reader.releaseLock()}
}
export function createDeviceApi({registry,appOrigin,publicAppOrigin,publicKey,selfEnrollment}){
 const url=new URL(appOrigin);
 if(url.protocol!=='https:'||url.origin!==appOrigin||typeof publicKey!=='string'||!publicKey)throw Error('Invalid API configuration');
 if(publicAppOrigin!==undefined&&(typeof publicAppOrigin!=='string'||new URL(publicAppOrigin).protocol!=='https:'||new URL(publicAppOrigin).origin!==publicAppOrigin))throw Error('Invalid public app origin');
 const corsFor=origin=>({'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Methods':'GET, POST, PUT, DELETE, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Cache-Control':'no-store'});
 return async request=>{
  const requestUrl=new URL(request.url);
  const origin=request.headers.get('origin');
  // Same-origin browsers may omit Origin for a safe GET. Never extend this exception to writes.
  const sameOriginConfig=origin===null&&request.method==='GET'&&requestUrl.origin===appOrigin&&requestUrl.pathname==='/v1/reminders/config'&&request.headers.get('sec-fetch-site')==='same-origin';
  if(origin!==appOrigin&&!(publicAppOrigin&&origin===publicAppOrigin)&&!sameOriginConfig)return json(403,{error:'Origin not allowed'},{Vary:'Origin'});
  const cors=corsFor(sameOriginConfig?appOrigin:origin);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  const path=new URL(request.url).pathname;
  const respond=(status,body)=>json(status,body,cors);
  try{
   if(path==='/v1/reminders/config'&&request.method==='GET')return respond(200,{publicKey,...(selfEnrollment&&origin===publicAppOrigin?{selfEnrollment:true}:{})});
   if(request.method==='POST'&&['/v1/reminders/enrollment/challenge','/v1/reminders/enrollment/confirm'].includes(path)){
    if(!selfEnrollment||!publicAppOrigin||origin!==publicAppOrigin)return respond(404,{error:'Not found'});
    const body=await readBody(request);
    if(!body||typeof body!=='object')return respond(400,{error:'Invalid enrollment'});
    if(path.endsWith('/challenge')){await selfEnrollment.challenge(body);return respond(202,{accepted:true})}
    return respond(201,await registry.confirmChallenge(body.id,body.proof,body.subscription,body.consent));
   }
   if(path==='/v1/reminders/devices'&&request.method==='POST'){
    const body=await readBody(request);
    if(!body||typeof body!=='object')return respond(400,{error:'Invalid enrollment'});
    return respond(201,await registry.enroll(body.enrollmentToken,body.subscription,body.consent));
   }
   const device=path.match(/^\/v1\/reminders\/devices\/([A-Za-z0-9_-]{32})$/)?.[1];
   if(!device)return respond(404,{error:'Not found'});
   const token=request.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
   if(!token)return respond(401,{error:'Unauthorized device'});
   if(request.method==='PUT'){
    const body=await readBody(request);
    return respond(200,await registry.replace(device,token,body?.events));
   }
   if(request.method==='DELETE'){await registry.revoke(device,token);return new Response(null,{status:204,headers:cors})}
   return respond(405,{error:'Method not allowed'});
  }catch(error){
   const status=[400,401,409,413,415,429].includes(error?.status)?error.status:500;
   return respond(status,{error:status===500?'Service unavailable':error.message});
  }
 };
}
