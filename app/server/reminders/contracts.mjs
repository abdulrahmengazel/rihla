import {createHash,createECDH} from 'node:crypto';
export const MAX_HORIZON = 7 * 86400000;
export const MAX_LATENESS = 120000;
const eventId = /^\d{4}-\d{2}-\d{2}:(prayer[0-4]|morning):(prayer|dhikr)$/;
const categoryId = /^(prayer[0-4]|morning|evening)$/;
const validDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
export function validEvent(e, now) {
 return !!e && typeof e.id === 'string' && eventId.test(e.id) && validDate(e.date) &&
  e.id.startsWith(e.date+':') && e.id.endsWith(':'+e.kind) &&
  (e.kind==='prayer'||e.kind==='dhikr') &&
  Number.isSafeInteger(e.at) && Number.isSafeInteger(e.expires) &&
  e.at>=now && e.at<=now+MAX_HORIZON && e.expires>e.at && e.expires<=now+MAX_HORIZON+86400000 &&
  Array.isArray(e.categories) && e.categories.length>=1 && e.categories.length<=2 &&
  e.categories.every(c=>typeof c==='string'&&categoryId.test(c)) &&
  e.id.split(':')[1]===e.categories[0] &&
  (e.categories.length===1||e.categories.join(',')==='prayer3,evening') &&
  (e.kind!=='prayer'||/^prayer[0-4]$/.test(e.categories[0]));
}


export const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
export const digest=token=>createHash('sha256').update(token).digest();
export const fail=(status,message)=>Object.assign(Error(message),{status});
const base64url=(value,length)=>typeof value==='string'&&/^[A-Za-z0-9_-]+$/.test(value)&&Buffer.from(value,'base64url').length===length&&Buffer.from(value,'base64url').toString('base64url')===value;

export function createSubscriptionValidator(allowedOrigins){
 const allowed=new Set(allowedOrigins.map(origin=>{
  const url=new URL(origin);
  if(url.protocol!=='https:'||url.origin!==origin)throw Error('Invalid provider origin');
  return origin;
 }));
 if(!allowed.size)throw Error('Push provider allowlist required');
 return value=>{
  try{
   if(!value||typeof value.endpoint!=='string'||value.endpoint.length>2048)return null;
   const url=new URL(value.endpoint);
   if(!allowed.has(url.origin)||url.username||url.password||url.hash||url.pathname==='/')return null;
   const {p256dh,auth}=value.keys??{};
   if(!base64url(p256dh,65)||!base64url(auth,16))return null;
   const point=Buffer.from(p256dh,'base64url');
   if(point[0]!==4)return null;
   const verifier=createECDH('prime256v1');verifier.generateKeys();verifier.computeSecret(point);
   return {endpoint:url.href,keys:{p256dh,auth}};
  }catch{return null}
 };
}

