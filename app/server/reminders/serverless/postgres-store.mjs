import {randomBytes,timingSafeEqual} from 'node:crypto';
import {MAX_HORIZON,MAX_LATENESS,validEvent,tokenPattern,digest,fail,createSubscriptionValidator} from '../contracts.mjs';

// All state changes for a device are serialized on its row. Claims use SKIP LOCKED
// so concurrent scheduled invocations never select the same pending event.
export function createPostgresStore(pool,{allowedOrigins,clock=Date.now}){
 const validate=createSubscriptionValidator(allowedOrigins);
 const tx=async fn=>{
  const c=await pool.connect();
  try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result}
  catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}
  finally{c.release()}
 };
 // Serialize admission across dynos; persistent quotas survive restarts.
 const admissionLock=async c=>{await c.query('SELECT pg_advisory_xact_lock(73194218)')};
 const maxDevices=24, hourlyLimit=12, challengeTtl=120000;
 async function issueChallenge(id,subscription,consent){
  if(consent!==true||typeof id!=='string'||!tokenPattern.test(id))throw fail(400,'Invalid challenge request');
  const sub=validate(subscription);
  if(!sub)throw fail(400,'Invalid subscription');
  const now=clock(),proof=randomBytes(32).toString('base64url'),endpoint=digest(sub.endpoint);
  try{
   await tx(async c=>{
    await admissionLock(c);
    await c.query('DELETE FROM rihla_push_challenges WHERE created<=$1',[now-3600000]);
    const {rows:[counts]}=await c.query(`SELECT
     (SELECT count(*)::int FROM rihla_push_challenges WHERE created>$1) AS attempts,
     (SELECT count(*)::int FROM rihla_push_challenges WHERE endpoint_hash=$2 AND created>$3) AS recent,
     (SELECT count(*)::int FROM rihla_push_devices WHERE expires>$4) AS devices,
     (SELECT count(*)::int FROM rihla_push_devices WHERE endpoint_hash=$2 AND expires>$4) AS existing`,[now-3600000,endpoint,now-300000,now]);
    if(counts.existing)throw fail(409,'Subscription already registered');
    if(counts.attempts>=hourlyLimit||counts.recent||counts.devices>=maxDevices)throw fail(429,'Enrollment capacity reached');
    await c.query('INSERT INTO rihla_push_challenges(id,endpoint_hash,subscription_hash,proof_hash,created) VALUES($1,$2,$3,$4,$5)',[id,endpoint,digest(JSON.stringify(sub)),digest(proof),now]);
   });
  }catch(e){if(e.code==='23505')throw fail(409,'Challenge already exists');throw e}
  return {subscription:sub,proof};
 }
 async function confirmChallenge(id,proof,subscription,consent){
  if(consent!==true||typeof id!=='string'||!tokenPattern.test(id)||typeof proof!=='string'||!tokenPattern.test(proof))throw fail(400,'Invalid confirmation');
  const sub=validate(subscription);
  if(!sub)throw fail(400,'Invalid subscription');
  const now=clock(),deviceId=randomBytes(24).toString('base64url'),secret=randomBytes(32).toString('base64url');
  try{
   return await tx(async c=>{
    await admissionLock(c);
    const {rows:[row]}=await c.query('SELECT subscription_hash,proof_hash,created,used FROM rihla_push_challenges WHERE id=$1 FOR UPDATE',[id]);
    if(!row||row.used||Number(row.created)<=now-challengeTtl||!timingSafeEqual(Buffer.from(row.proof_hash),digest(proof))||!timingSafeEqual(Buffer.from(row.subscription_hash),digest(JSON.stringify(sub))))throw fail(401,'Invalid confirmation');
    const {rows:[count]}=await c.query('SELECT count(*)::int AS devices FROM rihla_push_devices WHERE expires>$1',[now]);
    if(count.devices>=maxDevices)throw fail(429,'Enrollment capacity reached');
    await c.query('DELETE FROM rihla_push_devices WHERE endpoint_hash=$1 AND expires<=$2',[digest(sub.endpoint),now]);
    await c.query('INSERT INTO rihla_push_devices(id,token_hash,endpoint_hash,subscription,expires,self_enrolled) VALUES($1,$2,$3,$4::jsonb,$5,true)',[deviceId,digest(secret),digest(sub.endpoint),JSON.stringify(sub),now+MAX_HORIZON]);
    await c.query('UPDATE rihla_push_challenges SET used=true WHERE id=$1',[id]);
    return {id:deviceId,token:secret,expires:now+MAX_HORIZON};
   });
  }catch(e){if(e.code==='23505')throw fail(409,'Subscription already registered');throw e}
 }
 const devicePattern=/^[A-Za-z0-9_-]{32}$/;
 async function authenticate(c,id,token,now){
  if(typeof id!=='string'||!devicePattern.test(id)||typeof token!=='string'||!tokenPattern.test(token))throw fail(401,'Unauthorized device');
  const {rows:[row]}=await c.query('SELECT token_hash,expires FROM rihla_push_devices WHERE id=$1 FOR UPDATE',[id]);
  if(!row||Number(row.expires)<=now||!timingSafeEqual(Buffer.from(row.token_hash),digest(token)))throw fail(401,'Unauthorized device');
 }
 async function provision(){
  const token=randomBytes(32).toString('base64url'),now=clock();
  await pool.query('INSERT INTO rihla_push_enrollment(hash,expires) VALUES ($1,$2)',[digest(token),now+900000]);
  return token;
 }
 async function enroll(token,subscription,consent){
  if(consent!==true)throw fail(400,'Explicit background consent required');
  if(typeof token!=='string'||!tokenPattern.test(token))throw fail(401,'Invalid enrollment');
  const sub=validate(subscription);
  if(!sub)throw fail(400,'Invalid subscription');
  const id=randomBytes(24).toString('base64url'),secret=randomBytes(32).toString('base64url'),now=clock();
  try{
   return await tx(async c=>{
    const used=await c.query('DELETE FROM rihla_push_enrollment WHERE hash=$1 AND expires>$2',[digest(token),now]);
    if(used.rowCount!==1)throw fail(401,'Invalid enrollment');
    await c.query('INSERT INTO rihla_push_devices(id,token_hash,endpoint_hash,subscription,expires) VALUES ($1,$2,$3,$4::jsonb,$5)',[id,digest(secret),digest(sub.endpoint),JSON.stringify(sub),now+MAX_HORIZON]);
    return {id,token:secret,expires:now+MAX_HORIZON};
   });
  }catch(e){if(e.code==='23505')throw fail(409,'Subscription already registered');throw e}
 }
 async function replace(id,token,events){
  const now=clock();
  if(!Array.isArray(events)||events.length>84||!events.every(e=>validEvent(e,now))||new Set(events.map(e=>e.id)).size!==events.length)throw fail(400,'Invalid schedule');
  const clean=events.map(({id,kind,at,expires,date,categories})=>({id,kind,at,expires,date,categories}));
  return tx(async c=>{
   await authenticate(c,id,token,now);
   await c.query("DELETE FROM rihla_push_events WHERE device=$1 AND status='pending'",[id]);
   await c.query(`UPDATE rihla_push_events e SET status='failed' WHERE device=$1 AND status='claimed' AND NOT EXISTS
    (SELECT 1 FROM jsonb_array_elements($2::jsonb) x WHERE x=e.payload)`,[id,JSON.stringify(clean)]);
   await c.query(`INSERT INTO rihla_push_events(device,id,at,expires,payload)
    SELECT $1,x->>'id',(x->>'at')::bigint,(x->>'expires')::bigint,x FROM jsonb_array_elements($2::jsonb) x
    ON CONFLICT(device,id) DO NOTHING`,[id,JSON.stringify(clean)]);
   await c.query('UPDATE rihla_push_devices SET expires=$2 WHERE id=$1',[id,now+MAX_HORIZON]);
   return {expires:now+MAX_HORIZON};
  });
 }
 async function revoke(id,token){
  await tx(async c=>{await authenticate(c,id,token,clock());await c.query('DELETE FROM rihla_push_devices WHERE id=$1',[id])});
 }
 async function revokeInternal(id){await pool.query('DELETE FROM rihla_push_devices WHERE id=$1',[id])}
 async function loadSubscription(id){
  const {rows:[row]}=await pool.query('SELECT subscription FROM rihla_push_devices WHERE id=$1 AND expires>$2',[id,clock()]);
  return row?.subscription??null;
 }
 async function prune(now=clock()){
  await tx(async c=>{
   await c.query('DELETE FROM rihla_push_enrollment WHERE expires<=$1',[now]);
   await c.query('DELETE FROM rihla_push_challenges WHERE created<=$1',[now-3600000]);
   await c.query('DELETE FROM rihla_push_devices WHERE expires<=$1',[now]);
   await c.query("DELETE FROM rihla_push_events WHERE expires<=$1 OR (status='pending' AND at<$2)",[now,now-MAX_LATENESS]);
  });
 }
 async function claim(now,limit=8){
  if(!Number.isSafeInteger(now)||!Number.isInteger(limit)||limit<1||limit>8)throw Error('Invalid claim');
  return tx(async c=>{
   // Preserve the existing invitation-based queue. For self-enrolled devices,
   // take the device lock first (same order as replace/revoke) and only one
   // event per two minutes. The budget survives process restarts.
   const {rows:legacy}=await c.query(`WITH due AS (
    SELECT e.device,e.id FROM rihla_push_events e JOIN rihla_push_devices d ON d.id=e.device
    WHERE NOT d.self_enrolled AND e.status='pending' AND e.at<=$1 AND e.at>=$2 AND e.expires>$1 AND d.expires>$1
    ORDER BY e.at,e.device,e.id LIMIT $3 FOR UPDATE OF e SKIP LOCKED
   ) UPDATE rihla_push_events e SET status='claimed' FROM due
   WHERE e.device=due.device AND e.id=due.id RETURNING e.device,e.payload AS event`,[now,now-MAX_LATENESS,limit]);
   if(legacy.length===limit)return legacy;
   const {rows:due}=await c.query(`SELECT d.id AS device,e.id
    FROM rihla_push_devices d JOIN LATERAL (
     SELECT id,at FROM rihla_push_events WHERE device=d.id AND status='pending'
      AND at<=$1 AND at>=$2 AND expires>$1 ORDER BY at,id LIMIT 1
    ) e ON true
    WHERE d.self_enrolled AND d.expires>$1 AND (d.last_claim IS NULL OR d.last_claim<=$2)
    ORDER BY e.at,d.id LIMIT $3 FOR UPDATE OF d SKIP LOCKED`,[now,now-MAX_LATENESS,limit-legacy.length]);
   if(!due.length)return legacy;
   const {rows}=await c.query(`UPDATE rihla_push_events e SET status='claimed'
    FROM jsonb_to_recordset($1::jsonb) AS due(device text,id text)
    WHERE e.device=due.device AND e.id=due.id AND e.status='pending'
    RETURNING e.device,e.payload AS event`,[JSON.stringify(due)]);
   if(rows.length)await c.query('UPDATE rihla_push_devices SET last_claim=$1 WHERE id=ANY($2::text[])',[now,rows.map(r=>r.device)]);
   return [...legacy,...rows];
  });
 }
 async function isClaimed(device,id,now){
  const {rowCount}=await pool.query(`SELECT 1 FROM rihla_push_events e JOIN rihla_push_devices d ON d.id=e.device
   WHERE e.device=$1 AND e.id=$2 AND e.status='claimed' AND e.expires>$3 AND e.at>=$4 AND d.expires>$3`,[device,id,now,now-MAX_LATENESS]);
  return rowCount===1;
 }
 async function finish(device,id,status){
  if(!['sent','failed'].includes(status))throw Error('Invalid outcome');
  await pool.query("UPDATE rihla_push_events SET status=$3 WHERE device=$1 AND id=$2 AND status='claimed'",[device,id,status]);
 }
 return {provision,enroll,issueChallenge,confirmChallenge,replace,revoke,revokeInternal,loadSubscription,prune,claim,isClaimed,finish};
}
