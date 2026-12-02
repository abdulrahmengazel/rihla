const origin='https://abdulrahmengazel.github.io';
export function publicHeaders(request){
 const supplied=request.headers.get('Origin');
 if(supplied!==origin)return null;
 return {'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Expose-Headers':'X-Rihla-Source, X-Rihla-Font-Revision','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
}
// Origin filtering is browser policy, not authentication. Rate limits and
// provider authorization remain necessary for a public endpoint.
export function publicPage(value){
 const n=Number(value);
 return Number.isInteger(n)&&n>=1&&n<=604&&String(n)===value?n:null;
}
