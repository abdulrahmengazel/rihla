// Public configuration only. Never put Quran Foundation credentials in VITE_*.
const raw=String(import.meta.env.VITE_QF_API_BASE??'').trim();
function approvedOrigin(value:string):string{
 if(!value)return '';
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash?u.origin:''}catch{return ''}
}
export const publicQfOrigin=approvedOrigin(raw);
// The integrated reader fails closed when the backend is not configured; no legacy card fallback.
export function publicReaderEnabled(){return !!publicQfOrigin}
export function publicReaderHref(){return './mushaf-preview.html?source=qf&integrated=1'}
export function qfEndpoint(path:string){
 const integrated=new URLSearchParams(location.search).get('integrated')==='1';
 if(integrated&&!publicQfOrigin)throw Error('Official Mushaf: public backend not configured');
 return (integrated?publicQfOrigin:'')+path;
}
