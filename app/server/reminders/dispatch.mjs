import { DatabaseSync } from 'node:sqlite';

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

// This queue has no public HTTP endpoint. The caller must authenticate the device,
// validate its push subscription, and enforce explicit consent before calling it.
// Only opaque device IDs and minimal scheduled events are persisted here.
export function openReminderQueue(filename) {
 const db = new DatabaseSync(filename);
 db.exec(`
 PRAGMA foreign_keys=ON;
 PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS devices(id TEXT PRIMARY KEY, valid_until INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS events(device TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
 id TEXT NOT NULL, at INTEGER NOT NULL, expires INTEGER NOT NULL, payload TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending', PRIMARY KEY(device,id));
 CREATE INDEX IF NOT EXISTS due_events ON events(status,at);
 `);
 const transaction = fn => {db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}};
 const validDevice=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{20,128}$/.test(id);
 function replace(device, events, now) {
  if(!validDevice(device)||!Number.isSafeInteger(now)||!Array.isArray(events)||events.length>84||
   !events.every(e=>validEvent(e,now))||new Set(events.map(e=>e.id)).size!==events.length)throw Error('Invalid reminder schedule');
  transaction(()=>{
   db.prepare('INSERT INTO devices VALUES (?,?) ON CONFLICT(id) DO UPDATE SET valid_until=excluded.valid_until').run(device,now+MAX_HORIZON+86400000);
   db.prepare("DELETE FROM events WHERE device=? AND status='pending'").run(device);
   // Cancel claimed-but-not-started events when the schedule is withdrawn or changed.
   const allowed=new Map(events.map(e=>[e.id,e]));
   for(const row of db.prepare("SELECT id,payload FROM events WHERE device=? AND status='claimed'").all(device)){
    const next=allowed.get(row.id),old=JSON.parse(row.payload);
    if(!next||next.at!==old.at||next.expires!==old.expires||next.categories.join(',')!==old.categories.join(','))db.prepare("UPDATE events SET status='failed' WHERE device=? AND id=? AND status='claimed'").run(device,row.id);
   }
   const put=db.prepare('INSERT OR IGNORE INTO events(device,id,at,expires,payload) VALUES (?,?,?,?,?)');
   for(const e of events)put.run(device,e.id,e.at,e.expires,JSON.stringify({id:e.id,kind:e.kind,at:e.at,expires:e.expires,date:e.date,categories:e.categories}));
  });
 }
 function revoke(device) {db.prepare('DELETE FROM devices WHERE id=?').run(device)}
 function prune(now) {
  transaction(()=>{
   db.prepare('DELETE FROM devices WHERE valid_until<=?').run(now);
   db.prepare("DELETE FROM events WHERE expires<=? OR (status='pending' AND at<?)").run(now,now-MAX_LATENESS);
  });
 }
 function claim(now,limit=50) {
  if(!Number.isSafeInteger(now)||!Number.isInteger(limit)||limit<1||limit>100)throw Error('Invalid claim');
  return transaction(()=>{
   const rows=db.prepare("SELECT e.device,e.id,e.payload FROM events e JOIN devices d ON d.id=e.device WHERE e.status='pending' AND e.at<=? AND e.at>=? AND e.expires>? AND d.valid_until>? ORDER BY e.at LIMIT ?").all(now,now-MAX_LATENESS,now,now,limit);
   const mark=db.prepare("UPDATE events SET status='claimed' WHERE device=? AND id=?");
   for(const r of rows)mark.run(r.device,r.id);
   return rows.map(r=>({device:r.device,event:JSON.parse(r.payload)}));
  });
 }
 function isClaimed(device,id,now) {
  return !!db.prepare("SELECT 1 FROM events e JOIN devices d ON d.id=e.device WHERE e.device=? AND e.id=? AND e.status='claimed' AND e.expires>? AND e.at>=? AND d.valid_until>?").get(device,id,now,now-MAX_LATENESS,now);
 }
 function finish(device,id,status) {
  if(!['sent','failed'].includes(status))throw Error('Invalid outcome');
  db.prepare("UPDATE events SET status=? WHERE device=? AND id=? AND status='claimed'").run(status,device,id);
 }
 return {replace,revoke,prune,claim,isClaimed,finish,close:()=>db.close()};
}

// Transport is injected; no private keys, endpoints or credentials in this module.
// Claims are deliberately at-most-once attempts: a crash after claim can miss a
// reminder, rather than duplicate it after an uncertain network result.
export async function dispatchDue(queue,send,clock=Date.now) {
 const now=clock();
 queue.prune(now);
 const outcomes=[];
 for(const {device,event} of queue.claim(now)){
  if(!queue.isClaimed(device,event.id,clock()))continue;
  const ttl=Math.floor(Math.min(event.expires-clock(),MAX_LATENESS-(clock()-event.at))/1000);
  if(ttl<=0){queue.finish(device,event.id,'failed');continue}
  try{
   await send(device,event,{ttl});
   queue.finish(device,event.id,'sent');
   outcomes.push({id:event.id,status:'sent'});
  }catch(error){
   if(error?.statusCode===404||error?.statusCode===410)queue.revoke(device);
   else queue.finish(device,event.id,'failed');
   outcomes.push({id:event.id,status:'failed'});
  }
 }
 return outcomes;
}
