const pending=new Map<string,Promise<any>>();
const memory=new Map<string,{data:any;expires:number}>();
const LIMIT=24;
function ttl(url:string){const u=new URL(url);if(u.origin==='https://api.alquran.cloud')return 30*60_000;if(u.origin==='https://api.aladhan.com')return 5*60_000;return 0}
export async function json(url:string){const cached=memory.get(url);if(cached&&cached.expires>Date.now())return cached.data;if(cached)memory.delete(url);const existing=pending.get(url);if(existing)return existing;const request=(async()=>{const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(j.code!==200)throw Error("API error");const duration=ttl(url);if(duration){memory.set(url,{data:j.data,expires:Date.now()+duration});while(memory.size>LIMIT){const oldest=memory.keys().next().value;if(oldest===undefined)break;memory.delete(oldest)}}return j.data})();pending.set(url,request);try{return await request}finally{pending.delete(url)}}
export const surahs=()=>json("https://api.alquran.cloud/v1/surah");
export const readSurah=(n:number)=>json("https://api.alquran.cloud/v1/surah/"+n+"/editions/quran-uthmani,ar.muyassar,ar.alafasy");
export async function times(date:string,city:string,country:string,method:string){const [y,m,d]=date.split("-");return json("https://api.aladhan.com/v1/timingsByCity/"+d+"-"+m+"-"+y+"?"+new URLSearchParams({city,country,method}))}

export function evictSurah(n:number){for(const key of memory.keys())if(key.startsWith('https://api.alquran.cloud/v1/surah/'+n+'/editions/'))memory.delete(key)}
