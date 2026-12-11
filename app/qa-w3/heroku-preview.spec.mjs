import {test,expect} from '@playwright/test';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:https';
import {Readable} from 'node:stream';
import {createPreview} from '../server/reminders/serverless/preview.mjs';
import {createDeviceApi} from '../server/reminders/device-api.mjs';

test('preview password form preserves Origin and authenticates browser API writes',async({browser})=>{
 const directory=await mkdtemp(join(tmpdir(),'rihla-preview-browser-'));
 const password='test-only-password-with-32-characters';
 let server,context,handler,origin,formOrigin,writeOrigin;
 try{
  const key=join(directory,'tls.key'),cert=join(directory,'tls.crt');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],{stdio:'ignore'});
  await writeFile(join(directory,'index.html'),'<html><body><h1>Private app</h1></body></html>');
  server=createServer({key:await readFile(key),cert:await readFile(cert)},async(req,res)=>{
   try{
    if(req.url==='/__preview/login'&&req.method==='POST')formOrigin=req.headers.origin;
    if(req.url==='/v1/reminders/devices'&&req.method==='POST')writeOrigin=req.headers.origin;
    const response=await handler(new Request(origin+req.url,{method:req.method,headers:new Headers(Object.entries(req.headers).filter(([,v])=>typeof v==='string')),...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})}));
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
   }catch{res.writeHead(500);res.end('Test fixture failed')}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  origin='https://127.0.0.1:'+server.address().port;
  const api=createDeviceApi({appOrigin:origin,publicKey:'test-key',registry:{enroll:async()=>({id:'test-device'})}});
  handler=await createPreview({origin,password,directory},api);
  context=await browser.newContext({ignoreHTTPSErrors:true});
  const page=await context.newPage();
  await page.goto(origin);
  await page.getByLabel('كلمة مرور المعاينة').fill(password);
  await page.getByRole('button',{name:'دخول',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Private app',exact:true})).toBeVisible();
  expect(formOrigin).toBe(origin);
  const result=await page.evaluate(async()=>{
   const config=await fetch('/v1/reminders/config',{credentials:'same-origin',referrerPolicy:'same-origin'});
   const write=await fetch('/v1/reminders/devices',{method:'POST',credentials:'same-origin',referrerPolicy:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true})});
   return {config:config.status,write:write.status};
  });
  expect(result).toEqual({config:200,write:201});
  expect(writeOrigin).toBe(origin);
 }finally{
  await context?.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  await rm(directory,{recursive:true,force:true});
 }
});
