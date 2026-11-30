import {prayerKeys,validPrayerTime,prayerDate} from './prayer-clock';
import {times,json} from './core/api';
import type {PrayerLocation} from './prayer-storage';
function locationTimes(date:string,request:PrayerLocation){if('city' in request)return times(date,request.city,request.country,request.method);const [y,m,d]=date.split('-');return json('https://api.aladhan.com/v1/timings/'+d+'-'+m+'-'+y+'?'+new URLSearchParams({latitude:String(request.latitude),longitude:String(request.longitude),method:request.method}))}
const timingPrefix='rihla-v4-timing-cache-';
export async function cachedLocationTimes(date:string,request:PrayerLocation){
 const key=timingPrefix+JSON.stringify([date,request]);
 const valid=(data:any)=>{try{return typeof data?.meta?.timezone==='string'&&!!prayerDate(new Date(),data.meta.timezone)&&prayerKeys.every(k=>validPrayerTime(data?.timings?.[k]))}catch{return false}};
 if(!navigator.onLine){try{const data=JSON.parse(localStorage.getItem(key)??'null');if(valid(data))return {...data,cached:true}}catch{}}
 try{const data=await locationTimes(date,request);if(!valid(data))throw Error('Invalid timings');try{localStorage.setItem(key,JSON.stringify(data));const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter((k):k is string=>!!k&&k.startsWith(timingPrefix));for(const old of keys.slice(0,Math.max(0,keys.length-60)))localStorage.removeItem(old)}catch{}return {...data,cached:false}}
 catch(error){try{const data=JSON.parse(localStorage.getItem(key)??'null');if(valid(data))return {...data,cached:true}}catch{}throw error}
}
