const check=async(url)=>{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error("HTTP "+r.status+" "+url);const j=await r.json();if(j.code!==200)throw Error("API response error "+url);return j.data};
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const list=await check("https://api.alquran.cloud/v1/surah");assert(Array.isArray(list)&&list.length===114,"Expected 114 surahs");
const editions=await check("https://api.alquran.cloud/v1/surah/1/editions/quran-uthmani,ar.muyassar,ar.alafasy");assert(editions.length===3&&editions.every(e=>e.ayahs?.length===7),"Unexpected Quran editions");assert(editions[0].ayahs[0].text&&editions[1].ayahs[0].text&&editions[2].ayahs[0].audio,"Missing text, tafsir or audio URL");
const date=new Date().toISOString().slice(0,10).split("-").reverse().join("-");
const prayer=await check("https://api.aladhan.com/v1/timingsByCity/"+date+"?city=Ankara&country=Turkey&method=13");assert(["Fajr","Dhuhr","Asr","Maghrib","Isha"].every(k=>/^\d{2}:\d{2}/.test(prayer.timings?.[k]||"")),"Missing prayer times");console.log("Live API contracts passed");
