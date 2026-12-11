import {appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export const apiOrigin='https://rihla-backend-168f398248a9.herokuapp.com';
const appOrigin='https://abdulrahmengazel.github.io';
export async function checkPublicPush(enabled,{fetcher=fetch}={}){
 if(enabled!=='true')return '';
 const request=(path,options={})=>fetcher(apiOrigin+path,{...options,redirect:'error',signal:AbortSignal.timeout(15000),headers:{Origin:appOrigin,...options.headers}});
 const config=await request('/v1/reminders/config');
 if(!config.ok||config.headers.get('access-control-allow-origin')!==appOrigin||config.headers.get('access-control-allow-credentials')==='true')throw Error('Public push config unavailable');
 const {publicKey}=await config.json();
 if(typeof publicKey!=='string'||!/^[A-Za-z0-9_-]{87}$/.test(publicKey)||Buffer.from(publicKey,'base64url').length!==65||Buffer.from(publicKey,'base64url')[0]!==4)throw Error('Invalid public push key');
 const preflight=await request('/v1/reminders/devices/'+'a'.repeat(32),{method:'OPTIONS',headers:{'Access-Control-Request-Method':'PUT','Access-Control-Request-Headers':'authorization, content-type'}});
 const tokens=name=>(preflight.headers.get(name)??'').toLowerCase().split(',').map(s=>s.trim());
 if(preflight.status!==204||preflight.headers.get('access-control-allow-origin')!==appOrigin||!tokens('access-control-allow-methods').includes('put')||!['authorization','content-type'].every(h=>tokens('access-control-allow-headers').includes(h)))throw Error('Public push preflight unavailable');
 return apiOrigin;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const base=await checkPublicPush(process.env.RIHLA_PUSH_PUBLIC_RELEASE);if(!process.env.GITHUB_OUTPUT)throw Error('Missing workflow output');appendFileSync(process.env.GITHUB_OUTPUT,'base='+base+'\n')}
 catch{console.error('::error::Public push readiness gate failed; production release blocked.');process.exitCode=1}
}
