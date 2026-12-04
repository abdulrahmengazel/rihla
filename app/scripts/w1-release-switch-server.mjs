import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const roots={previous:resolve(process.env.RIHLA_PREVIOUS_DIST||''),candidate:resolve(process.env.RIHLA_CANDIDATE_DIST||'')};
if(!process.env.RIHLA_PREVIOUS_DIST||!process.env.RIHLA_CANDIDATE_DIST)throw Error('Both built release roots required');
for(const root of Object.values(roots))await stat(resolve(root,'sw.js'));
let active='previous';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.png':'image/png'};
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:4185');
  res.setHeader('Cache-Control','no-store');
  if(url.pathname==='/__release'){
   if(req.method==='POST'){
    const next=url.searchParams.get('version');
    if(!Object.hasOwn(roots,next)){res.writeHead(400);return res.end('invalid release')}
    active=next;
   }else if(req.method!=='GET'){res.writeHead(405);return res.end()}
   return res.end(active);
  }
  if(!url.pathname.startsWith('/rihla/')){res.writeHead(404);return res.end()}
  const root=roots[active],rel=decodeURIComponent(url.pathname.slice('/rihla/'.length))||'index.html';
  const path=resolve(root,rel);
  if(!path.startsWith(root+sep)){res.writeHead(403);return res.end()}
  const bytes=await readFile(path);
  res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');
  res.end(bytes);
 }catch{res.writeHead(404);res.end('not found')}
}).listen(4185,'127.0.0.1',()=>console.log('Isolated release switch server listening'));
