import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,timingSafeEqual,createECDH} from 'node:crypto';
import {MAX_HORIZON,validEvent} from './dispatch.mjs';

const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
const digest=token=>createHash('sha256').update(token).digest();
const fail=(status,message)=>Object.assign(Error(message),{status});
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

// Operator-provisioned enrollment only. No shared credential in the frontend.
// Each one-use token expires after 15 minutes; the device receives its own token.
// Keep the SQLite file on a restricted, encrypted persistent volume.
export function openDeviceRegistry(filename,{queue,allowedOrigins,clock=Date.now}){
 const db=new DatabaseSync(filename);
 db.exec(`
 PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS enrollment(hash BLOB PRIMARY KEY, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS push_devices(id TEXT PRIMARY KEY, token_hash BLOB NOT NULL,
 endpoint_hash BLOB UNIQUE NOT NULL, subscription TEXT NOT NULL, expires INTEGER NOT NULL);
 `);
 const validate=createSubscriptionValidator(allowedOrigins);
 function provision(){
  const token=randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM enrollment WHERE expires<=?').run(clock());
  db.prepare('INSERT INTO enrollment VALUES (?,?)').run(digest(token),clock()+900000);
  return token;
 }
 function enroll(token,subscription,consent){
  if(consent!==true)throw fail(400,'Explicit background consent required');
  if(typeof token!=='string'||!tokenPattern.test(token))throw fail(401,'Invalid enrollment');
  const sub=validate(subscription);
  if(!sub)throw fail(400,'Invalid subscription');
  const id=randomBytes(24).toString('base64url'),secret=randomBytes(32).toString('base64url'),now=clock();
  db.exec('BEGIN IMMEDIATE');
  try{
   const used=db.prepare('DELETE FROM enrollment WHERE hash=? AND expires>?').run(digest(token),now);
   if(used.changes!==1)throw fail(401,'Invalid enrollment');
   if(db.prepare('SELECT 1 FROM push_devices WHERE endpoint_hash=?').get(digest(sub.endpoint)))throw fail(409,'Subscription already registered');
   db.prepare('INSERT INTO push_devices VALUES (?,?,?,?,?)').run(id,digest(secret),digest(sub.endpoint),JSON.stringify(sub),now+MAX_HORIZON);
   db.exec('COMMIT');
   return {id,token:secret,expires:now+MAX_HORIZON};
  }catch(error){db.exec('ROLLBACK');throw error}
 }
 function authenticate(id,token){
  if(typeof id!=='string'||typeof token!=='string'||!tokenPattern.test(token))throw fail(401,'Unauthorized device');
  const row=db.prepare('SELECT token_hash,expires FROM push_devices WHERE id=?').get(id);
  if(!row||row.expires<=clock()||!timingSafeEqual(Buffer.from(row.token_hash),digest(token)))throw fail(401,'Unauthorized device');
 }
 function replace(id,token,events){
  authenticate(id,token);
  const now=clock();
  if(!Array.isArray(events)||events.length>84||!events.every(e=>validEvent(e,now)))throw fail(400,'Invalid schedule');
  if(new Set(events.map(e=>e.id)).size!==events.length)throw fail(400,'Duplicate event');
  queue.replace(id,events,now);
  db.prepare('UPDATE push_devices SET expires=? WHERE id=?').run(now+MAX_HORIZON,id);
  return {expires:now+MAX_HORIZON};
 }
 function revokeInternal(id){
  queue.revoke(id);
  db.prepare('DELETE FROM push_devices WHERE id=?').run(id);
 }
 function revoke(id,token){authenticate(id,token);revokeInternal(id)}
 function loadSubscription(id){
  const row=db.prepare('SELECT subscription FROM push_devices WHERE id=? AND expires>?').get(id,clock());
  return row?JSON.parse(row.subscription):null;
 }
 function prune(){
  const now=clock();
  for(const row of db.prepare('SELECT id FROM push_devices WHERE expires<=?').all(now))revokeInternal(row.id);
  db.prepare('DELETE FROM enrollment WHERE expires<=?').run(now);
 }
 return {provision,enroll,replace,revoke,revokeInternal,loadSubscription,prune,close:()=>db.close()};
}
