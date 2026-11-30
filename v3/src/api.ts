export async function json(url:string){const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(j.code!==200)throw Error("API error");return j.data}
export const surahs=()=>json("https://api.alquran.cloud/v1/surah");
export const readSurah=(n:number)=>json("https://api.alquran.cloud/v1/surah/"+n+"/editions/quran-uthmani,ar.muyassar,ar.alafasy");
export async function times(date:string,city:string,country:string,method:string){const [y,m,d]=date.split("-");return json("https://api.aladhan.com/v1/timingsByCity/"+d+"-"+m+"-"+y+"?"+new URLSearchParams({city,country,method}))}
