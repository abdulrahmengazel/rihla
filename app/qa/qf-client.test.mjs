import test from 'node:test';
import assert from 'node:assert/strict';
import {createQfClient,decodeCodes} from '../server/qf-content.mjs';
test('decode safe glyph entities',()=>{assert.deepEqual(decodeCodes('&#xfb51; &#64578;'),[0xfb51,64578]);assert.throws(()=>decodeCodes('<img>'));assert.throws(()=>decodeCodes('&#65;'));});
test('authenticated pagination and no credential forwarding',async()=>{
 let auth=0,reads=0;
 const c=createQfClient({clientId:'id',clientSecret:'secret',fetcher:async(url,opts)=>{
  if(url.includes('/oauth2/token')){auth++;assert.ok(opts.headers.Authorization.startsWith('Basic '));return Response.json({access_token:'token',expires_in:3600})}
  reads++;assert.equal(opts.headers['x-auth-token'],'token');assert.equal(opts.headers.Authorization,undefined);
  const u=new URL(url);assert.equal(u.searchParams.get('mushaf'),'19');
  const page=Number(u.searchParams.get('page'));
  return Response.json({verses:[{verse_key:'1:'+page,words:[{page_number:1,line_number:page+1,position:1,char_type_name:'word',code_v2:'&#xfb51;',text_qpc_hafs:'word'}]}],pagination:{current_page:page,total_pages:2,next_page:page===1?2:null}});
 }});
 const r=await c.page(1);assert.equal(r.words.length,2);assert.equal(auth,1);assert.equal(reads,2);assert.equal(JSON.stringify(r).includes('token'),false);await assert.rejects(c.page(605));
});
