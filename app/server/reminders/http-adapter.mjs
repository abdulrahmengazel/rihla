import {createServer} from 'node:http';
import {Readable} from 'node:stream';

// An HTTPS reverse proxy is required; the service binds to loopback only.
// A bounded global request budget complements reverse-proxy per-client limits.
// No access logs or request payloads are emitted.
export function createHttpServer(handler,{clock=Date.now,requestLimit=240,origin='http://127.0.0.1'}={}){
 let windowStart=clock(),count=0;
 const server=createServer({maxHeaderSize:8192,requestTimeout:20000,headersTimeout:10000},async(req,res)=>{
  const reply=(status)=>{res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'application/json'});res.end(JSON.stringify({error:status===429?'Rate limit exceeded':'Request rejected'}))};
  const now=clock();
  if(now-windowStart>=60000||now<windowStart){windowStart=now;count=0}
  if(++count>requestLimit){req.resume();reply(429);return}
  try{
   if(!req.url?.startsWith('/')||req.url.startsWith('//')||req.url.includes('\\')){req.resume();reply(400);return}
   if(Number(req.headers['content-length'])>65536){req.resume();reply(413);return}
   const method=req.method??'GET';
   const hasBody=method!=='GET'&&method!=='HEAD';
   const request=new Request(origin+req.url,{method,headers:new Headers(Object.entries(req.headers).filter(([,v])=>typeof v==='string')), ...(hasBody?{body:Readable.toWeb(req),duplex:'half'}:{})});
   const response=await handler(request);
   res.writeHead(response.status,Object.fromEntries(response.headers));
   res.end(Buffer.from(await response.arrayBuffer()));
  }catch{if(!res.headersSent)reply(500);else res.destroy()}
 });
 server.maxConnections=64;
 server.keepAliveTimeout=5000;
 return server;
}
