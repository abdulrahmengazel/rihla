import {createHmac,createHash,timingSafeEqual} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';

const COOKIE='__Host-rihla_preview';
const LIFE=7*86400;
const digest=value=>createHash('sha256').update(value).digest();
const same=(a,b)=>timingSafeEqual(digest(a),digest(b));
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8'};
const page='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>رحلة — تجربة خاصة</title><style>body{font:18px system-ui;max-width:28rem;margin:10vh auto;padding:20px;background:#f5faf5;color:#19211c}input,button{font:inherit;box-sizing:border-box;width:100%;padding:12px;margin:8px 0}button{background:#176b50;color:white;border:0;border-radius:24px}</style><h1>رحلة — نسخة تجريبية خاصة</h1><form method="post" action="/__preview/login"><label>كلمة مرور المعاينة<input type="password" name="password" required autocomplete="current-password" maxlength="128"></label><button>دخول</button></form></html>';
export function previewConfig(env){
 if(env.RIHLA_PREVIEW_ENABLED!=='true')return null;
 const origin=env.RIHLA_PUSH_APP_ORIGIN;
 if(!origin||new URL(origin).origin!==origin||!origin.startsWith('https://'))throw Error('Invalid preview origin');
 const password=env.RIHLA_PREVIEW_PASSWORD;
 if(!password||!(/^[a-zA-Z0-9_-]{32,128}$/).test(password))throw Error('Preview password must be a generated random secret');
 return {origin,password,directory:env.RIHLA_PREVIEW_DIR??'/srv/preview'};
}
export async function createPreview({origin,password,directory},api,{clock=Date.now}={}){
 const root=resolve(directory);
 if(!(await stat(resolve(root,'index.html'))).isFile())throw Error('Preview build unavailable');
 const sign=value=>createHmac('sha256',password).update(value).digest('base64url');
 const now=()=>Math.floor(clock()/1000);
 const session=()=>{const value=String(now()+LIFE);return value+'.'+sign(value)};
 function authorized(req){
  const raw=req.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if(!raw||!/^\d{10}\.[A-Za-z0-9_-]{43}$/.test(raw))return false;
  const [expires,mac]=raw.split('.');
  return Number(expires)>now()&&Number(expires)<=now()+LIFE&&same(mac,sign(expires));
 }
 const reply=(status,body,extra={})=>new Response(body,{status,headers:{...headers,...extra}});
 const login=()=>reply(200,page,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"});
 let windowStart=0,attempts=0;
 return async req=>{
  const url=new URL(req.url),path=url.pathname;
  if(path==='/__preview/login'){
   if(req.method==='GET')return login();
   if(req.method!=='POST'||req.headers.get('origin')!==origin||req.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded')return reply(403,'Forbidden');
   const time=clock();if(time-windowStart>=60000||time<windowStart){windowStart=time;attempts=0}
   if(++attempts>10)return reply(429,'Try again later',{'Retry-After':'60'});
   if(Number(req.headers.get('content-length'))>4096)return reply(413,'Too large');
   const reader=req.body?.getReader();if(!reader)return reply(400,'Missing body');
   let size=0;const chunks=[];
   try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return reply(413,'Too large')}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
   const input=new URLSearchParams(Buffer.concat(chunks).toString('utf8')).get('password')??'';
   if(!same(input,password))return reply(401,'كلمة المرور غير صحيحة. ارجع وحاول مجدداً.');
   return reply(303,null,{Location:'/', 'Set-Cookie':COOKIE+'='+session()+'; Path=/; Max-Age='+LIFE+'; Secure; HttpOnly; SameSite=Strict'});
  }
  if(!authorized(req)){
   if(req.method==='GET'&&(path==='/'||path==='/index.html'))return login();
   return reply(401,'Preview authentication required');
  }
  if(path.startsWith('/v1/reminders/'))return api(req);
  if(req.method!=='GET'&&req.method!=='HEAD')return reply(405,'Method not allowed');
  let name;
  try{name=decodeURIComponent(path==='/'?'/index.html':path)}catch{return reply(400,'Invalid path')}
  if(name.includes('\\')||name.includes('\0')||name.split('/').some(p=>p.startsWith('.')))return reply(404,'Not found');
  const file=resolve(root,'.'+name),type=mime[extname(file)];
  if(!file.startsWith(root+sep)||!type)return reply(404,'Not found');
  try{
   const info=await stat(file);if(!info.isFile()||info.size>24*1024*1024)return reply(404,'Not found');
   return reply(200,req.method==='HEAD'?null:await readFile(file),{'Content-Type':type,'Content-Length':String(info.size)});
  }catch{return reply(404,'Not found')}
 };
}
