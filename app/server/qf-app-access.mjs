// Application-origin policy. CORS is not authentication; this is a narrow
// browser integration boundary, not a general public Quran API.
export const APP_ORIGIN='https://abdulrahmengazel.github.io';
export function appAccess(request,context,{publicEnabled=false}={}){
 const origin=request.headers.get('origin');
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
 const reject=(status,error)=>({headers,response:Response.json({error},{status,headers})});
 const trustedPreview=!!context.user?.id;
 const sameOrigin=origin===null||origin===new URL(request.url).origin;
 const publicRequest=publicEnabled&&context.deploy?.context==='production'&&origin===APP_ORIGIN;
 if(!publicRequest&&!(trustedPreview&&sameOrigin))return reject(403,'Application access required');
 if(publicRequest)headers['Access-Control-Allow-Origin']=APP_ORIGIN;
 if(request.method!=='GET')return reject(405,'Method not allowed');
 return {headers};
}
export function pageParam(value){
 if(typeof value!=='string'||!(/^[1-9][0-9]{0,2}$/).test(value))return null;
 const n=Number(value);return n<=604?n:null;
}
